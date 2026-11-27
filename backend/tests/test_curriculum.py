"""Automated validation tests for every generated curriculum JSON level file."""

from __future__ import annotations

import json
import re
import shutil
from pathlib import Path

from fastapi.testclient import TestClient

from app.loader import ContentLoader
from app.main import create_app
from app.models import (
    CATEGORIES,
    CategorySortQuestion,
    CoinBuilderQuestion,
    Level,
    MemoryMatchQuestion,
    MultipleChoiceQuestion,
    SequenceBuilderQuestion,
    ShapePuzzleQuestion,
    VehicleBuilderQuestion,
    VisualCountQuestion,
)

PROJECT_ROOT = Path(__file__).resolve().parents[2]
CONTENT_DIR = PROJECT_ROOT / "content"

PLACEHOLDER_PATTERNS = re.compile(
    r"\b(TODO|TBD|FIXME|placeholder|lorem ipsum)\b", re.IGNORECASE
)
MATH_EQ_PATTERN = re.compile(r"^\s*(\d+)\s*([+\-×x*])\s*(\d+)\s*=\s*\?\s*$")
MATH_CMP_PATTERN = re.compile(r"^\s*(\d+)\s+___\s+(\d+)\s*$")
PRICE_CT_PATTERN = re.compile(r"^(\d+)\s*ct$")
PRICE_EUR_PATTERN = re.compile(r"^(\d+),(\d{2})\s*€$")

GERMAN_ARTICLE_COLORS = {
    "der": "#2563EB",
    "die": "#DC2626",
    "das": "#16A34A",
}

EXPECTED_GERMAN_ARTICLES = {
    "Tisch": "der",
    "Katze": "die",
    "Haus": "das",
    "Hund": "der",
    "Lampe": "die",
    "Bett": "das",
    "Apfel": "der",
    "Blume": "die",
    "Auto": "das",
    "Fisch": "der",
    "Mädchen": "das",
    "Käse": "der",
    "Butter": "die",
    "Brot": "das",
    "Löffel": "der",
    "Gabel": "die",
    "Messer": "das",
    "Mond": "der",
    "Sonne": "die",
    "Fenster": "das",
}

EXPECTED_LEVEL_COUNTS = {
    "arabic": 8,
    "german": 9,
    "math": 8,
    "toddler": 4,
}
TOTAL_EXPECTED_LEVELS = sum(EXPECTED_LEVEL_COUNTS.values())

ALL_28_ARABIC_LETTERS = [
    "أ", "ب", "ت", "ث", "ج", "ح", "خ",
    "د", "ذ", "ر", "ز", "س", "ش", "ص",
    "ض", "ط", "ظ", "ع", "غ", "ف", "ق",
    "ك", "ل", "م", "ن", "ه", "و", "ي",
]

ALL_30_GERMAN_LETTERS = [
    "A", "B", "C", "D", "E", "F", "G", "H", "I", "J",
    "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T",
    "U", "V", "W", "X", "Y", "Z", "Ä", "Ö", "Ü", "ß",
]

ARABIC_DIACRITICS_RE = re.compile(r"[\u064B-\u065F\u0670ـ]")

VALID_VEHICLE_SLOTS: dict[str, set[str]] = {
    "car": {"body", "roof", "wheel_left", "wheel_right"},
    "police_car": {"body", "roof", "siren", "wheel_left", "wheel_right"},
    "fire_truck": {"body", "ladder", "siren", "wheel_left", "wheel_right"},
    "bus": {"body", "windows", "wheel_left", "wheel_right"},
    "dump_truck": {"cab", "bed", "wheel_left", "wheel_right"},
    "tractor": {"body", "cab", "wheel_big", "wheel_small"},
    "plane": {"body", "wings", "tail", "propeller"},
    "helicopter": {"body", "rotor", "tail", "skids"},
    "rocket": {"body", "nose", "window", "fins"},
    "boat": {"hull", "sail", "flag"},
    "train": {"body", "cab", "chimney", "wheel_left", "wheel_right"},
    "jet": {"body", "cockpit", "wings", "tail"},
}


def _iter_level_files() -> list[tuple[str, Path]]:
    files: list[tuple[str, Path]] = []
    for cat in CATEGORIES:
        cat_dir = CONTENT_DIR / cat
        assert cat_dir.is_dir(), f"Missing category directory: {cat_dir}"
        for path in sorted(cat_dir.glob("*.json")):
            files.append((cat, path))
    return files


