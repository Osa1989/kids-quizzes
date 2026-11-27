# KidsLearn Hub 🌟

A self-hosted, **100% offline-capable** educational web app (PWA) for children **ages 1–8**, built to run smoothly on a **Raspberry Pi 4 (ARM64)** and be played on tablets.

## Highlights

- **4 Learning Categories · 29 Built-In Levels:**
  - **العربية (Arabic, RTL · 8 levels):** Full 28-letter Arabic alphabet (`أ`–`ي`) with audio recognition, short vowels (*Harakat*: Fatha, Kasra, Damma) across all 28 letters, initial/medial/final connecting forms for all 28 letters, everyday words, RTL word building, colors & shapes, animals & nature, and Sun vs. Moon letters (`شَمْسِيَّة / قَمَرِيَّة`).
  - **Deutsch (German · 9 levels):** Full 30-letter German alphabet (`A–Z`, `Ä`, `Ö`, `Ü`, `ß`) in both illustrated vocabulary and dedicated ABC audio levels, color-coded **der (blue) / die (red) / das (green)** article sorting, *Silben-Klatschen* syllable building, bilingual German–Arabic memory match, colors & animals, opposites (*Gegenteile*), and singular/plural sorting.
  - **Mathe (Math · 8 levels):** Visual counting (1–10), visual & numeric addition within 10, addition & subtraction within 20 (*Zehnerübergang*), Euro Kiosk coin builder (`2€`–`5c`), *Kleines Einmaleins* multiplication with visual grids, number comparisons (`<`, `>`, `=`), even/odd sorting, and ascending number sequences.
  - **Mini (Ages 1–3 · 4 levels):** Under-3 car, truck, bus, tractor, plane, helicopter, rocket, train & boat assembly games plus colorful geometric shape & animal shadow puzzles with drag-and-drop and toddler-friendly tap-to-snap.
- **8 Reusable, Data-Driven Game Engines:** `multiple_choice`, `category_sort`, `sequence_builder`, `visual_count`, `coin_builder`, `memory_match`, `shape_puzzle`, and `vehicle_builder`.
- **100% Local & Offline-First:** Locally bundled **Noto Sans Arabic** (crisp harakat rendering) and **Nunito** fonts, inline SVGs, Web Audio API synthesized sound effects, and Web Speech API with optional parent-recorded MP3 overrides. Zero external CDNs, ads, or trackers.
- **Kid-Safe Tablet UX:** No logins or passwords—1-tap animal avatar profiles with SQLite star progress, randomized question & answer ordering on every play, gentle retry feedback (no "Game Over"), and installable standalone PWA mode.
- **Lightweight for Raspberry Pi 4:** Single multi-stage container (`python:3.12-slim`) running at ~55 MB RAM.

---

## Quick Start (Docker Compose)

```bash
git clone <your-repo-url> kidslearn
cd kidslearn
docker compose up --build -d
```

Open `http://<your-pi-ip>:8080` on a tablet and choose **Add to Home Screen** for fullscreen PWA mode.

To change the exposed port:

```bash
PORT=9000 docker compose up -d
```

### Mounted Volumes
- `./content:/app/content:ro` — Level JSON files (edit or add new levels directly on the host)
- `./audio:/app/audio:ro` — Optional custom `.mp3` / `.wav` / `.ogg` recordings
- `./data:/app/data` — Persistent SQLite database (`kidslearn.db`)

---

## Adding New Levels (No Rebuild Needed)

Drop any valid `.json` level file into `content/arabic/`, `content/german/`, `content/math/`, or `content/toddler/`. Levels are discovered automatically (sorted by `order`) and can also be reloaded immediately via:

```bash
curl -X POST http://localhost:8080/api/content/reload
```

Malformed JSON files are logged and reported in the reload response without crashing the server.

### Custom Audio Recordings
Place parent-recorded audio files in `./audio/` (for example `audio/katze.mp3`) and set `"audio_file": "katze.mp3"` on a question. If `audio_file` is omitted or missing, the browser's built-in `speechSynthesis` (`ar-SA` / `de-DE` at `0.85x` speed) is used automatically.

---

## Local Development

### Backend (Python 3.12+ / FastAPI)
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt

PYTHONPATH=backend uvicorn app.main:app --reload --port 8080
```

### Frontend (React + Vite + TypeScript + Tailwind)
```bash
cd frontend
npm install
npm run dev      # Dev server on http://localhost:5173 (proxies /api and /audio to :8080)
npm run build    # Production static build into frontend/dist
```

### Automated Tests (`pytest`)
Validates every curriculum JSON file against strict Pydantic v2 schemas, checks math arithmetic/comparisons/parity/coin reachability, verifies 100% Arabic (28 letters) & German (30 letters) alphabet coverage, tests hot-reload + malformed file isolation, and exercises all REST API endpoints:

```bash
PYTHONPATH=backend .venv/bin/pytest -v backend/tests
```

---

## Project Structure

```text
.
├── Dockerfile
├── docker-compose.yml
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI app, /audio & compiled PWA static serving
│   │   ├── models.py        # Pydantic v2 schemas for all 8 question engines
│   │   ├── loader.py        # Dynamic mtime-aware content loader
│   │   ├── db.py            # SQLite profiles & best-star progress persistence
│   │   └── routers/         # /api/categories, /api/levels, /api/profiles, /api/progress
│   └── tests/
│       ├── test_curriculum.py
│       └── test_api.py
├── frontend/
│   ├── public/              # manifest.json & local SVG PWA icons
│   └── src/
│       ├── assets/fonts/    # Locally bundled Noto Sans Arabic & Nunito fonts
│       ├── components/      # ProfilePicker, CategoryTabs, LevelMap, GameShell
│       │   └── engines/     # 8 modular interactive question engines
│       └── utils/           # speech.ts, soundFx.ts, shuffle.ts, api.ts
├── content/                 # 29 data-driven JSON levels (arabic, german, math, toddler)
└── audio/                   # Optional custom parent-recorded audio files
```

---

## REST API Reference

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check and count of loaded levels |
| `GET` | `/api/profiles` | List kid profiles with total stars earned |
| `POST` | `/api/profiles` | Create a kid profile (`name`, `avatar`) |
| `PUT` | `/api/profiles/{id}` | Edit a kid profile's name or avatar |
| `DELETE` | `/api/profiles/{id}` | Delete a kid profile and its progress |
| `GET` | `/api/categories` | List categories & level summaries (optional `?profile_id=`) |
| `GET` | `/api/levels/{level_id}` | Fetch full level JSON with all questions |
| `POST` | `/api/progress` | Save/update best stars & score for `(profile_id, level_id)` |
| `POST` | `/api/content/reload` | Rescan `content/` and return loaded counts & validation errors |
