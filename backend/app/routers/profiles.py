"""Profile and progress API endpoints."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, Request, status

from ..db import Database
from ..loader import ContentLoader
from ..models import (
    ProfileCreate,
    ProfileOut,
    ProfileUpdate,
    ProgressIn,
    ProgressOut,
)

router = APIRouter(prefix="/api", tags=["profiles"])


@router.get("/profiles", response_model=list[ProfileOut])
def list_profiles(request: Request) -> list[ProfileOut]:
    db: Database = request.app.state.db
    return db.list_profiles()


@router.post(
    "/profiles",
    response_model=ProfileOut,
    status_code=status.HTTP_201_CREATED,
)
def create_profile(payload: ProfileCreate, request: Request) -> ProfileOut:
    db: Database = request.app.state.db
    return db.create_profile(name=payload.name, avatar=payload.avatar)


@router.put("/profiles/{profile_id}", response_model=ProfileOut)
def update_profile(
    profile_id: int, payload: ProfileUpdate, request: Request
) -> ProfileOut:
    db: Database = request.app.state.db
    updated = db.update_profile(
        profile_id=profile_id, name=payload.name, avatar=payload.avatar
    )
    if updated is None:
        raise HTTPException(status_code=404, detail="Profile not found")
    return updated


@router.delete("/profiles/{profile_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_profile(profile_id: int, request: Request) -> None:
    db: Database = request.app.state.db
    deleted = db.delete_profile(profile_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Profile not found")


@router.post("/progress", response_model=ProgressOut)
def save_progress(payload: ProgressIn, request: Request) -> ProgressOut:
    db: Database = request.app.state.db
    loader: ContentLoader = request.app.state.loader

    if db.get_profile(payload.profile_id) is None:
        raise HTTPException(status_code=404, detail="Profile not found")
    if loader.get_level(payload.level_id) is None:
        raise HTTPException(
            status_code=404, detail=f"Level '{payload.level_id}' not found"
        )

    return db.upsert_progress(
        profile_id=payload.profile_id,
        level_id=payload.level_id,
        stars=payload.stars,
        score=payload.score,
        total_questions=payload.total_questions,
    )