def test_all_levels_load_cleanly_without_errors() -> None:
    loader = ContentLoader(CONTENT_DIR)
    assert loader.errors == [], f"Unexpected loader errors: {loader.errors}"

    all_levels = loader.get_all_levels()
    assert len(all_levels) == TOTAL_EXPECTED_LEVELS, (
        f"Expected {TOTAL_EXPECTED_LEVELS} levels, got {len(all_levels)}"
    )

    for cat in CATEGORIES:
        cat_levels = loader.get_category_levels(cat)
        expected_n = EXPECTED_LEVEL_COUNTS[cat]
        assert len(cat_levels) == expected_n, (
            f"Expected {expected_n} levels in {cat}, got {len(cat_levels)}"
        )
        orders = [lvl.order for lvl in cat_levels]
        assert orders == list(range(1, expected_n + 1)), (
            f"Unexpected order sequence in {cat}: {orders}"
        )


def test_no_placeholders_and_strict_pydantic_parsing() -> None:
    seen_level_ids: set[str] = set()

    for cat, json_path in _iter_level_files():
        raw_text = json_path.read_text(encoding="utf-8")
        assert not PLACEHOLDER_PATTERNS.search(
            raw_text
        ), f"Found placeholder text in {json_path}"

        data = json.loads(raw_text)
        level = Level.model_validate(data)
        assert level.category == cat
        assert level.id not in seen_level_ids, f"Duplicate level id: {level.id}"
        seen_level_ids.add(level.id)

        if cat == "arabic":
            assert level.rtl is True, f"Arabic level {level.id} must have rtl=True"
        else:
            assert level.rtl is False, f"Non-Arabic level {level.id} must have rtl=False"

        if all(isinstance(q, MemoryMatchQuestion) for q in level.questions):
            assert 3 <= len(level.questions) <= 4
        elif cat == "toddler":
            assert 6 <= len(level.questions) <= 10
        elif level.id in (
            "arabic-01-letters-audio",
            "arabic-02-harakat-sounds",
            "arabic-03-connecting-forms",
        ):
            assert len(level.questions) == 28, (
                f"Arabic alphabet level {level.id} must have 28 questions, got {len(level.questions)}"
            )
        elif level.id in ("german-01-vocab-basics", "german-09-alphabet-audio"):
            assert len(level.questions) == 30, (
                f"German alphabet level {level.id} must have 30 questions, got {len(level.questions)}"
            )
        else:
            assert (
                len(level.questions) == 10
            ), f"Level {level.id} should have 10 questions, got {len(level.questions)}"

        q_ids = [q.id for q in level.questions]
        assert len(set(q_ids)) == len(q_ids), f"Duplicate question IDs in {level.id}"


