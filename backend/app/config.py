"""Application path configuration supporting local dev, pytest, and Docker."""

from __future__ import annotations

import os
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]


def _resolve_path(env_var: str, docker_path: str, local_relative: str) -> Path:
    env_val = os.getenv(env_var)
    if env_val:
        return Path(env_val)
    docker_candidate = Path(docker_path)
    if docker_candidate.exists():
        return docker_candidate
    return PROJECT_ROOT / local_relative


def get_content_dir() -> Path:
    return _resolve_path("KIDSLEARN_CONTENT_DIR", "/app/content", "content")


def get_audio_dir() -> Path:
    return _resolve_path("KIDSLEARN_AUDIO_DIR", "/app/audio", "audio")


def get_db_path() -> Path:
    env_val = os.getenv("KIDSLEARN_DB_PATH")
    if env_val:
        return Path(env_val)
    if Path("/app/data").exists():
        return Path("/app/data/kidslearn.db")
    return PROJECT_ROOT / "data" / "kidslearn.db"


def get_static_dir() -> Path:
    return _resolve_path("KIDSLEARN_STATIC_DIR", "/app/static", "frontend/dist")
