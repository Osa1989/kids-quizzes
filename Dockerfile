# Stage 1: Build static React + Vite + Tailwind PWA bundle (with locally bundled fonts)
FROM node:20-slim AS frontend-builder

WORKDIR /frontend

COPY frontend/package.json frontend/package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

COPY frontend/ ./
RUN npm run build

# Stage 2: Lightweight Python 3.12-slim runtime (Debian-based for ARM64 Raspberry Pi 4)
FROM python:3.12-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    KIDSLEARN_CONTENT_DIR=/app/content \
    KIDSLEARN_AUDIO_DIR=/app/audio \
    KIDSLEARN_DB_PATH=/app/data/kidslearn.db \
    KIDSLEARN_STATIC_DIR=/app/static

WORKDIR /app

COPY backend/requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r /app/requirements.txt

COPY backend/app /app/app
COPY --from=frontend-builder /frontend/dist /app/static
COPY content /app/content
COPY audio /app/audio

RUN mkdir -p /app/data

EXPOSE 8080

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8080", "--workers", "1"]
