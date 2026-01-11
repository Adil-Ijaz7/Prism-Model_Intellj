"""AEXL Model Orchestration Layer (MOL) - Main FastAPI Application."""
from contextlib import asynccontextmanager
from fastapi import FastAPI, APIRouter
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import os
import logging
from pathlib import Path

# Load environment variables
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from app.config import get_settings
from app.database import init_db, close_db
from app.routes import (
    models_router,
    datasets_router,
    experiments_router,
    run_router,
    judge_router,
    leaderboard_router,
    metrics_router,
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager."""
    # Startup
    logger.info("Starting AEXL Model Orchestration Layer...")
    try:
        await init_db()
        logger.info("Database initialized successfully")
    except Exception as e:
        logger.warning(f"Database initialization skipped: {e}")
    
    yield
    
    # Shutdown
    logger.info("Shutting down AEXL MOL...")
    await close_db()


# Create FastAPI app
app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="""
    AEXL Model Orchestration Layer (MOL) - Infrastructure for evaluating and comparing LLM models.
    
    ## Features
    - Evaluate LLM models using configurable evaluation suites
    - LLM-as-Judge scoring with customizable rubrics
    - Support for multiple scoring dimensions (correctness, relevance, coherence, etc.)
    - Dataset ingestion (CSV, JSONL)
    - Experiment tracking and reproducibility via YAML configs
    - Model leaderboards and metrics
    - Regression testing via experiment comparison
    - Cost and latency tracking
    
    ## Default Models
    - anthropic/claude-sonnet-4.5 (Judge model)
    - xiaomi/mimo-v2-flash
    - deepseek/deepseek-r1:free
    - meta-llama/llama-3.3-8b-instruct:free
    - mistralai/devstral-small:free
    """,
    lifespan=lifespan,
)

# Create API router with /api prefix
api_router = APIRouter(prefix="/api")

# Health check endpoint
@api_router.get("/")
async def root():
    """Root endpoint - health check."""
    return {
        "name": settings.app_name,
        "version": settings.app_version,
        "status": "healthy",
    }


@api_router.get("/health")
async def health():
    """Health check endpoint."""
    return {"status": "ok"}


# Include all routers
api_router.include_router(models_router)
api_router.include_router(datasets_router)
api_router.include_router(experiments_router)
api_router.include_router(run_router)
api_router.include_router(judge_router)
api_router.include_router(leaderboard_router)
api_router.include_router(metrics_router)

# Add API router to app
app.include_router(api_router)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins.split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Seed default models endpoint
@api_router.post("/seed/models")
async def seed_models():
    """Seed default models into the database."""
    from sqlalchemy import select
    from app.database import async_session_maker
    from app.models.model import Model
    
    default_models = [
        {
            "name": "DeepSeek R1 (Free)",
            "provider": "deepseek",
            "model_id": "deepseek/deepseek-r1:free",
            "description": "Free reasoning model, excellent for chain-of-thought evaluation. DEFAULT JUDGE.",
            "context_length": 64000,
            "cost_per_input_token": 0.0,
            "cost_per_output_token": 0.0,
            "is_free": True,
            "is_judge_capable": True,
            "capabilities": {"reasoning": True, "code": True, "judge": True},
        },
        {
            "name": "Claude Sonnet 4.5",
            "provider": "anthropic",
            "model_id": "anthropic/claude-sonnet-4.5",
            "description": "High-end Anthropic model, excellent for complex reasoning. Premium judge option.",
            "context_length": 200000,
            "cost_per_input_token": 3.0,
            "cost_per_output_token": 15.0,
            "is_free": False,
            "is_judge_capable": True,
            "capabilities": {"reasoning": True, "code": True, "analysis": True, "judge": True},
        },
        {
            "name": "Mistral Small 3.1 (Free)",
            "provider": "mistralai",
            "model_id": "mistralai/mistral-small-3.1-24b-instruct:free",
            "description": "Free Mistral model for code and reasoning",
            "context_length": 96000,
            "cost_per_input_token": 0.0,
            "cost_per_output_token": 0.0,
            "is_free": True,
            "is_judge_capable": True,
            "capabilities": {"reasoning": True, "code": True},
        },
        {
            "name": "Google Gemma 3 4B (Free)",
            "provider": "google",
            "model_id": "google/gemma-3-4b-it:free",
            "description": "Free lightweight Google model",
            "context_length": 8192,
            "cost_per_input_token": 0.0,
            "cost_per_output_token": 0.0,
            "is_free": True,
            "is_judge_capable": False,
            "capabilities": {"reasoning": True},
        },
        {
            "name": "Qwen 3 4B (Free)",
            "provider": "qwen",
            "model_id": "qwen/qwen3-4b:free",
            "description": "Free Qwen model for general tasks",
            "context_length": 32000,
            "cost_per_input_token": 0.0,
            "cost_per_output_token": 0.0,
            "is_free": True,
            "is_judge_capable": False,
            "capabilities": {"reasoning": True, "code": True},
        },
        {
            "name": "Meta Llama 3.2 3B (Free)",
            "provider": "meta-llama",
            "model_id": "meta-llama/llama-3.2-3b-instruct:free",
            "description": "Free lightweight Llama model from Meta",
            "context_length": 8192,
            "cost_per_input_token": 0.0,
            "cost_per_output_token": 0.0,
            "is_free": True,
            "is_judge_capable": False,
            "capabilities": {"reasoning": True},
        },
    ]
    
    try:
        async with async_session_maker() as session:
            created = 0
            for model_data in default_models:
                # Check if exists
                result = await session.execute(
                    select(Model).where(Model.model_id == model_data["model_id"])
                )
                if not result.scalar_one_or_none():
                    model = Model(**model_data)
                    session.add(model)
                    created += 1
            
            await session.commit()
        
        return {"message": f"Seeded {created} models", "total": len(default_models)}
    except Exception as e:
        return {"message": f"Database not available: {str(e)}", "total": 0}
