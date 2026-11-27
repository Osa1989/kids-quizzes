# Specification: KidsLearn Hub (Arabic, German & Math Web Games)

## 1. Project Overview
Build **KidsLearn Hub**, a self-hosted, offline-capable educational web application designed to run on a **Raspberry Pi 4 (ARM64)** and be played by children **under 9 years old** on tablets via a web browser (PWA-ready).

The application is a **single website** with three top-level learning tabs:
1. **Arabic (`العربية`)**
2. **German (`Deutsch`)**
3. **Math (`Mathe`)**

Each category contains multiple progressive **levels**, and each level contains multiple **questions/exercises**. The system must be **strictly data-driven** so new levels and exercises can be added at any time simply by dropping a JSON file into the content directory—without editing application code or rebuilding the container.

**Content Responsibility:** Antigravity MUST author and generate **all initial levels, exercises, questions, distractors, hints, and validation tests** specified in Section 6. Do not leave placeholder or "TODO" exercises.

---

## 2. Non-Negotiables & Constraints
- **Target Hardware:** Raspberry Pi 4 (Linux `arm64/v8`). Keep runtime RAM usage low (< 200 MB).
- **Networking / No mDNS:** Do **not** implement mDNS, Avahi, or Bonjour discovery. The router handles local DNS. Expose a single configurable HTTP port (default `8080`) via Docker Compose.
- **100% Local / Offline-First:** No external CDNs, no Google Fonts network calls, no external APIs, no ads, and no analytics. Bundle all fonts (including clear Arabic script with proper diacritics/harakat support) and visual assets (inline SVGs / emojis / Canvas) locally.
- **Docker Base Images:** Use `python:3.12-slim` (Debian-based) for the runtime image—avoid Alpine (`musl`) to prevent ARM64 wheel compilation issues.
- **Kid-Safe UX:** No passwords, no external links, no destructive actions exposed to kids, no harsh "Game Over" screens. Wrong answers give gentle audio/visual feedback and let the child try again.

---

## 3. System Architecture & Tech Stack

### Stack
- **Frontend:** React + Vite + TypeScript + Tailwind CSS, compiled into static assets and packaged as an installable **PWA** (`manifest.json`, fullscreen standalone mode on tablets).
- **Backend:** Python 3.12 + **FastAPI** + **Pydantic v2** serving both `/api/*` endpoints and the compiled frontend static bundle from a single container.
- **Database:** **SQLite** (stored in a mounted volume `/app/data/kidslearn.db`) for kid profiles, level stars, and sticker rewards.
- **Deployment:** Single multi-stage `Dockerfile` (Node build stage -> `python:3.12-slim` runtime stage) managed by `docker-compose.yml`.

### Directory Layout
```text
kidslearn/
├── docker-compose.yml
├── Dockerfile
├── spec.md
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app, static file serving, startup validation
│   │   ├── models.py            # Pydantic v2 schemas for levels, questions, profiles
│   │   ├── loader.py            # Dynamic level loader from /content directory
│   │   ├── db.py                # SQLite initialization & queries
│   │   └── routers/
│   │       ├── content.py       # Categories, levels, hot-reload endpoint
│   │       └── profiles.py      # Kid profiles, progress, stars
│   ├── tests/
│   │   ├── test_curriculum.py   # Validates every JSON level file & math answers
│   │   └── test_api.py          # API integration tests
│   └── requirements.txt
├── frontend/
│   ├── public/
│   │   ├── manifest.json
│   │   └── icons/               # Local PWA icons (SVG/PNG)
│   ├── src/
│   │   ├── assets/fonts/        # Locally bundled Arabic + kid-friendly Latin fonts
│   │   ├── components/
│   │   │   ├── ProfilePicker.tsx
│   │   │   ├── CategoryTabs.tsx
│   │   │   ├── LevelMap.tsx
│   │   │   ├── GameShell.tsx    # Progress bar, audio button, star celebration
│   │   │   └── engines/         # Reusable interactive question engines
│   │   │       ├── MultipleChoiceEngine.tsx
│   │   │       ├── CategorySortEngine.tsx
│   │   │       ├── SequenceBuilderEngine.tsx
│   │   │       ├── VisualCountEngine.tsx
│   │   │       ├── CoinBuilderEngine.tsx
│   │   │       └── MemoryMatchEngine.tsx
│   │   ├── utils/
│   │   │   ├── speech.ts        # Local MP3 override + Web Speech API fallback
│   │   │   └── soundFx.ts       # Web Audio API synthesized chimes/pops
│   │   └── App.tsx
│   └── package.json
├── content/                     # Bind-mounted into container for hot-adding levels
│   ├── arabic/
│   │   ├── level_01_letters_audio.json
│   │   ├── level_02_harakat_sounds.json
│   │   ├── level_03_connecting_forms.json
│   │   ├── level_04_first_words.json
│   │   └── level_05_word_builder.json
│   ├── german/
│   │   ├── level_01_vocab_basics.json
│   │   ├── level_02_articles_easy.json
│   │   ├── level_03_articles_challenge.json
│   │   ├── level_04_syllables.json
│   │   └── level_05_bilingual_memory.json
│   └── math/
│       ├── level_01_counting_1_10.json
│       ├── level_02_addition_10.json
│       ├── level_03_addition_sub_20.json
│       ├── level_04_euro_kiosk.json
│       └── level_05_multiplication.json
├── audio/                       # Optional parent-recorded MP3s (bind-mounted)
│   └── README.md
└── data/                        # SQLite persistence volume (gitignored)
```

