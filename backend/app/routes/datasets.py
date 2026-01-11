"""API routes for dataset management."""
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List, Optional
from uuid import UUID

from app.database import get_db
from app.models.dataset import Dataset, DatasetEntry
from app.schemas.dataset import (
    DatasetCreate, DatasetResponse, DatasetEntryCreate, 
    DatasetEntryResponse, DatasetUploadResponse
)
from app.services.dataset import DatasetService

router = APIRouter(prefix="/datasets", tags=["Datasets"])


@router.get("", response_model=List[DatasetResponse])
async def list_datasets(
    db: AsyncSession = Depends(get_db)
):
    """List all datasets."""
    try:
        result = await db.execute(
            select(Dataset).order_by(Dataset.created_at.desc())
        )
        datasets = result.scalars().all()
        return datasets
    except Exception as e:
        return []


@router.post("", response_model=DatasetResponse)
async def create_dataset(
    dataset_data: DatasetCreate,
    db: AsyncSession = Depends(get_db)
):
    """Create a new dataset with optional entries."""
    # Check for duplicate name
    result = await db.execute(
        select(Dataset).where(Dataset.name == dataset_data.name)
    )
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Dataset name already exists")
    
    # Create dataset
    dataset = Dataset(
        name=dataset_data.name,
        description=dataset_data.description,
        source=dataset_data.source,
        format=dataset_data.format,
        extra_data=dataset_data.extra_data,
        entry_count=len(dataset_data.entries),
    )
    db.add(dataset)
    await db.flush()
    
    # Add entries if provided
    for entry_data in dataset_data.entries:
        entry = DatasetEntry(
            dataset_id=dataset.id,
            prompt=entry_data.prompt,
            expected_output=entry_data.expected_output,
            context=entry_data.context,
            extra_data=entry_data.extra_data,
        )
        db.add(entry)
    
    await db.commit()
    await db.refresh(dataset)
    return dataset


@router.get("/{dataset_id}", response_model=DatasetResponse)
async def get_dataset(
    dataset_id: UUID,
    include_entries: bool = False,
    db: AsyncSession = Depends(get_db)
):
    """Get a dataset by ID."""
    result = await db.execute(
        select(Dataset).where(Dataset.id == dataset_id)
    )
    dataset = result.scalar_one_or_none()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    response = DatasetResponse.model_validate(dataset)
    
    if include_entries:
        entries_result = await db.execute(
            select(DatasetEntry).where(DatasetEntry.dataset_id == dataset_id)
        )
        entries = entries_result.scalars().all()
        response.entries = [DatasetEntryResponse.model_validate(e) for e in entries]
    
    return response


@router.post("/{dataset_id}/upload/csv", response_model=DatasetUploadResponse)
async def upload_csv(
    dataset_id: UUID,
    file: UploadFile = File(...),
    prompt_column: str = Form(default="prompt"),
    expected_column: Optional[str] = Form(default="expected_output"),
    context_column: Optional[str] = Form(default="context"),
    db: AsyncSession = Depends(get_db)
):
    """Upload a CSV file to a dataset."""
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="File must be a CSV")
    
    service = DatasetService(db)
    content = await file.read()
    
    result = await service.ingest_csv(
        dataset_id=dataset_id,
        file_content=content,
        prompt_column=prompt_column,
        expected_column=expected_column,
        context_column=context_column,
    )
    
    return DatasetUploadResponse(
        id=dataset_id,
        name="",  # Will be populated from DB
        entries_created=result["entries_created"],
        message=f"Successfully created {result['entries_created']} entries",
    )


@router.post("/{dataset_id}/upload/jsonl", response_model=DatasetUploadResponse)
async def upload_jsonl(
    dataset_id: UUID,
    file: UploadFile = File(...),
    prompt_key: str = Form(default="prompt"),
    expected_key: Optional[str] = Form(default="expected_output"),
    context_key: Optional[str] = Form(default="context"),
    db: AsyncSession = Depends(get_db)
):
    """Upload a JSONL file to a dataset."""
    if not file.filename.endswith(".jsonl"):
        raise HTTPException(status_code=400, detail="File must be a JSONL")
    
    service = DatasetService(db)
    content = await file.read()
    
    result = await service.ingest_jsonl(
        dataset_id=dataset_id,
        file_content=content,
        prompt_key=prompt_key,
        expected_key=expected_key,
        context_key=context_key,
    )
    
    return DatasetUploadResponse(
        id=dataset_id,
        name="",
        entries_created=result["entries_created"],
        message=f"Successfully created {result['entries_created']} entries",
    )


@router.get("/{dataset_id}/entries", response_model=List[DatasetEntryResponse])
async def list_entries(
    dataset_id: UUID,
    limit: int = 100,
    offset: int = 0,
    db: AsyncSession = Depends(get_db)
):
    """List entries in a dataset."""
    service = DatasetService(db)
    entries = await service.get_entries(dataset_id, limit=limit, offset=offset)
    return entries


@router.post("/{dataset_id}/entries", response_model=dict)
async def add_entries(
    dataset_id: UUID,
    entries: List[DatasetEntryCreate],
    db: AsyncSession = Depends(get_db)
):
    """Add entries to a dataset."""
    service = DatasetService(db)
    result = await service.add_entries(
        dataset_id=dataset_id,
        entries=[e.model_dump() for e in entries],
    )
    return result


@router.delete("/{dataset_id}")
async def delete_dataset(
    dataset_id: UUID,
    db: AsyncSession = Depends(get_db)
):
    """Delete a dataset and all its entries."""
    result = await db.execute(
        select(Dataset).where(Dataset.id == dataset_id)
    )
    dataset = result.scalar_one_or_none()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    await db.delete(dataset)
    await db.commit()
    return {"message": "Dataset deleted successfully"}
