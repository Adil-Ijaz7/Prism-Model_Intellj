"""API routes for metrics and analytics."""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import Optional
from datetime import datetime, timezone, timedelta

from app.database import get_db
from app.models.experiment import Experiment, ExperimentResult
from app.schemas.metrics import MetricsResponse

router = APIRouter(prefix="/metrics", tags=["Metrics"])


@router.get("", response_model=MetricsResponse)
async def get_metrics(
    period: str = "all",  # all, day, week, month
    db: AsyncSession = Depends(get_db)
):
    """Get aggregated metrics across all experiments.
    
    Period options:
    - all: All time
    - day: Last 24 hours
    - week: Last 7 days
    - month: Last 30 days
    """
    try:
        # Calculate time filter
        time_filter = None
        if period == "day":
            time_filter = datetime.now(timezone.utc) - timedelta(days=1)
        elif period == "week":
            time_filter = datetime.now(timezone.utc) - timedelta(days=7)
        elif period == "month":
            time_filter = datetime.now(timezone.utc) - timedelta(days=30)
        
        # Build query for experiment counts
        exp_query = select(func.count(Experiment.id))
        if time_filter:
            exp_query = exp_query.where(Experiment.created_at >= time_filter)
        exp_result = await db.execute(exp_query)
        total_experiments = exp_result.scalar() or 0
        
        # Build query for result aggregates
        result_query = select(
            func.count(ExperimentResult.id).label("count"),
            func.sum(ExperimentResult.total_tokens).label("tokens"),
            func.sum(ExperimentResult.cost_usd).label("cost"),
            func.avg(ExperimentResult.latency_ms).label("latency"),
        ).where(ExperimentResult.error.is_(None))
        
        if time_filter:
            result_query = result_query.where(ExperimentResult.created_at >= time_filter)
        
        result = await db.execute(result_query)
        row = result.one()
        
        # Get unique models evaluated
        models_query = select(ExperimentResult.model_id).distinct()
        if time_filter:
            models_query = models_query.where(ExperimentResult.created_at >= time_filter)
        models_result = await db.execute(models_query)
        models_evaluated = [r[0] for r in models_result.all()]
        
        # Get top models by score
        top_query = select(
            ExperimentResult.model_id,
            func.avg(ExperimentResult.final_score).label("avg_score"),
            func.count(ExperimentResult.id).label("count"),
        ).where(ExperimentResult.error.is_(None))
        
        if time_filter:
            top_query = top_query.where(ExperimentResult.created_at >= time_filter)
        
        top_query = top_query.group_by(ExperimentResult.model_id).order_by(
            func.avg(ExperimentResult.final_score).desc()
        ).limit(5)
        
        top_result = await db.execute(top_query)
        top_models = [
            {
                "model_id": r.model_id,
                "avg_score": round(float(r.avg_score or 0), 4),
                "evaluations": r.count,
            }
            for r in top_result.all()
        ]
        
        # Get experiment details
        exp_list_query = select(Experiment).order_by(Experiment.created_at.desc()).limit(10)
        if time_filter:
            exp_list_query = exp_list_query.where(Experiment.created_at >= time_filter)
        exp_list_result = await db.execute(exp_list_query)
        experiments_list = []
        for exp in exp_list_result.scalars().all():
            # Get models for this experiment
            models_in_exp_query = select(ExperimentResult.model_id).where(
                ExperimentResult.experiment_id == exp.id
            ).distinct()
            models_in_exp_result = await db.execute(models_in_exp_query)
            exp_models = [r[0] for r in models_in_exp_result.all()]
            
            # Count prompts
            prompts_query = select(func.count(ExperimentResult.id)).where(
                ExperimentResult.experiment_id == exp.id
            )
            prompts_result = await db.execute(prompts_query)
            prompt_count = prompts_result.scalar() or 0
            
            experiments_list.append({
                "experiment_id": str(exp.id),
                "name": exp.name,
                "status": exp.status,
                "total_prompts": prompt_count // len(exp_models) if exp_models else 0,
                "models_evaluated": exp_models,
                "model_metrics": [],
                "best_model": None,
                "worst_model": None,
                "duration_seconds": None,
            })
        
        return MetricsResponse(
            period=period,
            total_experiments=total_experiments,
            total_evaluations=row.count or 0,
            total_tokens_used=int(row.tokens or 0),
            total_cost_usd=round(float(row.cost or 0), 6),
            avg_latency_ms=round(float(row.latency or 0), 2),
            models_evaluated=models_evaluated,
            top_models=top_models,
            experiments=experiments_list,
        )
    except Exception as e:
        return MetricsResponse(
            period=period,
            total_experiments=0,
            total_evaluations=0,
            total_tokens_used=0,
            total_cost_usd=0.0,
            avg_latency_ms=0.0,
            models_evaluated=[],
            top_models=[],
            experiments=[],
        )


