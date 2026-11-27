# KidsLearn Hub – Implementation Plan

A phased execution plan for building **KidsLearn Hub** (offline-first Arabic, German & Math educational web app for Raspberry Pi 4 ARM64 and tablets), derived from [spec.md](./spec.md).

---

## Phase 1 – Backend, Pydantic v2 Schemas & SQLite Persistence
- **Files:** `backend/requirements.txt`, `backend/app/config.py`, `backend/app/models.py`, `backend/app/loader.py`, `backend/app/db.py`, `backend/app/routers/content.py`, `backend/app/routers/profiles.py`, `backend/app/main.py`, `audio/README.md`, `.gitignore`.
- **Schemas (`models.py`):** Strict Pydantic v2 discriminated union (`Field(discriminator="type")`) for all 6 question engines:
  1. `multiple_choice` (`options[2..4]`, `correct_id`, optional `visual`, `visual_grid` for multiplication rows×cols, `highlight_word`)
  2. `category_sort` (`display_word`, `buckets[2..3]`, `correct_bucket`, optional `visual`)
  3. `sequence_builder` (`tiles`, `correct_sequence`, optional `visual`, `display_result`)
  4. `visual_count` (`visual_groups: [{icon, count}]`, optional `operator`, `choices`, `correct_answer`)
  5. `coin_builder` (`item_name`, `visual`, `price_label`, `target_cents`, `available_coins`)
  6. `memory_match` (`round_label`, `pairs[4..8]` with bilingual `left_*` / `right_*` fields & `visual`)
- **Dynamic Loader (`loader.py`):**
  - Scans `content/{arabic,german,math}/*.json`, sorts by `(order, filename)`.
  - Tracks directory and file `mtime` fingerprint so newly dropped/edited/removed JSON files auto-refresh on `/api/categories` and `/api/levels/{level_id}`.
  - Logs and collects invalid JSON / schema / duplicate-ID errors without crashing the app.
- **Database (`db.py`):**
  - SQLite (`data/kidslearn.db` locally or `/app/data/kidslearn.db` in Docker) with `PRAGMA foreign_keys = ON`.
  - Tables: `profiles` and `progress` (`ON DELETE CASCADE`), seeded on first run with 3 kid-friendly editable starter profiles if empty.
  - `POST /api/progress` retains `MAX(best_stars)` and `MAX(best_score)` per `(profile_id, level_id)`.
- **REST API & Static Serving (`main.py`, `routers/`):**
  - `GET /api/health`
  - `GET /api/profiles`, `POST /api/profiles`, `PUT /api/profiles/{id}`, `DELETE /api/profiles/{id}`
  - `GET /api/categories` (optional `?profile_id=`)
  - `GET /api/levels/{level_id}`
  - `POST /api/progress`
  - `POST /api/content/reload`
  - Safe static serving for `/audio/{filename}` and compiled frontend SPA fallback (when present).

---

## Phase 2 – Complete Initial Curriculum (15 JSON Levels, Zero Placeholders)
Generate all 15 pedagogically accurate JSON files (140 exercises + 3 progressive bilingual memory boards):
- **Arabic (`content/arabic/`, `rtl: true`):**
  1. `level_01_letters_audio.json` (`multiple_choice`, 10 Qs, ages 3–5)
  2. `level_02_harakat_sounds.json` (`multiple_choice`, 10 Qs, ages 4–6)
  3. `level_03_connecting_forms.json` (`multiple_choice`, 10 Qs, ages 5–7)
  4. `level_04_everyday_words.json` (`multiple_choice`, 10 Qs, ages 5–8)
  5. `level_05_word_builder.json` (`sequence_builder`, 10 Qs, ages 6–8)
- **German (`content/german/`, `rtl: false`):**
  1. `level_01_vocab_basics.json` (`multiple_choice`, 10 Qs, ages 3–5)
  2. `level_02_articles_easy.json` (`category_sort`, 10 Qs, ages 5–7, Blue/Red/Green buckets)
  3. `level_03_articles_challenge.json` (`category_sort`, 10 Qs, ages 6–8, trickier nouns)
  4. `level_04_syllables.json` (`sequence_builder`, 10 Qs, ages 6–8, Silben-Klatschen)
  5. `level_05_bilingual_memory.json` (`memory_match`, 3 progressive boards: 4, 6, 6 pairs, ages 5–8)
- **Math (`content/math/`, `rtl: false`):**
  1. `level_01_counting_1_10.json` (`visual_count`, 10 Qs, ages 3–5)
  2. `level_02_addition_10.json` (`visual_count` + `multiple_choice`, 10 Qs, ages 5–6)
  3. `level_03_add_sub_20.json` (`multiple_choice`, 10 Qs, ages 6–7, incl. Zehnerübergang)
  4. `level_04_euro_kiosk.json` (`coin_builder`, 10 Qs, ages 6–8)
  5. `level_05_multiplication.json` (`multiple_choice`, 10 Qs, ages 7–8, 2×/3×/4×/5×/10× with `visual_grid`)

---

