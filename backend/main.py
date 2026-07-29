"""
Main FastAPI Application Entry Point — Elevare AI Education Platform
Python is the primary backend (Port 8000).

Features:
  - JWT Authentication (bcrypt + jose)
  - SQLAlchemy ORM on SQLite (shared with original Prisma schema)
  - Rate limiting via slowapi (1000 req / 15 min per IP)
  - Multi-agent AI pipeline (Groq LLaMA-3.3-70b + fallback models)
  - RL Agent (UCB Bandit) for personalized content adaptation
  - 6 Learning Styles (Standard, Game, Story, Puzzle, Visual, Podcast)
  - YouTube video integration
  - XP / Level gamification
  - Production static file serving for React client build
"""
import os
import logging
from pathlib import Path

import uvicorn
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

from database import run_migrations, engine
import models

# Import routers
from routes import auth, plans, ai_tutor, admin

# ─── Logging ──────────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger(__name__)

# ─── Database Bootstrap ────────────────────────────────────────────────────────
# Ensure all tables exist (creates new columns if schema evolved)
models.Base.metadata.create_all(bind=engine)
run_migrations()

# ─── Rate Limiter ──────────────────────────────────────────────────────────────
limiter = Limiter(key_func=get_remote_address, default_limits=["1000/15minutes"])

# ─── FastAPI App ──────────────────────────────────────────────────────────────
app = FastAPI(
    title="Elevare — AI-Powered Adaptive Learning Platform",
    description=(
        "Primary backend for Elevare. Built on FastAPI + Python. "
        "Powers multi-agent curriculum generation, RL-driven content adaptation, "
        "YouTube video integration, XP gamification, and 6 adaptive learning styles."
    ),
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json"
)

# Attach rate limiter
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# ─── CORS ─────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=".*",   # Allow any origin (dev-friendly; restrict in prod)
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── API Routes ───────────────────────────────────────────────────────────────
app.include_router(auth.router,     prefix="/api/auth",     tags=["Authentication"])
app.include_router(plans.router,    prefix="/api/plan",     tags=["Plans & Content"])
app.include_router(ai_tutor.router, prefix="/api/ai-tutor", tags=["AI Tutor (Aura)"])
app.include_router(admin.router,    prefix="/api/admin",    tags=["Admin Dashboard"])


# ─── Health Check ─────────────────────────────────────────────────────────────
@app.get("/health", tags=["Health"])
def health_check():
    return {
        "status": "ok",
        "service": "elevare-backend",
        "engine": "FastAPI + Python + Groq",
        "version": "1.0.0"
    }


# ─── Production: Serve React Client Build ─────────────────────────────────────
NODE_ENV = os.getenv("NODE_ENV", "development")
CLIENT_DIST = Path(__file__).parent.parent / "client" / "dist"

if NODE_ENV == "production" and CLIENT_DIST.exists():
    logger.info(f"[Production] Serving React client from {CLIENT_DIST}")
    app.mount("/assets", StaticFiles(directory=str(CLIENT_DIST / "assets")), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    async def serve_spa(full_path: str):
        """Catch-all route: serves the React SPA for client-side routing."""
        index = CLIENT_DIST / "index.html"
        if index.exists():
            return FileResponse(str(index))
        return {"error": "Client build not found. Run: cd client && npm run build"}
elif NODE_ENV == "production":
    logger.warning(
        f"[Production] client/dist not found at {CLIENT_DIST}. "
        "Run 'cd client && npm run build' to create the production bundle."
    )


# ─── Entry Point ──────────────────────────────────────────────────────────────
if __name__ == "__main__":
    port = int(os.getenv("PORT", 8000))
    logger.info(f"Starting Elevare backend on port {port}...")
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