---

## 4. Extensible Level & Question Engine (Data-Driven Design)

### Adding New Levels Without Code Changes
1. The backend scans `/app/content/{category}/*.json` (where `category` is `arabic`, `german`, or `math`).
2. Levels are sorted automatically by their numeric `order` field (fallback: filename).
3. Any new valid `.json` file dropped into `/content/{category}/` must appear in the app automatically (either checked via directory mtime cache on `/api/categories` or triggered via `POST /api/content/reload`).
4. Invalid JSON files must be logged clearly with Pydantic validation errors and skipped gracefully without crashing the server.

### Level JSON Schema (Strict Contract)
Every level file must follow this structure:

```json
{
  "id": "german-02-articles-easy",
  "category": "german",
  "order": 2,
  "title": "Der, Die, Das – Zuhause",
  "subtitle": "Sortiere die Wörter!",
  "age_range": "5-7",
  "icon": "🏠",
  "theme_color": "#3B82F6",
  "rtl": false,
  "questions": [
    {
      "id": "q1",
      "type": "category_sort",
      "prompt": "Welcher Artikel passt?",
      "speak_text": "Tisch",
      "speak_lang": "de-DE",
      "audio_file": null,
      "visual": "🪑",
      "display_word": "Tisch",
      "buckets": [
        { "id": "der", "label": "der", "color": "#2563EB" },
        { "id": "die", "label": "die", "color": "#DC2626" },
        { "id": "das", "label": "das", "color": "#16A34A" }
      ],
      "correct_bucket": "der",
      "hint": "Der Tisch (männlich)"
    }
  ]
}
```

### Supported Reusable Question Types (`question.type`)
Implement **6 clean, modular React question engines** that render any question matching their schema:

1. **`multiple_choice`**:
   - Shows `prompt`, optional `visual` (emoji, large Arabic letter, or equation), audio button, and 2–4 large tappable option cards (`options: [{id, label, visual?}]`, `correct_id`).
   - Supports RTL layout automatically when `rtl: true` or option contains Arabic script.
2. **`category_sort`**:
   - Displays a target item (`visual` + `display_word` + audio) and 2–3 large colored target buckets (e.g., German **der = Blue**, **die = Red**, **das = Green**; or Arabic sun/moon letters, or math Even/Odd).
   - Supports both tap-to-sort and touch drag-and-drop.
3. **`sequence_builder`**:
   - Displays scrambled tiles (`tiles: string[]`) that the child taps in order to assemble a target word or sequence (`correct_sequence: string[]`).
   - Used for **German syllables** (`["To", "ma", "te"]`), **Arabic word assembly** (`["كـ", "ـتـ", "ـا", "ب"]` displaying the connected result live), and **number ordering**.
4. **`visual_count`**:
   - Displays a countable grid of friendly visual icons (e.g., 7 apples `🍎`, or two groups `3 🍎 + 4 🍎`) with large number buttons (`choices: number[]`, `correct_answer: number`).
5. **`coin_builder`**:
   - Displays a snack/toy item with a Euro price tag (e.g., `1,50 €` or `70 ct`).
   - Child taps realistic SVG Euro coins (`2€`, `1€`, `50c`, `20c`, `10c`, `5c`) to add them to a tray until the tray total equals `target_cents`. Includes a "Clear / Remove coin" tap action.
6. **`memory_match`**:
   - A compact grid of face-down cards (4, 6, or 8 pairs) where kids flip pairs—e.g., German word (`die Katze`) paired with Arabic word (`قطة`) + visual icon, speaking each card aloud when flipped.

---

## 5. Audio, Language & Tablet UX Requirements

### Audio Engine (`speech.ts`)
- Every question with `speak_text` or `audio_file` displays a large, friendly **Speaker Button (`🔊`)** and auto-plays once when the question loads (with a global mute toggle in the header).
- **Resolution order:**
  1. If `audio_file` is set and exists at `/audio/<audio_file>`, play the HTML5 `<audio>` file.
  2. Otherwise, use `window.speechSynthesis` with `speak_lang` (`ar-SA` / `ar-EG` / `ar` fallback for Arabic; `de-DE` for German), slightly slowed (`rate: 0.85`) for young learners.
  3. Gracefully degrade (no errors) if a tablet browser has no matching voice installed.

