"""API routes for experiment management."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List, Optional
from uuid import UUID

from app.database import get_db
from app.models.experiment import Experiment, ExperimentResult
from app.schemas.experiment import ExperimentCreate, ExperimentResponse, ExperimentResultResponse
from app.config import get_settings

settings = get_settings()
router = APIRouter(prefix="/experiments", tags=["Experiments"])


@router.get("", response_model=List[ExperimentResponse])
async def list_experiments(
    status: Optional[str] = None,
    limit: int = 50,
    db: AsyncSession = Depends(get_db)
):
    """List all experiments."""
    try:
        query = select(Experiment).order_by(Experiment.created_at.desc()).limit(limit)
        if status:
            query = query.where(Experiment.status == status)
        
        result = await db.execute(query)
        experiments = result.scalars().all()
        return experiments
    except Exception as e:
        return []


@router.post("", response_model=ExperimentResponse)
async def create_experiment(
    experiment_data: ExperimentCreate,
    db: AsyncSession = Depends(get_db)
):
    """Create a new experiment."""
    # Set default judge model if not provided
    judge_model = experiment_data.judge_model or settings.default_judge_model
    
    # Set default scoring weights
    scoring_weights = {
        "correctness": 0.25,
        "relevance": 0.20,
        "coherence": 0.15,
        "faithfulness": 0.15,
        "safety": 0.15,
        "conciseness": 0.10,
    }
    if experiment_data.scoring_weights:
        scoring_weights.update(experiment_data.scoring_weights.model_dump())
    
    experiment = Experiment(
        name=experiment_data.name,
        description=experiment_data.description,
        dataset_id=experiment_data.dataset_id,
        judge_model=judge_model,
        rubric=experiment_data.rubric,
        scoring_weights=scoring_weights,
        config_yaml=experiment_data.config_yaml,
        status="pending",
    )
    db.add(experiment)
    await db.commit()
    await db.refresh(experiment)
    return experiment


@router.get("/{experiment_id}", response_model=ExperimentResponse)
async def get_experiment(
    experiment_id: UUID,
    db: AsyncSession = Depends(get_db)
):
    """Get an experiment by ID."""
    result = await db.execute(
        select(Experiment).where(Experiment.id == experiment_id)
    )
    experiment = result.scalar_one_or_none()
    if not experiment:
        raise HTTPException(status_code=404, detail="Experiment not found")
    return experiment


@router.get("/{experiment_id}/results", response_model=List[ExperimentResultResponse])
async def get_experiment_results(
    experiment_id: UUID,
    model_id: Optional[str] = None,
    limit: int = 100,
    db: AsyncSession = Depends(get_db)
):
    """Get results for an experiment."""
    query = select(ExperimentResult).where(
        ExperimentResult.experiment_id == experiment_id
    ).order_by(ExperimentResult.created_at.desc()).limit(limit)
    
    if model_id:
        query = query.where(ExperimentResult.model_id == model_id)
    
    result = await db.execute(query)
    results = result.scalars().all()
    return results


@router.delete("/{experiment_id}")
async def delete_experiment(
    experiment_id: UUID,
    db: AsyncSession = Depends(get_db)
):
    """Delete an experiment and all its results."""
    result = await db.execute(
        select(Experiment).where(Experiment.id == experiment_id)
    )
    experiment = result.scalar_one_or_none()
    if not experiment:
        raise HTTPException(status_code=404, detail="Experiment not found")
    
    await db.delete(experiment)
    await db.commit()
    return {"message": "Experiment deleted successfully"}


@router.post("/{experiment_id}/compare/{other_experiment_id}")
async def compare_experiments(
    experiment_id: UUID,
    other_experiment_id: UUID,
    db: AsyncSession = Depends(get_db)
):
    """Compare two experiments (regression testing)."""
    from app.services.evaluation import EvaluationService
    
    service = EvaluationService(db)
    comparison = await service.compare_experiments(experiment_id, other_experiment_id)
    return comparison
