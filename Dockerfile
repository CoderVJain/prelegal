# syntax=docker/dockerfile:1

# ---- Stage 1: build the static Next.js frontend (-> frontend/out) ----
FROM node:22-bookworm-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# ---- Stage 2: FastAPI backend serving the API and the built frontend ----
FROM python:3.12-slim-bookworm
COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/

WORKDIR /app/backend
ENV UV_LINK_MODE=copy

# Install backend dependencies first for layer caching.
COPY backend/pyproject.toml backend/uv.lock ./
RUN uv sync --frozen --no-dev

# Application code and the data the API reads (paths are resolved relative to
# the project root, one level above backend/).
COPY backend/ ./
COPY category.json /app/category.json
COPY templates/ /app/templates/
COPY --from=frontend /app/frontend/out /app/frontend/out

EXPOSE 8000
CMD ["uv", "run", "--frozen", "--no-dev", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