### Tablet Ergonomics (Under-9 Audience)
- **Touch Targets:** Minimum `56px × 56px` (prefer `72px+` for primary answer cards). Prevent accidental text selection (`user-select: none`) and double-tap zoom.
- **Arabic Typography:** Bundle a clean, high-legibility Arabic font (e.g., **Noto Sans Arabic** or **Vazirmatn** / **Readex Pro**) so *Harakat* (Fatha `َ`, Kasra `ِ`, Damma `ُ`, Sukun `ْ`) render crisply at large sizes (`text-4xl` to `text-6xl`) with `dir="rtl"`.
- **German Article Color Standard:** Consistently apply German primary school colors:
  - `der` = Blue (`#2563EB`)
  - `die` = Red (`#DC2626`)
  - `das` = Green (`#16A34A`)
- **Feedback & Rewards:**
  - Correct answer: cheerful synthesized chime (`soundFx.ts`), green pulse/confetti burst, auto-advance after ~1.1s.
  - Incorrect answer: gentle wobble animation + soft low tone, option fades slightly, child retries until correct (track first-try accuracy for star rating: 3 stars ≥ 90%, 2 stars ≥ 70%, 1 star on completion).
- **No-Login Profiles:** Launch screen shows kid avatars (seed 3 editable slots or allow adding a child with Name + Animal Avatar). Switching profiles takes 1 tap.

---

## 6. Initial Curriculum (To Be Generated by Antigravity)

Antigravity must create **at least 5 levels per category** (15 levels total), with **10 questions per level** (except `memory_match` levels which contain 3–4 rounds of increasing pair counts: 4, 6, and 8 pairs). Every question must be pedagogically accurate, age-appropriate (ages 3–8), and fun.

### Tab 1: Arabic (`content/arabic/`)
1. **`level_01_letters_audio.json`** (Ages 3–5, `multiple_choice`, 10 questions): Listen to spoken Arabic letter names (`أ، ب، ت، ث، ج، ح، خ، د، ر، س، ش، ص، ع، ف، ق، ك، ل، م، ن، ه، و، ي`) and tap the matching giant letter.
2. **`level_02_harakat_sounds.json`** (Ages 4–6, `multiple_choice`, 10 questions): Distinguish short vowels (*Fatha, Kasra, Damma*) on letters—e.g., hear/match `بَ` vs `بِ` vs `بُ`, `تَ` vs `تِ` vs `تُ`, `مَ` vs `مِ` vs `مُ`.
3. **`level_03_connecting_forms.json`** (Ages 5–7, `multiple_choice`, 10 questions): Match an isolated letter (e.g., `ع`, `ك`, `ه`, `ب`, `ج`) to its initial/medial/final form inside a highlighted real word, or identify which letter starts a spoken word.
4. **`level_04_everyday_words.json`** (Ages 5–8, `multiple_choice`, 10 questions): Picture + spoken Arabic word matching everyday kids' vocabulary with full harakat (e.g., `قِطَّة`, `بَيْت`, `شَمْس`, `قَمَر`, `سَيَّارَة`, `تُفَّاحَة`, `كِتَاب`, `مَاء`, `سَمَكَة`, `كَلْب`).
5. **`level_05_word_builder.json`** (Ages 6–8, `sequence_builder`, 10 questions): Assemble simple 3–4 letter Arabic words from letter tiles in RTL order (e.g., `أَ + سَ + د` -> `أَسَد`, `بَ + يْ + ت` -> `بَيْت`, `قَ + لَ + م` -> `قَلَم`).

### Tab 2: German (`content/german/`)
1. **`level_01_vocab_basics.json`** (Ages 3–5, `multiple_choice`, 10 questions): Audio + picture vocabulary matching for everyday objects, animals, and colors (*der Hund, die Katze, der Apfel, das Auto, die Sonne, der Ball, das Haus, der Baum, die Blume, das Buch*).
2. **`level_02_articles_easy.json`** (Ages 5–7, `category_sort`, 10 questions): Classic **der / die / das** sorting with clear household & animal nouns using Blue/Red/Green buckets.
3. **`level_03_articles_challenge.json`** (Ages 6–8, `category_sort`, 10 questions): Trickier everyday nouns (*das Mädchen, der Käse, die Butter, das Brot, der Löffel, die Gabel, das Messer, der Mond, die Sonne, das Fenster*).
4. **`level_04_syllables.json`** (Ages 6–8, `sequence_builder`, 10 questions): German *Silben-Klatschen* reading practice—assemble spoken words from syllable tiles (*To-ma-te, Ba-na-ne, Ele-fant, Schmet-ter-ling, Kro-ko-dil, Au-to-bus, Pa-pa-gei, Erd-bee-re, Re-gen-bo-gen, Feu-er-wehr*).
5. **`level_05_bilingual_memory.json`** (Ages 5–8, `memory_match`, 3 progressive boards): Match German words with their Arabic equivalents + matching visual hints (Round 1: 4 pairs Animals; Round 2: 6 pairs Food; Round 3: 6 pairs Nature/Home).

