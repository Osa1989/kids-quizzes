"""SQLite database initialization and queries for kid profiles and level progress."""

from __future__ import annotations

import sqlite3
from contextlib import contextmanager
from pathlib import Path
from typing import Iterator, Optional

from .models import ProfileOut, ProgressOut

DEFAULT_PROFILES: list[tuple[str, str]] = [
    ("Lina", "🦊"),
    ("Adam", "🦁"),
    ("Maya", "🐼"),
]


class Database:
    def __init__(self, db_path: Path, seed_defaults: bool = True) -> None:
        self.db_path = db_path
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self.init_db(seed_defaults=seed_defaults)

    @contextmanager
    def _connect(self) -> Iterator[sqlite3.Connection]:
        conn = sqlite3.connect(self.db_path, timeout=10.0)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON;")
        try:
            yield conn
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def init_db(self, seed_defaults: bool = True) -> None:
        with self._connect() as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS meta (
                    key TEXT PRIMARY KEY,
                    value TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS profiles (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    avatar TEXT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                );

                CREATE TABLE IF NOT EXISTS progress (
                    profile_id INTEGER NOT NULL,
                    level_id TEXT NOT NULL,
                    best_stars INTEGER NOT NULL DEFAULT 0,
                    best_score INTEGER NOT NULL DEFAULT 0,
                    total_questions INTEGER NOT NULL DEFAULT 0,
                    completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    PRIMARY KEY (profile_id, level_id),
                    FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
                );
                """
            )

            if seed_defaults:
                seeded = conn.execute(
                    "SELECT value FROM meta WHERE key = 'seeded_profiles'"
                ).fetchone()
                if seeded is None:
                    existing_count = conn.execute(
                        "SELECT COUNT(*) AS cnt FROM profiles"
                    ).fetchone()["cnt"]
                    if existing_count == 0:
                        conn.executemany(
                            "INSERT INTO profiles (name, avatar) VALUES (?, ?)",
                            DEFAULT_PROFILES,
                        )
                    conn.execute(
                        "INSERT INTO meta (key, value) VALUES ('seeded_profiles', '1')"
                    )

    def list_profiles(self) -> list[ProfileOut]:
        with self._connect() as conn:
            rows = conn.execute(
                """
                SELECT
                    p.id,
                    p.name,
                    p.avatar,
                    p.created_at,
                    COALESCE(SUM(pr.best_stars), 0) AS total_stars,
                    COUNT(pr.level_id) AS completed_levels
                FROM profiles p
                LEFT JOIN progress pr ON pr.profile_id = p.id
                GROUP BY p.id
                ORDER BY p.id ASC
                """
            ).fetchall()
            return [
                ProfileOut(
                    id=row["id"],
                    name=row["name"],
                    avatar=row["avatar"],
                    created_at=str(row["created_at"]),
                    total_stars=int(row["total_stars"]),
                    completed_levels=int(row["completed_levels"]),
                )
                for row in rows
            ]

    def get_profile(self, profile_id: int) -> Optional[ProfileOut]:
        with self._connect() as conn:
            row = conn.execute(
                """
                SELECT
                    p.id,
                    p.name,
                    p.avatar,
                    p.created_at,
                    COALESCE(SUM(pr.best_stars), 0) AS total_stars,
                    COUNT(pr.level_id) AS completed_levels
                FROM profiles p
                LEFT JOIN progress pr ON pr.profile_id = p.id
                WHERE p.id = ?
                GROUP BY p.id
                """,
                (profile_id,),
            ).fetchone()
            if row is None:
                return None
            return ProfileOut(
                id=row["id"],
                name=row["name"],
                avatar=row["avatar"],
                created_at=str(row["created_at"]),
                total_stars=int(row["total_stars"]),
                completed_levels=int(row["completed_levels"]),
            )

    def create_profile(self, name: str, avatar: str) -> ProfileOut:
        with self._connect() as conn:
            cursor = conn.execute(
                "INSERT INTO profiles (name, avatar) VALUES (?, ?)",
                (name, avatar),
            )
            profile_id = int(cursor.lastrowid)
        profile = self.get_profile(profile_id)
        assert profile is not None
        return profile

    def update_profile(
        self,
        profile_id: int,
        name: Optional[str] = None,
        avatar: Optional[str] = None,
    ) -> Optional[ProfileOut]:
        existing = self.get_profile(profile_id)
        if existing is None:
            return None
        new_name = name if name is not None else existing.name
        new_avatar = avatar if avatar is not None else existing.avatar
        with self._connect() as conn:
            conn.execute(
                "UPDATE profiles SET name = ?, avatar = ? WHERE id = ?",
                (new_name, new_avatar, profile_id),
            )
        return self.get_profile(profile_id)

    def delete_profile(self, profile_id: int) -> bool:
        with self._connect() as conn:
            cursor = conn.execute(
                "DELETE FROM profiles WHERE id = ?", (profile_id,)
            )
            return cursor.rowcount > 0

    def get_profile_progress(self, profile_id: int) -> dict[str, ProgressOut]:
        with self._connect() as conn:
            rows = conn.execute(
                """
                SELECT profile_id, level_id, best_stars, best_score, total_questions, completed_at
                FROM progress
                WHERE profile_id = ?
                """,
                (profile_id,),
            ).fetchall()
            return {
                row["level_id"]: ProgressOut(
                    profile_id=row["profile_id"],
                    level_id=row["level_id"],
                    best_stars=int(row["best_stars"]),
                    best_score=int(row["best_score"]),
                    total_questions=int(row["total_questions"]),
                    completed_at=str(row["completed_at"]),
                )
                for row in rows
            }

    def upsert_progress(
        self,
        profile_id: int,
        level_id: str,
        stars: int,
        score: int,
        total_questions: int,
    ) -> ProgressOut:
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO progress (profile_id, level_id, best_stars, best_score, total_questions, completed_at)
                VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
                ON CONFLICT(profile_id, level_id) DO UPDATE SET
                    best_stars = MAX(progress.best_stars, excluded.best_stars),
                    best_score = MAX(progress.best_score, excluded.best_score),
                    total_questions = excluded.total_questions,
                    completed_at = CURRENT_TIMESTAMP
                """,
                (profile_id, level_id, stars, score, total_questions),
            )
            row = conn.execute(
                """
                SELECT profile_id, level_id, best_stars, best_score, total_questions, completed_at
                FROM progress
                WHERE profile_id = ? AND level_id = ?
                """,
                (profile_id, level_id),
            ).fetchone()
            assert row is not None
            return ProgressOut(
                profile_id=row["profile_id"],
                level_id=row["level_id"],
                best_stars=int(row["best_stars"]),
                best_score=int(row["best_score"]),
                total_questions=int(row["total_questions"]),
                completed_at=str(row["completed_at"]),
            )
