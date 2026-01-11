"""Dataset service for data ingestion and management."""
import csv
import json
import io
import logging
from typing import Dict, Any, List, Optional, BinaryIO
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.models.dataset import Dataset, DatasetEntry

logger = logging.getLogger(__name__)


class DatasetService:
    """Service for dataset operations."""
    
    def __init__(self, db: AsyncSession):
        self.db = db
    
    async def create_dataset(
        self,
        name: str,
        description: Optional[str] = None,
        extra_data: Optional[Dict[str, Any]] = None,
    ) -> Dataset:
        """Create a new dataset."""
        dataset = Dataset(
            name=name,
            description=description,
            extra_data=extra_data or {},
        )
        self.db.add(dataset)
        await self.db.commit()
        await self.db.refresh(dataset)
        return dataset
    
    async def ingest_csv(
        self,
        dataset_id: UUID,
        file_content: bytes,
        prompt_column: str = "prompt",
        expected_column: Optional[str] = "expected_output",
        context_column: Optional[str] = "context",
    ) -> Dict[str, Any]:
        """Ingest a CSV file into a dataset.
        
        Args:
            dataset_id: Target dataset ID
            file_content: CSV file content as bytes
            prompt_column: Column name for prompts
            expected_column: Optional column for expected outputs
            context_column: Optional column for context
            
        Returns:
            Summary of ingestion
        """
        # Get dataset
        result = await self.db.execute(
            select(Dataset).where(Dataset.id == dataset_id)
        )
        dataset = result.scalar_one_or_none()
        if not dataset:
            raise ValueError(f"Dataset {dataset_id} not found")
        
        # Parse CSV
        content_str = file_content.decode("utf-8")
        reader = csv.DictReader(io.StringIO(content_str))
        
        entries_created = 0
        errors = []
        
        for row_num, row in enumerate(reader, 1):
            try:
                prompt = row.get(prompt_column)
                if not prompt:
                    errors.append(f"Row {row_num}: Missing prompt")
                    continue
                
                entry = DatasetEntry(
                    dataset_id=dataset_id,
                    prompt=prompt.strip(),
                    expected_output=row.get(expected_column, "").strip() or None,
                    context=row.get(context_column, "").strip() or None,
                    extra_data={k: v for k, v in row.items() if k not in [
                        prompt_column, expected_column, context_column
                    ]},
                )
                self.db.add(entry)
                entries_created += 1
                
            except Exception as e:
                errors.append(f"Row {row_num}: {str(e)}")
        
        # Update dataset
        dataset.format = "csv"
        dataset.entry_count = entries_created
        await self.db.commit()
        
        return {
            "dataset_id": str(dataset_id),
            "entries_created": entries_created,
            "errors": errors,
        }
    
    async def ingest_jsonl(
        self,
        dataset_id: UUID,
        file_content: bytes,
        prompt_key: str = "prompt",
        expected_key: Optional[str] = "expected_output",
        context_key: Optional[str] = "context",
    ) -> Dict[str, Any]:
        """Ingest a JSONL file into a dataset.
        
        Args:
            dataset_id: Target dataset ID
            file_content: JSONL file content as bytes
            prompt_key: JSON key for prompts
            expected_key: Optional key for expected outputs
            context_key: Optional key for context
            
        Returns:
            Summary of ingestion
        """
        # Get dataset
        result = await self.db.execute(
            select(Dataset).where(Dataset.id == dataset_id)
        )
        dataset = result.scalar_one_or_none()
        if not dataset:
            raise ValueError(f"Dataset {dataset_id} not found")
        
        # Parse JSONL
        content_str = file_content.decode("utf-8")
        lines = content_str.strip().split("\n")
        
        entries_created = 0
        errors = []
        
        for line_num, line in enumerate(lines, 1):
            try:
                if not line.strip():
                    continue
                    
                data = json.loads(line)
                prompt = data.get(prompt_key)
                
                if not prompt:
                    errors.append(f"Line {line_num}: Missing prompt")
                    continue
                
                entry = DatasetEntry(
                    dataset_id=dataset_id,
                    prompt=prompt.strip() if isinstance(prompt, str) else str(prompt),
                    expected_output=data.get(expected_key),
                    context=data.get(context_key),
                    extra_data={k: v for k, v in data.items() if k not in [
                        prompt_key, expected_key, context_key
                    ]},
                )
                self.db.add(entry)
                entries_created += 1
                
            except json.JSONDecodeError as e:
                errors.append(f"Line {line_num}: Invalid JSON - {str(e)}")
            except Exception as e:
                errors.append(f"Line {line_num}: {str(e)}")
        
        # Update dataset
        dataset.format = "jsonl"
        dataset.entry_count = entries_created
        await self.db.commit()
        
        return {
            "dataset_id": str(dataset_id),
            "entries_created": entries_created,
            "errors": errors,
        }
    
    async def get_entries(
        self,
        dataset_id: UUID,
        limit: int = 100,
        offset: int = 0,
    ) -> List[DatasetEntry]:
        """Get entries from a dataset."""
        result = await self.db.execute(
            select(DatasetEntry)
            .where(DatasetEntry.dataset_id == dataset_id)
            .offset(offset)
            .limit(limit)
        )
        return list(result.scalars().all())
    
    async def add_entries(
        self,
        dataset_id: UUID,
        entries: List[Dict[str, Any]],
    ) -> Dict[str, Any]:
        """Add entries to a dataset.
        
        Args:
            dataset_id: Target dataset ID
            entries: List of entry dicts with prompt, expected_output, context
            
        Returns:
            Summary of additions
        """
        # Get dataset
        result = await self.db.execute(
            select(Dataset).where(Dataset.id == dataset_id)
        )
        dataset = result.scalar_one_or_none()
        if not dataset:
            raise ValueError(f"Dataset {dataset_id} not found")
        
        entries_created = 0
        
        for entry_data in entries:
            entry = DatasetEntry(
                dataset_id=dataset_id,
                prompt=entry_data["prompt"],
                expected_output=entry_data.get("expected_output"),
                context=entry_data.get("context"),
                extra_data=entry_data.get("extra_data", {}),
            )
            self.db.add(entry)
            entries_created += 1
        
        dataset.entry_count = (dataset.entry_count or 0) + entries_created
        await self.db.commit()
        
        return {
            "dataset_id": str(dataset_id),
            "entries_added": entries_created,
        }
