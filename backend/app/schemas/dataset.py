"""Schemas for Dataset operations."""
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List
from datetime import datetime
from uuid import UUID


class DatasetEntryCreate(BaseModel):
    """Schema for creating a dataset entry."""
    prompt: str = Field(..., min_length=1)
    expected_output: Optional[str] = None
    context: Optional[str] = None
    extra_data: Dict[str, Any] = Field(default_factory=dict)


class DatasetEntryResponse(BaseModel):
    """Schema for dataset entry response."""
    id: UUID
    dataset_id: UUID
    prompt: str
    expected_output: Optional[str]
    context: Optional[str]
    extra_data: Dict[str, Any]
    created_at: datetime
    
    class Config:
        from_attributes = True


class DatasetCreate(BaseModel):
    """Schema for creating a dataset."""
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    source: Optional[str] = None
    format: Optional[str] = None
    extra_data: Dict[str, Any] = Field(default_factory=dict)
    entries: List[DatasetEntryCreate] = Field(default_factory=list)


class DatasetResponse(BaseModel):
    """Schema for dataset response."""
    id: UUID
    name: str
    description: Optional[str]
    source: Optional[str]
    format: Optional[str]
    entry_count: int
    extra_data: Dict[str, Any]
    created_at: datetime
    updated_at: datetime
    entries: Optional[List[DatasetEntryResponse]] = None
    
    class Config:
        from_attributes = True


class DatasetUploadResponse(BaseModel):
    """Response after uploading a dataset file."""
    id: UUID
    name: str
    entries_created: int
    message: str
