"""API Routes for AEXL MOL."""
from app.routes.models import router as models_router
from app.routes.datasets import router as datasets_router
from app.routes.experiments import router as experiments_router
from app.routes.run import router as run_router
from app.routes.judge import router as judge_router
from app.routes.leaderboard import router as leaderboard_router
from app.routes.metrics import router as metrics_router

__all__ = [
    "models_router",
    "datasets_router",
    "experiments_router",
    "run_router",
    "judge_router",
    "leaderboard_router",
    "metrics_router",
]
