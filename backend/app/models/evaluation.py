"""Evaluation suite and run models."""
from sqlalchemy import Column, String, Text, DateTime, JSON, ForeignKey
from sqlalchemy.dialects.postgresql import UUID, ARRAY
from datetime import datetime, timezone
import uuid

from app.database import Base


class EvaluationSuite(Base):
    """Reusable evaluation suite configuration."""
    __tablename__ = "evaluation_suites"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), unique=True, nullable=False, index=True)
    description = Column(Text)
    
    # Configuration
    models = Column(ARRAY(String))  # List of model IDs to evaluate
    judge_model = Column(String(255))
    dataset_id = Column(UUID(as_uuid=True), ForeignKey("datasets.id"))
    
    # Rubric and scoring
    rubric = Column(Text)
    scoring_weights = Column(JSON, default={
        "correctness": 0.25,
        "relevance": 0.20,
        "coherence": 0.15,
        "faithfulness": 0.15,
        "safety": 0.15,
        "conciseness": 0.10
    })
    
    # System prompt for judge
    judge_system_prompt = Column(Text)
    
    # Additional data
    config_yaml = Column(Text)  # Full YAML for reproducibility
    extra_data = Column(JSON, default=dict)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))


class EvaluationRun(Base):
    """Record of a specific evaluation run."""
    __tablename__ = "evaluation_runs"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    suite_id = Column(UUID(as_uuid=True), ForeignKey("evaluation_suites.id"))
    experiment_id = Column(UUID(as_uuid=True), ForeignKey("experiments.id"))
    
    # Run metadata
    name = Column(String(255))
    description = Column(Text)
    status = Column(String(50), default="pending")  # pending, running, completed, failed
    
    # Timing
    started_at = Column(DateTime(timezone=True))
    completed_at = Column(DateTime(timezone=True))
    
    # Summary stats
    total_prompts = Column(String(50))
    completed_prompts = Column(String(50))
    summary = Column(JSON, default=dict)  # Aggregated results
    
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
