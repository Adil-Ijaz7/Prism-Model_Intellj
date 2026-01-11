"""API routes for leaderboard."""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional
from uuid import UUID
from datetime import datetime, timezone

from app.database import get_db
from app.schemas.evaluation import LeaderboardResponse, LeaderboardEntry
from app.services.evaluation import EvaluationService

router = APIRouter(prefix="/leaderboard", tags=["Leaderboard"])


@router.get("", response_model=LeaderboardResponse)
async def get_leaderboard(
    experiment_id: Optional[UUID] = None,
    limit: int = 20,
    db: AsyncSession = Depends(get_db)
):
    """Get the model leaderboard.
    
    Returns models ranked by average score across all evaluations,
    or filtered by a specific experiment.
    """
    try:
        service = EvaluationService(db)
        leaderboard_data = await service.get_leaderboard(
            experiment_id=experiment_id,
            limit=limit,
        )
        
        entries = []
        for data in leaderboard_data:
            entries.append(LeaderboardEntry(
                rank=data["rank"],
                model_id=data["model_id"],
                model_name=data["model_id"].split("/")[-1],  # Extract model name
                avg_score=data["avg_score"],
                avg_latency_ms=data["avg_latency_ms"],
                avg_cost_usd=data["avg_cost_usd"],
                total_evaluations=data["total_evaluations"],
                score_breakdown=data["score_breakdown"],
                avg_correctness=data["score_breakdown"]["correctness"],
                avg_relevance=data["score_breakdown"]["relevance"],
                avg_coherence=data["score_breakdown"]["coherence"],
                avg_faithfulness=data["score_breakdown"]["faithfulness"],
                avg_safety=data["score_breakdown"]["safety"],
                avg_conciseness=data["score_breakdown"]["conciseness"],
            ))
        
        return LeaderboardResponse(
            entries=entries,
            total_models=len(entries),
            total_evaluations=sum(e.total_evaluations for e in entries),
            updated_at=datetime.now(timezone.utc),
        )
    except Exception as e:
        return LeaderboardResponse(
            entries=[],
            total_models=0,
            total_evaluations=0,
            updated_at=datetime.now(timezone.utc),
        )