def test_every_question_answer_is_semantically_valid() -> None:
    loader = ContentLoader(CONTENT_DIR)
    for level in loader.get_all_levels():
        for q in level.questions:
            if isinstance(q, MultipleChoiceQuestion):
                opt_map = {opt.id: opt for opt in q.options}
                assert q.correct_id in opt_map
                correct_opt = opt_map[q.correct_id]

                if level.category == "math" and q.visual:
                    eq_match = MATH_EQ_PATTERN.match(q.visual)
                    cmp_match = MATH_CMP_PATTERN.match(q.visual)
                    assert eq_match or cmp_match, (
                        f"Unparseable math visual '{q.visual}' in {level.id}/{q.id}"
                    )
                    if eq_match:
                        a, op, b = (
                            int(eq_match.group(1)),
                            eq_match.group(2),
                            int(eq_match.group(3)),
                        )
                        if op == "+":
                            expected = a + b
                        elif op == "-":
                            expected = a - b
                        else:
                            expected = a * b
                        assert int(correct_opt.label) == expected, (
                            f"Math answer mismatch in {level.id}/{q.id}: "
                            f"{q.visual} -> expected {expected}, got {correct_opt.label}"
                        )
                        if q.visual_grid is not None:
                            assert q.visual_grid.rows * q.visual_grid.cols == expected, (
                                f"visual_grid mismatch in {level.id}/{q.id}"
                            )
                    else:
                        assert cmp_match is not None
                        left_n, right_n = int(cmp_match.group(1)), int(cmp_match.group(2))
                        expected_sym = (
                            ">" if left_n > right_n else "<" if left_n < right_n else "="
                        )
                        assert correct_opt.label == expected_sym, (
                            f"Comparison mismatch in {level.id}/{q.id}: "
                            f"{left_n} vs {right_n} -> expected {expected_sym}, got {correct_opt.label}"
                        )

            elif isinstance(q, CategorySortQuestion):
                bucket_map = {b.id: b for b in q.buckets}
                assert q.correct_bucket in bucket_map

                if level.category == "german" and set(bucket_map.keys()) == {
                    "der",
                    "die",
                    "das",
                }:
                    for article, expected_color in GERMAN_ARTICLE_COLORS.items():
                        assert bucket_map[article].color.upper() == expected_color
                    if q.display_word in EXPECTED_GERMAN_ARTICLES:
                        assert (
                            q.correct_bucket == EXPECTED_GERMAN_ARTICLES[q.display_word]
                        )

                if level.category == "math" and set(bucket_map.keys()) == {
                    "even",
                    "odd",
                }:
                    num = int(q.display_word)
                    expected_parity = "even" if num % 2 == 0 else "odd"
                    assert q.correct_bucket == expected_parity, (
                        f"Parity mismatch for {num} in {level.id}/{q.id}"
                    )

            elif isinstance(q, SequenceBuilderQuestion):
                assert sorted(q.tiles) == sorted(q.correct_sequence)
                assert q.tiles != q.correct_sequence, (
                    f"Tiles in {level.id}/{q.id} should be scrambled"
                )
                if level.category == "math" and all(t.isdigit() for t in q.correct_sequence):
                    nums = [int(t) for t in q.correct_sequence]
                    assert nums == sorted(nums), (
                        f"Math sequence not sorted ascending in {level.id}/{q.id}: {nums}"
                    )
                elif q.display_result is not None:
                    joined = "".join(q.correct_sequence).replace("ـ", "")
                    assert joined == q.display_result, (
                        f"Sequence join mismatch in {level.id}/{q.id}: "
                        f"'{joined}' != '{q.display_result}'"
                    )

            elif isinstance(q, VisualCountQuestion):
                expected = sum(g.count for g in q.visual_groups)
                assert q.correct_answer == expected
                assert q.correct_answer in q.choices

            elif isinstance(q, CoinBuilderQuestion):
                assert q.target_cents > 0
                assert q.target_cents % 5 == 0
                ct_match = PRICE_CT_PATTERN.match(q.price_label)
                eur_match = PRICE_EUR_PATTERN.match(q.price_label)
                assert ct_match or eur_match
                if ct_match:
                    parsed_cents = int(ct_match.group(1))
                else:
                    assert eur_match is not None
                    parsed_cents = int(eur_match.group(1)) * 100 + int(eur_match.group(2))
                assert parsed_cents == q.target_cents

            elif isinstance(q, MemoryMatchQuestion):
                assert len(q.pairs) in (4, 6, 8)
                for pair in q.pairs:
                    assert pair.left_label.strip()
                    assert pair.right_label.strip()
                    assert pair.visual.strip()

            elif isinstance(q, ShapePuzzleQuestion):
                assert 2 <= len(q.pieces) <= 4
                for piece in q.pieces:
                    assert piece.label.strip()
                    assert piece.shape or piece.visual

            elif isinstance(q, VehicleBuilderQuestion):
                expected_slots = VALID_VEHICLE_SLOTS[q.vehicle]
                actual_slots = {p.slot_id for p in q.parts}
                assert actual_slots == expected_slots, (
                    f"Vehicle '{q.vehicle}' slot mismatch in {level.id}/{q.id}: "
                    f"{actual_slots} != {expected_slots}"
                )


