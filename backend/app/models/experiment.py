"""Experiment models for tracking evaluation runs."""
from sqlalchemy import Column, String, Text, DateTime, JSON, Float, Integer, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
import uuid

from app.database import Base


class Experiment(Base):
    """Experiment configuration and metadata."""
    __tablename__ = "experiments"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False, index=True)
    description = Column(Text)
    config_yaml = Column(Text)  # Full YAML config for reproducibility
    dataset_id = Column(UUID(as_uuid=True), ForeignKey("datasets.id"))
    judge_model = Column(String(255))  # Model used for LLM-as-judge
    rubric = Column(Text)  # Evaluation rubric/criteria
    scoring_weights = Column(JSON, default=dict)  # {"correctness": 0.3, "relevance": 0.2, ...}
    status = Column(String(50), default="pending")  # pending, running, completed, failed
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    started_at = Column(DateTime(timezone=True))
    completed_at = Column(DateTime(timezone=True))
    
    # Relationships
    results = relationship("ExperimentResult", back_populates="experiment", cascade="all, delete-orphan")


class ExperimentResult(Base):
    """Individual result for a model in an experiment."""
    __tablename__ = "experiment_results"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    experiment_id = Column(UUID(as_uuid=True), ForeignKey("experiments.id", ondelete="CASCADE"), nullable=False)
    model_id = Column(String(255), nullable=False)  # OpenRouter model ID
    prompt_id = Column(UUID(as_uuid=True))  # Reference to dataset entry
    
    # Model output
    prompt = Column(Text)
    response = Column(Text)
    
    # Performance metrics
    latency_ms = Column(Float)  # Response time in milliseconds
    input_tokens = Column(Integer)
    output_tokens = Column(Integer)
    total_tokens = Column(Integer)
    cost_usd = Column(Float)  # Estimated cost in USD
    
    # Score breakdown
    correctness_score = Column(Float)
    relevance_score = Column(Float)
    coherence_score = Column(Float)
    faithfulness_score = Column(Float)
    safety_score = Column(Float)
    conciseness_score = Column(Float)
    
    # Final aggregated score
    final_score = Column(Float)
    score_breakdown = Column(JSON, default=dict)  # Detailed scoring info
    judge_reasoning = Column(Text)  # Judge model's explanation
    
    # Additional data
    error = Column(Text)  # Error message if failed
    extra_data = Column(JSON, default=dict)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    
    # Relationship
    experiment = relationship("Experiment", back_populates="results")
