"""Schemas for Evaluation Suite operations."""
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List
from datetime import datetime
from uuid import UUID


class EvaluationSuiteCreate(BaseModel):
    """Schema for creating an evaluation suite."""
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    models: List[str] = Field(default_factory=list)
    judge_model: Optional[str] = None
    dataset_id: Optional[UUID] = None
    rubric: Optional[str] = None
    scoring_weights: Dict[str, float] = Field(default={
        "correctness": 0.25,
        "relevance": 0.20,
        "coherence": 0.15,
        "faithfulness": 0.15,
        "safety": 0.15,
        "conciseness": 0.10
    })
    judge_system_prompt: Optional[str] = None
    config_yaml: Optional[str] = None
    extra_data: Dict[str, Any] = Field(default_factory=dict)


class EvaluationSuiteResponse(BaseModel):
    """Schema for evaluation suite response."""
    id: UUID
    name: str
    description: Optional[str]
    models: List[str]
    judge_model: Optional[str]
    dataset_id: Optional[UUID]
    rubric: Optional[str]
    scoring_weights: Dict[str, float]
    judge_system_prompt: Optional[str]
    config_yaml: Optional[str]
    extra_data: Dict[str, Any]
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True


class LeaderboardEntry(BaseModel):
    """Entry in the model leaderboard."""
    rank: int
    model_id: str
    model_name: str
    avg_score: float
    avg_latency_ms: float
    avg_cost_usd: float
    total_evaluations: int
    score_breakdown: Dict[str, float]
    
    # Individual metric averages
    avg_correctness: float
    avg_relevance: float
    avg_coherence: float
    avg_faithfulness: float
    avg_safety: float
    avg_conciseness: float


class LeaderboardResponse(BaseModel):
    """Leaderboard response."""
    entries: List[LeaderboardEntry]
    total_models: int
    total_evaluations: int
    updated_at: datetime
