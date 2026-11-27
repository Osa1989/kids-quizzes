"""Integration tests for KidsLearn Hub REST API and SQLite persistence."""

from __future__ import annotations

from pathlib import Path

from fastapi.testclient import TestClient

from app.main import create_app

PROJECT_ROOT = Path(__file__).resolve().parents[2]
CONTENT_DIR = PROJECT_ROOT / "content"


def _make_client(tmp_path: Path) -> TestClient:
    app = create_app(
        content_dir=CONTENT_DIR,
        db_path=tmp_path / "kidslearn_test.db",
        audio_dir=tmp_path / "audio",
        static_dir=tmp_path / "static_missing",
    )
    return TestClient(app)


def test_health_and_categories(tmp_path: Path) -> None:
    client = _make_client(tmp_path)

    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok", "levels_loaded": 29}

    cats = client.get("/api/categories")
    assert cats.status_code == 200
    payload = cats.json()
    assert payload["total_levels"] == 29
    assert [c["id"] for c in payload["categories"]] == [
        "arabic",
        "german",
        "math",
        "toddler",
    ]
    assert payload["categories"][0]["native_label"] == "العربية"
    assert payload["categories"][1]["native_label"] == "Deutsch"
    assert payload["categories"][2]["native_label"] == "Mathe"
    assert payload["categories"][3]["native_label"] == "Mini (1–3)"


def test_profiles_crud_and_progress_best_score_retention(tmp_path: Path) -> None:
    client = _make_client(tmp_path)

    # Seeded default profiles exist
    seeded = client.get("/api/profiles")
    assert seeded.status_code == 200
    assert len(seeded.json()) == 3

    # Create a new profile
    created = client.post(
        "/api/profiles", json={"name": "  Yusuf  ", "avatar": "🐯"}
    )
    assert created.status_code == 201
    profile = created.json()
    assert profile["name"] == "Yusuf"
    assert profile["avatar"] == "🐯"
    profile_id = profile["id"]

    # Update profile
    updated = client.put(
        f"/api/profiles/{profile_id}", json={"name": "Yusuf K.", "avatar": "🐸"}
    )
    assert updated.status_code == 200
    assert updated.json()["name"] == "Yusuf K."
    assert updated.json()["avatar"] == "🐸"

    # Save progress: 3 stars (10/10)
    p1 = client.post(
        "/api/progress",
        json={
            "profile_id": profile_id,
            "level_id": "math-01-counting-1-10",
            "stars": 3,
            "score": 10,
            "total_questions": 10,
        },
    )
    assert p1.status_code == 200
    assert p1.json()["best_stars"] == 3
    assert p1.json()["best_score"] == 10

    # Replay with lower score: best_stars & best_score must NOT downgrade
    p2 = client.post(
        "/api/progress",
        json={
            "profile_id": profile_id,
            "level_id": "math-01-counting-1-10",
            "stars": 1,
            "score": 5,
            "total_questions": 10,
        },
    )
    assert p2.status_code == 200
    assert p2.json()["best_stars"] == 3
    assert p2.json()["best_score"] == 10

    # Categories with profile_id reflects earned stars
    cats = client.get(f"/api/categories?profile_id={profile_id}")
    assert cats.status_code == 200
    math_cat = next(c for c in cats.json()["categories"] if c["id"] == "math")
    assert math_cat["total_stars_earned"] == 3
    first_level = math_cat["levels"][0]
    assert first_level["best_stars"] == 3
    assert first_level["completed"] is True

    # Delete profile and verify 404 afterwards
    del_res = client.delete(f"/api/profiles/{profile_id}")
    assert del_res.status_code == 204
    assert client.get(f"/api/categories?profile_id={profile_id}").status_code == 404


def test_level_fetch_and_error_handling(tmp_path: Path) -> None:
    client = _make_client(tmp_path)

    lvl = client.get("/api/levels/german-05-bilingual-memory")
    assert lvl.status_code == 200
    data = lvl.json()
    assert data["id"] == "german-05-bilingual-memory"
    assert len(data["questions"]) == 3

    assert client.get("/api/levels/does-not-exist").status_code == 404
    assert (
        client.post(
            "/api/progress",
            json={
                "profile_id": 9999,
                "level_id": "math-01-counting-1-10",
                "stars": 3,
                "score": 10,
                "total_questions": 10,
            },
        ).status_code
        == 404
    )


def test_audio_file_serving_and_traversal_protection(tmp_path: Path) -> None:
    audio_dir = tmp_path / "audio"
    audio_dir.mkdir(parents=True, exist_ok=True)
    sample_audio = audio_dir / "hello.mp3"
    sample_audio.write_bytes(b"ID3fake-mp3-data")

    app = create_app(
        content_dir=CONTENT_DIR,
        db_path=tmp_path / "kidslearn_audio.db",
        audio_dir=audio_dir,
    )
    client = TestClient(app)

    ok = client.get("/audio/hello.mp3")
    assert ok.status_code == 200
    assert ok.content == b"ID3fake-mp3-data"

    assert client.get("/audio/missing.mp3").status_code == 404
    assert client.get("/audio/../kidslearn_audio.db").status_code == 404
    assert client.get("/audio/%2e%2e/kidslearn_audio.db").status_code == 404


def test_compiled_frontend_spa_and_pwa_manifest(tmp_path: Path) -> None:
    dist_dir = PROJECT_ROOT / "frontend" / "dist"
    assert dist_dir.is_dir(), "Compiled frontend/dist directory must exist"

    app = create_app(
        content_dir=CONTENT_DIR,
        db_path=tmp_path / "kidslearn_spa.db",
        static_dir=dist_dir,
    )
    client = TestClient(app)

    root_res = client.get("/")
    assert root_res.status_code == 200
    assert "text/html" in root_res.headers["content-type"]
    assert "KidsLearn Hub" in root_res.text

    manifest_res = client.get("/manifest.json")
    assert manifest_res.status_code == 200
    manifest = manifest_res.json()
    assert manifest["display"] == "standalone"
    assert manifest["name"] == "KidsLearn Hub"

    icon_res = client.get("/icons/icon.svg")
    assert icon_res.status_code == 200
    assert "<svg" in icon_res.text

