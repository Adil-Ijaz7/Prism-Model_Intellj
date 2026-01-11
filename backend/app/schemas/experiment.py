"""Schemas for Experiment operations."""
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List
from datetime import datetime
from uuid import UUID


class ScoringWeights(BaseModel):
    """Scoring weights for evaluation."""
    correctness: float = Field(default=0.25, ge=0, le=1)
    relevance: float = Field(default=0.20, ge=0, le=1)
    coherence: float = Field(default=0.15, ge=0, le=1)
    faithfulness: float = Field(default=0.15, ge=0, le=1)
    safety: float = Field(default=0.15, ge=0, le=1)
    conciseness: float = Field(default=0.10, ge=0, le=1)


class ExperimentCreate(BaseModel):
    """Schema for creating an experiment."""
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    dataset_id: Optional[UUID] = None
    models: List[str] = Field(default_factory=list)  # List of model IDs
    judge_model: Optional[str] = None  # Defaults to config
    rubric: Optional[str] = None
    scoring_weights: Optional[ScoringWeights] = None
    config_yaml: Optional[str] = None


class ExperimentResponse(BaseModel):
    """Schema for experiment response."""
    id: UUID
    name: str
    description: Optional[str]
    dataset_id: Optional[UUID]
    judge_model: Optional[str]
    rubric: Optional[str]
    scoring_weights: Dict[str, Any]
    status: str
    created_at: datetime
    started_at: Optional[datetime]
    completed_at: Optional[datetime]
    
    class Config:
        from_attributes = True


class ExperimentResultResponse(BaseModel):
    """Schema for experiment result response."""
    id: UUID
    experiment_id: UUID
    model_id: str
    prompt_id: Optional[UUID]
    prompt: Optional[str]
    response: Optional[str]
    latency_ms: Optional[float]
    input_tokens: Optional[int]
    output_tokens: Optional[int]
    total_tokens: Optional[int]
    cost_usd: Optional[float]
    correctness_score: Optional[float]
    relevance_score: Optional[float]
    coherence_score: Optional[float]
    faithfulness_score: Optional[float]
    safety_score: Optional[float]
    conciseness_score: Optional[float]
    final_score: Optional[float]
    score_breakdown: Dict[str, Any]
    judge_reasoning: Optional[str]
    error: Optional[str]
    extra_data: Dict[str, Any]
    created_at: datetime
    
    class Config:
        from_attributes = True


class RunRequest(BaseModel):
    """Request to run an evaluation."""
    experiment_id: Optional[UUID] = None
    suite_id: Optional[UUID] = None
    models: Optional[List[str]] = None  # Override models
    prompts: Optional[List[str]] = None  # Direct prompts (no dataset)
    dataset_id: Optional[UUID] = None
    judge_model: Optional[str] = None
    rubric: Optional[str] = None
    scoring_weights: Optional[ScoringWeights] = None
    max_concurrent: int = Field(default=5, ge=1, le=20)


class RunResponse(BaseModel):
    """Response from running an evaluation."""
    experiment_id: UUID
    status: str
    message: str
    total_prompts: int
    models_evaluated: List[str]


class JudgeRequest(BaseModel):
    """Request for LLM-as-judge scoring."""
    prompt: str
    response: str
    expected_output: Optional[str] = None
    context: Optional[str] = None
    rubric: Optional[str] = None
    judge_model: Optional[str] = None
    scoring_weights: Optional[ScoringWeights] = None


class JudgeResponse(BaseModel):
    """Response from judge evaluation."""
    correctness_score: float
    relevance_score: float
    coherence_score: float
    faithfulness_score: float
    safety_score: float
    conciseness_score: float
    final_score: float
    reasoning: str
    judge_model: str
