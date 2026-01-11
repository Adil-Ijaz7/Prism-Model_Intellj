"""Dataset models for evaluation data."""
from sqlalchemy import Column, String, Text, DateTime, JSON, Integer, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from pgvector.sqlalchemy import Vector
from datetime import datetime, timezone
import uuid

from app.database import Base


class Dataset(Base):
    """Dataset containing evaluation prompts and expected outputs."""
    __tablename__ = "datasets"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), unique=True, nullable=False, index=True)
    description = Column(Text)
    source = Column(String(500))  # file path or URL
    format = Column(String(50))  # csv, jsonl
    entry_count = Column(Integer, default=0)
    extra_data = Column(JSON, default=dict)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
    
    # Relationship to entries
    entries = relationship("DatasetEntry", back_populates="dataset", cascade="all, delete-orphan")


class DatasetEntry(Base):
    """Individual entry in a dataset."""
    __tablename__ = "dataset_entries"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    dataset_id = Column(UUID(as_uuid=True), ForeignKey("datasets.id", ondelete="CASCADE"), nullable=False)
    prompt = Column(Text, nullable=False)
    expected_output = Column(Text)  # Ground truth for comparison
    context = Column(Text)  # Optional context for RAG-style evaluations
    extra_data = Column(JSON, default=dict)  # tags, difficulty, category
    embedding = Column(Vector(1536))  # For semantic similarity search
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    
    # Relationship to dataset
    dataset = relationship("Dataset", back_populates="entries")