## Phase 3 – Automated Curriculum & API Validation (`pytest`)
- **`backend/tests/test_curriculum.py`:**
  - Parses all 15 level JSON files strictly via Pydantic v2 models and asserts zero loader errors.
  - Verifies unique `level.id` across all files, unique `question.id` within each level, exact level counts (5 per category), and question counts (10 per standard level, 3 rounds for memory match).
  - Verifies zero placeholder strings (`TODO`, `TBD`, `placeholder`, `Lorem`).
  - Validates every answer semantically:
    - `multiple_choice`: `correct_id` in unique `options`, and for Math equations (`+`, `-`, `×`) verifies computed result matches the correct option's numeric value (and `visual_grid` `rows * cols` matches for multiplication).
    - `category_sort`: `correct_bucket` in `buckets`, and German article buckets strictly enforce `der=#2563EB`, `die=#DC2626`, `das=#16A34A`.
    - `sequence_builder`: `tiles` is a scrambled permutation of `correct_sequence`; joining `correct_sequence` matches `display_result`.
    - `visual_count`: `correct_answer == sum(group.count)` and `correct_answer in choices`.
    - `coin_builder`: `target_cents > 0`, divisible by `5`, matches `price_label`, and is representable with `available_coins`.
    - `memory_match`: unique pair IDs and non-empty bilingual labels/visuals.
  - Tests dynamic hot-add by dropping a temporary dummy level JSON into a temp content dir and hitting `POST /api/content/reload` + `GET /api/categories`, plus graceful skipping of a malformed JSON file.
- **`backend/tests/test_api.py`:**
  - Tests `/api/health`, profile CRUD + cascade delete, `/api/categories` (with/without `profile_id`), `/api/levels/{level_id}`, `/api/progress` best-score retention, and 404/422 error handling.

---

## Phase 4 – Frontend PWA & 6 Interactive Game Engines
- React + Vite + TypeScript + Tailwind CSS under `frontend/`.
- Locally bundled **Noto Sans Arabic** (crisp harakat rendering) and kid-friendly Latin font (e.g., **Nunito** / **Fredoka**) in `frontend/src/assets/fonts/` — zero external network calls.
- Installable PWA (`manifest.json`, local SVG/PNG icons, standalone tablet mode, touch-safe CSS `user-select: none`, `touch-action: manipulation`, ≥56–72px targets).
- Components: `ProfilePicker`, `CategoryTabs` (`العربية`, `Deutsch`, `Mathe`), `LevelMap`, `GameShell` (progress bar, global mute, speaker button, gentle wobble retry, confetti/star celebration, 3/2/1 star calculation).
- All 6 modular engines: `MultipleChoiceEngine`, `CategorySortEngine` (tap + touch drag-and-drop), `SequenceBuilderEngine` (live RTL Arabic connection), `VisualCountEngine`, `CoinBuilderEngine` (realistic inline SVG Euro coins), `MemoryMatchEngine`.
- Audio: `speech.ts` (local `/audio/<file>` override -> `speechSynthesis` at `rate: 0.85` -> silent graceful fallback) and `soundFx.ts` (Web Audio API chimes/pops).

---

## Phase 5 – Multi-Stage Docker Build & End-to-End Verification
- Multi-stage `Dockerfile`: Node 20 build stage -> `python:3.12-slim` runtime stage (ARM64 compatible, low RAM < 200 MB).
- `docker-compose.yml` (`kidslearn`, `${PORT:-8080}:8080`, `./content`, `./audio`, `./data`, `restart: unless-stopped`).
- Smoke-test container startup, `/api/health`, `/api/categories`, and tablet viewports (`768×1024` portrait and `1024×768` landscape) in LTR and RTL modes.

---

## Edge Cases & Design Decisions Confirmed
1. **Filename Alignment (`spec.md` §3 vs §6):** Section 3 listed `level_04_first_words.json` and `level_03_addition_sub_20.json`, whereas Section 6 specified `level_04_everyday_words.json` and `level_03_add_sub_20.json`. We follow Section 6's curriculum filenames; the loader discovers any `*.json` dynamically by `order`.
2. **Arabic Word Assembly (`sequence_builder`):** Tiles hold clean Arabic letter+harakat units (e.g., `["أَ", "سَ", "د"]`). Joining them in an `dir="rtl"` container lets Unicode shaping render connected cursive forms automatically, while stripping any optional tatweel (`ـ`) if custom levels use positional forms.
3. **German Article Color Consistency:** Enforced both in JSON data and via `test_curriculum.py` (`der` = `#2563EB`, `die` = `#DC2626`, `das` = `#16A34A`).
4. **Best-Score Preservation & Safe Profile Deletion:** Replaying a level never downgrades a child's `best_stars` or `best_score`; deleting a profile cascades to its `progress` rows.
5. **Malformed Drop-In JSON Isolation:** Any bad JSON file added to `content/` is reported in `/api/content/reload` (`errors` array) and logged, without preventing valid levels from loading.
6. **Configurable Paths for Dev/Test/Docker:** Backend resolves `content/`, `audio/`, `data/kidslearn.db`, and `static/` via environment variables with automatic fallback between `/app/*` (Docker) and workspace root (local dev/pytest).
