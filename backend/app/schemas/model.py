"""Schemas for Model operations."""
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any
from datetime import datetime
from uuid import UUID


class ModelCreate(BaseModel):
    """Schema for creating a new model."""
    name: str = Field(..., min_length=1, max_length=255)
    provider: str = Field(..., min_length=1, max_length=100)
    model_id: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    context_length: int = Field(default=4096, ge=1)
    cost_per_input_token: float = Field(default=0.0, ge=0)
    cost_per_output_token: float = Field(default=0.0, ge=0)
    is_free: bool = False
    is_judge_capable: bool = False
    capabilities: Dict[str, Any] = Field(default_factory=dict)


class ModelUpdate(BaseModel):
    """Schema for updating a model."""
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    context_length: Optional[int] = Field(None, ge=1)
    cost_per_input_token: Optional[float] = Field(None, ge=0)
    cost_per_output_token: Optional[float] = Field(None, ge=0)
    is_free: Optional[bool] = None
    is_judge_capable: Optional[bool] = None
    capabilities: Optional[Dict[str, Any]] = None
    is_active: Optional[bool] = None


class ModelResponse(BaseModel):
    """Schema for model response."""
    id: UUID
    name: str
    provider: str
    model_id: str
    description: Optional[str]
    context_length: int
    cost_per_input_token: float
    cost_per_output_token: float
    is_free: bool
    is_judge_capable: bool
    capabilities: Dict[str, Any]
    is_active: bool
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True
