"""Schemas for Metrics operations."""
from pydantic import BaseModel
from typing import Optional, Dict, Any, List
from datetime import datetime
from uuid import UUID


class ScoreBreakdown(BaseModel):
    """Detailed score breakdown."""
    correctness: float
    relevance: float
    coherence: float
    faithfulness: float
    safety: float
    conciseness: float
    
    @property
    def as_dict(self) -> Dict[str, float]:
        return {
            "correctness": self.correctness,
            "relevance": self.relevance,
            "coherence": self.coherence,
            "faithfulness": self.faithfulness,
            "safety": self.safety,
            "conciseness": self.conciseness,
        }


class ModelMetrics(BaseModel):
    """Metrics for a specific model."""
    model_id: str
    total_runs: int
    avg_score: float
    avg_latency_ms: float
    avg_cost_usd: float
    total_tokens: int
    score_breakdown: Dict[str, float]
    percentile_scores: Dict[str, float]  # p50, p90, p99


class ExperimentMetrics(BaseModel):
    """Metrics for an experiment."""
    experiment_id: UUID
    name: str
    status: str
    total_prompts: int
    models_evaluated: List[str]
    model_metrics: List[ModelMetrics]
    best_model: Optional[str]
    worst_model: Optional[str]
    duration_seconds: Optional[float]


class MetricsResponse(BaseModel):
    """Response for metrics endpoint."""
    period: str  # all, day, week, month
    total_experiments: int
    total_evaluations: int
    total_tokens_used: int
    total_cost_usd: float
    avg_latency_ms: float
    models_evaluated: List[str]
    top_models: List[Dict[str, Any]]
    experiments: List[ExperimentMetrics]


class ComparisonResult(BaseModel):
    """Result of comparing two experiments."""
    experiment_a_id: UUID
    experiment_b_id: UUID
    experiment_a_name: str
    experiment_b_name: str
    models_compared: List[str]
    score_differences: Dict[str, Dict[str, float]]  # model -> metric -> diff
    latency_differences: Dict[str, float]  # model -> diff
    cost_differences: Dict[str, float]  # model -> diff
    regressions: List[Dict[str, Any]]  # Models that got worse
    improvements: List[Dict[str, Any]]  # Models that improved
    summary: str