@router.get("/cost")
async def get_cost_breakdown(
    period: str = "month",
    db: AsyncSession = Depends(get_db)
):
    """Get cost breakdown by model."""
    time_filter = None
    if period == "day":
        time_filter = datetime.now(timezone.utc) - timedelta(days=1)
    elif period == "week":
        time_filter = datetime.now(timezone.utc) - timedelta(days=7)
    elif period == "month":
        time_filter = datetime.now(timezone.utc) - timedelta(days=30)
    
    query = select(
        ExperimentResult.model_id,
        func.sum(ExperimentResult.cost_usd).label("total_cost"),
        func.sum(ExperimentResult.input_tokens).label("input_tokens"),
        func.sum(ExperimentResult.output_tokens).label("output_tokens"),
        func.count(ExperimentResult.id).label("calls"),
    ).where(ExperimentResult.error.is_(None))
    
    if time_filter:
        query = query.where(ExperimentResult.created_at >= time_filter)
    
    query = query.group_by(ExperimentResult.model_id).order_by(
        func.sum(ExperimentResult.cost_usd).desc()
    )
    
    result = await db.execute(query)
    
    return {
        "period": period,
        "models": [
            {
                "model_id": r.model_id,
                "total_cost_usd": round(float(r.total_cost or 0), 6),
                "input_tokens": int(r.input_tokens or 0),
                "output_tokens": int(r.output_tokens or 0),
                "api_calls": r.calls,
            }
            for r in result.all()
        ],
    }


@router.get("/latency")
async def get_latency_breakdown(
    period: str = "month",
    db: AsyncSession = Depends(get_db)
):
    """Get latency breakdown by model."""
    time_filter = None
    if period == "day":
        time_filter = datetime.now(timezone.utc) - timedelta(days=1)
    elif period == "week":
        time_filter = datetime.now(timezone.utc) - timedelta(days=7)
    elif period == "month":
        time_filter = datetime.now(timezone.utc) - timedelta(days=30)
    
    query = select(
        ExperimentResult.model_id,
        func.avg(ExperimentResult.latency_ms).label("avg_latency"),
        func.min(ExperimentResult.latency_ms).label("min_latency"),
        func.max(ExperimentResult.latency_ms).label("max_latency"),
        func.count(ExperimentResult.id).label("calls"),
    ).where(ExperimentResult.error.is_(None))
    
    if time_filter:
        query = query.where(ExperimentResult.created_at >= time_filter)
    
    query = query.group_by(ExperimentResult.model_id).order_by(
        func.avg(ExperimentResult.latency_ms)
    )
    
    result = await db.execute(query)
    
    return {
        "period": period,
        "models": [
            {
                "model_id": r.model_id,
                "avg_latency_ms": round(float(r.avg_latency or 0), 2),
                "min_latency_ms": round(float(r.min_latency or 0), 2),
                "max_latency_ms": round(float(r.max_latency or 0), 2),
                "api_calls": r.calls,
            }
            for r in result.all()
        ],
    }