### Tab 3: Math (`content/math/`)
1. **`level_01_counting_1_10.json`** (Ages 3–5, `visual_count`, 10 questions): Count illustrated objects (1 to 10) and tap the matching numeral.
2. **`level_02_addition_10.json`** (Ages 5–6, `visual_count` & `multiple_choice`, 10 questions): Visual addition within 10 (e.g., `3 🍎 + 2 🍎 = ?`) progressing to numeric equations up to 10.
3. **`level_03_add_sub_20.json`** (Ages 6–7, `multiple_choice`, 10 questions): Addition and subtraction within 20, including crossing ten (*Zehnerübergang*, e.g., `8 + 5`, `14 - 6`).
4. **`level_04_euro_kiosk.json`** (Ages 6–8, `coin_builder`, 10 questions): Pay exact amounts in Euros and Cents for cartoon kiosk items (`30 ct`, `50 ct`, `70 ct`, `1,20 €`, `1,50 €`, `2,30 €`, `3,50 €`, etc.).
5. **`level_05_multiplication.json`** (Ages 7–8, `multiple_choice`, 10 questions): *Kleines Einmaleins* (2×, 3×, 4×, 5×, and 10× tables) with optional visual grouping hints (e.g., `3 × 4` shown as 3 rows of 4 stars).

---

## 7. Backend API & SQLite Schema

### SQLite Tables (`data/kidslearn.db`)
- `profiles (id INTEGER PRIMARY KEY, name TEXT NOT NULL, avatar TEXT NOT NULL, created_at TIMESTAMP)`
- `progress (profile_id INTEGER, level_id TEXT, best_stars INTEGER, best_score INTEGER, total_questions INTEGER, completed_at TIMESTAMP, PRIMARY KEY (profile_id, level_id))`

### REST Endpoints
- `GET /api/health` -> `{"status": "ok", "levels_loaded": <int>}`
- `GET /api/profiles` / `POST /api/profiles` / `DELETE /api/profiles/{id}`
- `GET /api/categories` -> Returns summary counts and ordered level metadata for `arabic`, `german`, and `math` (plus profile's `best_stars` if `profile_id` query param is passed).
- `GET /api/levels/{level_id}` -> Returns the full level JSON including all questions.
- `POST /api/progress` -> Saves/updates best stars & score for `(profile_id, level_id)`.
- `POST /api/content/reload` -> Forces immediate rescan & validation of `/app/content/` and returns a JSON report of loaded levels and any validation errors.

---

## 8. Docker Compose Configuration
Provide a ready-to-run `docker-compose.yml`:
- Service name: `kidslearn`
- Build context: `.`
- Port mapping: `${PORT:-8080}:8080`
- Volumes:
  - `./content:/app/content:ro` (easy level editing/additions from host)
  - `./audio:/app/audio:ro` (optional custom MP3 recordings)
  - `./data:/app/data` (persistent SQLite DB)
- `restart: unless-stopped`

---

## 9. Implementation Plan & Verification Criteria

Execute in clean phases and verify each phase before advancing:
1. **Phase 1 – Backend & Schema:** Implement Pydantic models, dynamic content loader, SQLite persistence, and REST API.
2. **Phase 2 – Full Curriculum Generation:** Generate all 15 JSON level files under `content/` covering Arabic, German, and Math with zero placeholders.
3. **Phase 3 – Automated Curriculum Validation (`pytest`):** Write and run `backend/tests/test_curriculum.py` to assert:
   - Every JSON file parses strictly against Pydantic models.
   - All `id` values are unique across levels and within questions.
   - Every `correct_id`, `correct_bucket`, or `correct_answer` exists in the options/buckets and is mathematically/linguistically valid.
   - Adding a dummy level JSON file dynamically registers it via `/api/content/reload`.
4. **Phase 4 – Frontend & Game Engines:** Build the React + Vite + Tailwind PWA with top-level tabs (`العربية`, `Deutsch`, `Mathe`), Profile Picker, Level Map, all 6 game engines, local font bundling, `speech.ts`, and `soundFx.ts`.
5. **Phase 5 – Docker Build & End-to-End Smoke Test:** Build the multi-stage Docker image, verify startup, hit `/api/health` and `/api/categories`, and verify the frontend renders cleanly at tablet viewport sizes (`768×1024` and `1024×768`) in both LTR and RTL modes.
