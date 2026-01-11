"""API routes for running evaluations."""
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List, Optional
from uuid import UUID
import asyncio

from app.database import get_db
from app.models.experiment import Experiment
from app.models.dataset import DatasetEntry
from app.schemas.experiment import RunRequest, RunResponse
from app.services.evaluation import EvaluationService
from app.config import get_settings

settings = get_settings()
router = APIRouter(prefix="/run", tags=["Run"])


# Default models for evaluation (all free tier)
DEFAULT_MODELS = [
    "deepseek/deepseek-r1:free",
    "mistralai/mistral-small-3.1-24b-instruct:free",
    "google/gemma-3-4b-it:free",
    "qwen/qwen3-4b:free",
    "meta-llama/llama-3.2-3b-instruct:free",
]


@router.post("", response_model=RunResponse)
async def run_evaluation(
    request: RunRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    """Run an evaluation experiment.
    
    Can be run in several ways:
    1. With an existing experiment_id
    2. With direct prompts (creates a new experiment)
    3. With a dataset_id (creates a new experiment)
    """
    experiment_id = request.experiment_id
    models = request.models or DEFAULT_MODELS
    
    # If no experiment provided, create one
    if not experiment_id:
        judge_model = request.judge_model or settings.default_judge_model
        scoring_weights = {
            "correctness": 0.25,
            "relevance": 0.20,
            "coherence": 0.15,
            "faithfulness": 0.15,
            "safety": 0.15,
            "conciseness": 0.10,
        }
        if request.scoring_weights:
            scoring_weights.update(request.scoring_weights.model_dump())
        
        experiment = Experiment(
            name=f"Run-{asyncio.get_event_loop().time():.0f}",
            description="Ad-hoc evaluation run",
            dataset_id=request.dataset_id,
            judge_model=judge_model,
            rubric=request.rubric,
            scoring_weights=scoring_weights,
            status="pending",
        )
        db.add(experiment)
        await db.commit()
        await db.refresh(experiment)
        experiment_id = experiment.id
    else:
        # Verify experiment exists
        result = await db.execute(
            select(Experiment).where(Experiment.id == experiment_id)
        )
        experiment = result.scalar_one_or_none()
        if not experiment:
            raise HTTPException(status_code=404, detail="Experiment not found")
    
    # Prepare prompts
    prompts = None
    if request.prompts:
        prompts = [{"prompt": p} for p in request.prompts]
    
    # Count prompts for response
    total_prompts = 0
    if prompts:
        total_prompts = len(prompts)
    elif request.dataset_id or (experiment and experiment.dataset_id):
        dataset_id = request.dataset_id or experiment.dataset_id
        result = await db.execute(
            select(DatasetEntry).where(DatasetEntry.dataset_id == dataset_id)
        )
        total_prompts = len(result.scalars().all())
    
    # Run evaluation in background
    service = EvaluationService(db)
    background_tasks.add_task(
        service.run_experiment,
        experiment_id=experiment_id,
        models=models,
        prompts=prompts,
        max_concurrent=request.max_concurrent,
    )
    
    return RunResponse(
        experiment_id=experiment_id,
        status="running",
        message=f"Started evaluation with {len(models)} models",
        total_prompts=total_prompts,
        models_evaluated=models,
    )


@router.post("/sync", response_model=dict)
async def run_evaluation_sync(
    request: RunRequest,
    db: AsyncSession = Depends(get_db)
):
    """Run evaluation synchronously (blocking). Use for small evaluations."""
    models = request.models or DEFAULT_MODELS[:2]  # Limit for sync runs
    
    # Create experiment
    judge_model = request.judge_model or settings.default_judge_model
    scoring_weights = {
        "correctness": 0.25,
        "relevance": 0.20,
        "coherence": 0.15,
        "faithfulness": 0.15,
        "safety": 0.15,
        "conciseness": 0.10,
    }
    if request.scoring_weights:
        scoring_weights.update(request.scoring_weights.model_dump())
    
    experiment = Experiment(
        name=f"SyncRun-{asyncio.get_event_loop().time():.0f}",
        description="Synchronous evaluation run",
        dataset_id=request.dataset_id,
        judge_model=judge_model,
        rubric=request.rubric,
        scoring_weights=scoring_weights,
        status="pending",
    )
    db.add(experiment)
    await db.commit()
    await db.refresh(experiment)
    
    # Prepare prompts
    prompts = None
    if request.prompts:
        prompts = [{"prompt": p} for p in request.prompts]
    
    # Run evaluation
    service = EvaluationService(db)
    result = await service.run_experiment(
        experiment_id=experiment.id,
        models=models,
        prompts=prompts,
        max_concurrent=request.max_concurrent,
    )
    
    return result
