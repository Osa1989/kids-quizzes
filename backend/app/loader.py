"""Dynamic JSON level loader with mtime change detection and graceful error isolation."""

from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Optional

from pydantic import ValidationError

from .models import CATEGORIES, CategoryName, Level, ReloadError, ReloadReport

logger = logging.getLogger("kidslearn.loader")


class ContentLoader:
    def __init__(self, content_dir: Path) -> None:
        self.content_dir = content_dir
        self._levels_by_id: dict[str, Level] = {}
        self._levels_by_category: dict[CategoryName, list[Level]] = {
            cat: [] for cat in CATEGORIES
        }
        self._errors: list[ReloadError] = []
        self._fingerprint: tuple = ()
        self.reload()

    def _compute_fingerprint(self) -> tuple:
        items: list[tuple[str, int, int]] = []
        for cat in CATEGORIES:
            cat_dir = self.content_dir / cat
            if not cat_dir.exists() or not cat_dir.is_dir():
                items.append((cat, -1, 0))
                continue
            try:
                dir_stat = cat_dir.stat()
                items.append((cat, dir_stat.st_mtime_ns, 0))
            except OSError:
                items.append((cat, -1, 0))
                continue

            for path in sorted(cat_dir.glob("*.json")):
                try:
                    st = path.stat()
                    items.append(
                        (f"{cat}/{path.name}", st.st_mtime_ns, st.st_size)
                    )
                except OSError:
                    continue
        return tuple(items)

    def ensure_fresh(self) -> None:
        current_fp = self._compute_fingerprint()
        if current_fp != self._fingerprint:
            self.reload()

    def reload(self) -> ReloadReport:
        levels_by_id: dict[str, Level] = {}
        levels_by_category: dict[CategoryName, list[tuple[int, str, Level]]] = {
            cat: [] for cat in CATEGORIES
        }
        errors: list[ReloadError] = []

        for cat in CATEGORIES:
            cat_dir = self.content_dir / cat
            if not cat_dir.exists() or not cat_dir.is_dir():
                logger.warning("Category content directory missing: %s", cat_dir)
                continue

            for json_path in sorted(cat_dir.glob("*.json")):
                rel_name = f"{cat}/{json_path.name}"
                try:
                    raw_text = json_path.read_text(encoding="utf-8")
                    data = json.loads(raw_text)
                    level = Level.model_validate(data)
                except json.JSONDecodeError as exc:
                    msg = f"Invalid JSON syntax: {exc}"
                    logger.error("Failed to load %s: %s", rel_name, msg)
                    errors.append(ReloadError(file=rel_name, error=msg))
                    continue
                except ValidationError as exc:
                    msg = exc.json()
                    logger.error("Schema validation failed for %s: %s", rel_name, exc)
                    errors.append(ReloadError(file=rel_name, error=msg))
                    continue
                except OSError as exc:
                    msg = f"File read error: {exc}"
                    logger.error("Failed to read %s: %s", rel_name, msg)
                    errors.append(ReloadError(file=rel_name, error=msg))
                    continue

                if level.category != cat:
                    msg = (
                        f"Category mismatch: file is in '{cat}/' but JSON declares "
                        f"category='{level.category}'"
                    )
                    logger.error("Skipping %s: %s", rel_name, msg)
                    errors.append(ReloadError(file=rel_name, error=msg))
                    continue

                if level.id in levels_by_id:
                    msg = f"Duplicate level id '{level.id}'"
                    logger.error("Skipping %s: %s", rel_name, msg)
                    errors.append(ReloadError(file=rel_name, error=msg))
                    continue

                levels_by_id[level.id] = level
                levels_by_category[cat].append((level.order, json_path.name, level))

        sorted_by_category: dict[CategoryName, list[Level]] = {}
        for cat in CATEGORIES:
            entries = sorted(
                levels_by_category[cat], key=lambda item: (item[0], item[1])
            )
            sorted_by_category[cat] = [item[2] for item in entries]

        self._levels_by_id = levels_by_id
        self._levels_by_category = sorted_by_category
        self._errors = errors
        self._fingerprint = self._compute_fingerprint()

        return ReloadReport(
            reloaded=True,
            levels_loaded=len(self._levels_by_id),
            by_category={cat: len(self._levels_by_category[cat]) for cat in CATEGORIES},
            errors=list(self._errors),
        )

    @property
    def errors(self) -> list[ReloadError]:
        return list(self._errors)

    def get_all_levels(self) -> list[Level]:
        self.ensure_fresh()
        result: list[Level] = []
        for cat in CATEGORIES:
            result.extend(self._levels_by_category[cat])
        return result

    def get_category_levels(self, category: CategoryName) -> list[Level]:
        self.ensure_fresh()
        return list(self._levels_by_category[category])

    def get_level(self, level_id: str) -> Optional[Level]:
        self.ensure_fresh()
        return self._levels_by_id.get(level_id)

    def count_levels(self) -> int:
        self.ensure_fresh()
        return len(self._levels_by_id)
