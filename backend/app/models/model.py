"""Model definitions for LLM models."""
from sqlalchemy import Column, String, Float, Boolean, DateTime, JSON, Integer
from sqlalchemy.dialects.postgresql import UUID
from datetime import datetime, timezone
import uuid

from app.database import Base


class Model(Base):
    """Model registry for available LLM models."""
    __tablename__ = "models"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), unique=True, nullable=False, index=True)
    provider = Column(String(100), nullable=False)  # openrouter, anthropic, openai
    model_id = Column(String(255), nullable=False)  # e.g., anthropic/claude-sonnet-4.5
    description = Column(String(1000))
    context_length = Column(Integer, default=4096)
    cost_per_input_token = Column(Float, default=0.0)  # USD per 1K tokens
    cost_per_output_token = Column(Float, default=0.0)  # USD per 1K tokens
    is_free = Column(Boolean, default=False)
    is_judge_capable = Column(Boolean, default=False)
    capabilities = Column(JSON, default=dict)  # {"reasoning": true, "code": true}
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
