"""FastAPI entrypoint for KidsLearn Hub serving REST APIs, custom audio, and static PWA assets."""

from __future__ import annotations

import logging
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse

from .config import get_audio_dir, get_content_dir, get_db_path, get_static_dir
from .db import Database
from .loader import ContentLoader
from .models import HealthResponse
from .routers import content, profiles

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
)


def create_app(
    content_dir: Optional[Path] = None,
    db_path: Optional[Path] = None,
    audio_dir: Optional[Path] = None,
    static_dir: Optional[Path] = None,
    seed_defaults: bool = True,
) -> FastAPI:
    app = FastAPI(
        title="KidsLearn Hub API",
        version="1.0.0",
        description="Offline-first educational game hub for Arabic, German & Math.",
    )

    resolved_content_dir = content_dir or get_content_dir()
    resolved_db_path = db_path or get_db_path()
    resolved_audio_dir = audio_dir or get_audio_dir()
    resolved_static_dir = static_dir or get_static_dir()

    app.state.loader = ContentLoader(resolved_content_dir)
    app.state.db = Database(resolved_db_path, seed_defaults=seed_defaults)
    app.state.audio_dir = resolved_audio_dir
    app.state.static_dir = resolved_static_dir

    app.include_router(content.router)
    app.include_router(profiles.router)

    @app.get("/api/health", response_model=HealthResponse, tags=["health"])
    def health(request: Request) -> HealthResponse:
        loader: ContentLoader = request.app.state.loader
        return HealthResponse(status="ok", levels_loaded=loader.count_levels())

    @app.get("/audio/{file_path:path}", include_in_schema=False)
    def serve_audio(file_path: str, request: Request) -> FileResponse:
        base_dir: Path = request.app.state.audio_dir.resolve()
        candidate = (base_dir / file_path).resolve()
        if not candidate.is_relative_to(base_dir) or not candidate.is_file():
            raise HTTPException(status_code=404, detail="Audio file not found")
        return FileResponse(candidate)

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_spa(full_path: str, request: Request) -> FileResponse:
        if (
            full_path.startswith("api/")
            or full_path == "api"
            or full_path.startswith("audio/")
            or full_path == "audio"
        ):
            raise HTTPException(status_code=404, detail="Not found")
        base_static: Path = request.app.state.static_dir.resolve()
        if not base_static.exists():
            raise HTTPException(
                status_code=404,
                detail="Frontend bundle not built yet",
            )
        if full_path:
            candidate = (base_static / full_path).resolve()
            if candidate.is_relative_to(base_static) and candidate.is_file():
                return FileResponse(candidate)
            if Path(full_path).suffix:
                raise HTTPException(status_code=404, detail="Asset not found")
        index_html = base_static / "index.html"
        if index_html.is_file():
            return FileResponse(index_html)
        raise HTTPException(status_code=404, detail="Frontend index.html not found")

    return app


app = create_app()
