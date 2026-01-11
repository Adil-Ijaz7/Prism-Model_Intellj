"""API routes for model management."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List
from uuid import UUID

from app.database import get_db
from app.models.model import Model
from app.schemas.model import ModelCreate, ModelResponse, ModelUpdate

router = APIRouter(prefix="/models", tags=["Models"])


@router.get("", response_model=List[ModelResponse])
async def list_models(
    active_only: bool = True,
    db: AsyncSession = Depends(get_db)
):
    """List all registered models."""
    try:
        query = select(Model)
        if active_only:
            query = query.where(Model.is_active == True)
        query = query.order_by(Model.name)
        
        result = await db.execute(query)
        models = result.scalars().all()
        return models
    except Exception as e:
        # Return empty list if database is not available
        return []


@router.post("", response_model=ModelResponse)
async def create_model(
    model_data: ModelCreate,
    db: AsyncSession = Depends(get_db)
):
    """Register a new model."""
    # Check for duplicate name
    result = await db.execute(
        select(Model).where(Model.name == model_data.name)
    )
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Model name already exists")
    
    model = Model(**model_data.model_dump())
    db.add(model)
    await db.commit()
    await db.refresh(model)
    return model


@router.get("/{model_id}", response_model=ModelResponse)
async def get_model(
    model_id: UUID,
    db: AsyncSession = Depends(get_db)
):
    """Get a model by ID."""
    result = await db.execute(
        select(Model).where(Model.id == model_id)
    )
    model = result.scalar_one_or_none()
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")
    return model


@router.patch("/{model_id}", response_model=ModelResponse)
async def update_model(
    model_id: UUID,
    model_data: ModelUpdate,
    db: AsyncSession = Depends(get_db)
):
    """Update a model."""
    result = await db.execute(
        select(Model).where(Model.id == model_id)
    )
    model = result.scalar_one_or_none()
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")
    
    update_data = model_data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(model, key, value)
    
    await db.commit()
    await db.refresh(model)
    return model


@router.delete("/{model_id}")
async def delete_model(
    model_id: UUID,
    db: AsyncSession = Depends(get_db)
):
    """Delete a model (soft delete by deactivating)."""
    result = await db.execute(
        select(Model).where(Model.id == model_id)
    )
    model = result.scalar_one_or_none()
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")
    
    model.is_active = False
    await db.commit()
    return {"message": "Model deactivated successfully"}