def test_full_alphabet_coverage_arabic_and_german() -> None:
    loader = ContentLoader(CONTENT_DIR)

    # 1. Arabic: all 28 letters covered in levels 1, 2, and 3
    for lvl_id in (
        "arabic-01-letters-audio",
        "arabic-02-harakat-sounds",
        "arabic-03-connecting-forms",
    ):
        lvl = loader.get_level(lvl_id)
        assert lvl is not None
        covered: list[str] = []
        for q in lvl.questions:
            assert isinstance(q, MultipleChoiceQuestion)
            opt_map = {o.id: o.label for o in q.options}
            correct_label = opt_map[q.correct_id]
            base_letter = ARABIC_DIACRITICS_RE.sub("", correct_label)
            if base_letter == "إ":
                base_letter = "أ"
            covered.append(base_letter)
        assert set(covered) == set(ALL_28_ARABIC_LETTERS), (
            f"{lvl_id} missing Arabic letters: {set(ALL_28_ARABIC_LETTERS) - set(covered)}"
        )

    # 2. German ABC audio level: all 30 letters (A-Z + Ä, Ö, Ü, ß)
    de_abc = loader.get_level("german-09-alphabet-audio")
    assert de_abc is not None
    abc_letters = [
        q.correct_id for q in de_abc.questions if isinstance(q, MultipleChoiceQuestion)
    ]
    assert abc_letters == ALL_30_GERMAN_LETTERS, (
        f"german-09-alphabet-audio mismatch: {set(ALL_30_GERMAN_LETTERS) ^ set(abc_letters)}"
    )

    # 3. German vocab basics: all 30 letters covered in prompts & target words
    de_vocab = loader.get_level("german-01-vocab-basics")
    assert de_vocab is not None
    vocab_letters: list[str] = []
    for q in de_vocab.questions:
        assert isinstance(q, MultipleChoiceQuestion)
        prompt_letter = q.prompt.split()[0]
        vocab_letters.append(prompt_letter)
        opt_map = {o.id: o.label for o in q.options}
        correct_word = opt_map[q.correct_id]
        if prompt_letter == "ß":
            assert "ß" in correct_word
        else:
            # Noun starts with the target letter (after article 'der/die/das ')
            noun = correct_word.split()[-1]
            assert noun.startswith(prompt_letter), (
                f"Expected '{correct_word}' to start with '{prompt_letter}'"
            )
    assert vocab_letters == ALL_30_GERMAN_LETTERS


def test_dynamic_level_hot_reload_and_malformed_file_isolation(tmp_path: Path) -> None:
    temp_content = tmp_path / "content"
    shutil.copytree(CONTENT_DIR, temp_content)
    temp_db = tmp_path / "test.db"

    app = create_app(content_dir=temp_content, db_path=temp_db)
    client = TestClient(app)

    initial_health = client.get("/api/health")
    assert initial_health.status_code == 200
    assert initial_health.json()["levels_loaded"] == TOTAL_EXPECTED_LEVELS

    dummy_level = {
        "id": "math-99-bonus-test",
        "category": "math",
        "order": 99,
        "title": "Bonus-Runde",
        "subtitle": "Dynamisch hinzugefügt!",
        "age_range": "6-8",
        "icon": "🎯",
        "theme_color": "#2563EB",
        "rtl": False,
        "questions": [
            {
                "id": "q1",
                "type": "multiple_choice",
                "prompt": "Was ist 1 + 1?",
                "visual": "1 + 1 = ?",
                "options": [
                    {"id": "2", "label": "2"},
                    {"id": "3", "label": "3"},
                ],
                "correct_id": "2",
            }
        ],
    }
    (temp_content / "math" / "level_99_bonus.json").write_text(
        json.dumps(dummy_level), encoding="utf-8"
    )
    (temp_content / "german" / "level_99_broken.json").write_text(
        "{ broken json !!!", encoding="utf-8"
    )

    reload_res = client.post("/api/content/reload")
    assert reload_res.status_code == 200
    report = reload_res.json()
    assert report["reloaded"] is True
    assert report["levels_loaded"] == TOTAL_EXPECTED_LEVELS + 1
    assert report["by_category"]["math"] == EXPECTED_LEVEL_COUNTS["math"] + 1
    assert len(report["errors"]) == 1
    assert "level_99_broken.json" in report["errors"][0]["file"]

    lvl_res = client.get("/api/levels/math-99-bonus-test")
    assert lvl_res.status_code == 200
    assert lvl_res.json()["title"] == "Bonus-Runde"

    cats_res = client.get("/api/categories")
    assert cats_res.status_code == 200
    assert cats_res.json()["total_levels"] == TOTAL_EXPECTED_LEVELS + 1
