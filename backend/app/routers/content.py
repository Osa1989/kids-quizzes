"""Content API endpoints: categories, levels, and dynamic hot-reload."""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, HTTPException, Query, Request

from ..db import Database
from ..loader import ContentLoader
from ..models import (
    CATEGORIES,
    CategoriesResponse,
    CategoryName,
    CategorySummary,
    Level,
    LevelSummary,
    ReloadReport,
)

router = APIRouter(prefix="/api", tags=["content"])

CATEGORY_META: dict[CategoryName, dict[str, object]] = {
    "arabic": {"label": "Arabic", "native_label": "العربية", "rtl": True},
    "german": {"label": "German", "native_label": "Deutsch", "rtl": False},
    "math": {"label": "Math", "native_label": "Mathe", "rtl": False},
    "toddler": {"label": "Mini 1–3", "native_label": "Mini (1–3)", "rtl": False},
}


@router.get("/categories", response_model=CategoriesResponse)
def get_categories(
    request: Request,
    profile_id: Optional[int] = Query(default=None, ge=1),
) -> CategoriesResponse:
    loader: ContentLoader = request.app.state.loader
    db: Database = request.app.state.db

    progress_map = {}
    if profile_id is not None:
        if db.get_profile(profile_id) is None:
            raise HTTPException(status_code=404, detail="Profile not found")
        progress_map = db.get_profile_progress(profile_id)

    categories: list[CategorySummary] = []
    total_levels = 0

    for cat in CATEGORIES:
        levels = loader.get_category_levels(cat)
        total_levels += len(levels)
        summaries: list[LevelSummary] = []
        total_stars = 0

        for lvl in levels:
            prog = progress_map.get(lvl.id)
            best_stars = prog.best_stars if prog else 0
            best_score = prog.best_score if prog else 0
            completed = prog is not None
            total_stars += best_stars

            q_types = list(dict.fromkeys(q.type for q in lvl.questions))
            summaries.append(
                LevelSummary(
                    id=lvl.id,
                    category=lvl.category,
                    order=lvl.order,
                    title=lvl.title,
                    subtitle=lvl.subtitle,
                    age_range=lvl.age_range,
                    icon=lvl.icon,
                    theme_color=lvl.theme_color,
                    rtl=lvl.rtl,
                    question_count=len(lvl.questions),
                    question_types=q_types,
                    best_stars=best_stars,
                    best_score=best_score,
                    completed=completed,
                )
            )

        meta = CATEGORY_META[cat]
        categories.append(
            CategorySummary(
                id=cat,
                label=str(meta["label"]),
                native_label=str(meta["native_label"]),
                rtl=bool(meta["rtl"]),
                level_count=len(summaries),
                total_stars_earned=total_stars,
                max_stars=len(summaries) * 3,
                levels=summaries,
            )
        )

    return CategoriesResponse(categories=categories, total_levels=total_levels)


@router.get("/levels/{level_id}", response_model=Level)
def get_level(level_id: str, request: Request) -> Level:
    loader: ContentLoader = request.app.state.loader
    level = loader.get_level(level_id)
    if level is None:
        raise HTTPException(status_code=404, detail=f"Level '{level_id}' not found")
    return level


@router.post("/content/reload", response_model=ReloadReport)
def reload_content(request: Request) -> ReloadReport:
    loader: ContentLoader = request.app.state.loader
    return loader.reload()
