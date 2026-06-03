"""FastAPI application entrypoint.

Serves the API under /api and the statically exported Next.js frontend at the
root, all on a single port (8000). The temporary SQLite database is rebuilt on
startup.
"""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from app.api import router
from app.db import reset_database

FRONTEND_DIR = Path(__file__).resolve().parent.parent.parent / "frontend" / "out"


@asynccontextmanager
async def lifespan(app: FastAPI):
    reset_database()
    yield


app = FastAPI(title="Prelegal", lifespan=lifespan)
app.include_router(router)

if FRONTEND_DIR.is_dir():
    app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
