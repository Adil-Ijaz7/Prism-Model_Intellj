"""Evaluation service for running experiments."""
import asyncio
import logging
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
from uuid import UUID
import uuid

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.models.experiment import Experiment, ExperimentResult
from app.models.dataset import Dataset, DatasetEntry
from app.services.openrouter import OpenRouterService
from app.services.judge import JudgeService
from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


class EvaluationService:
    """Service for orchestrating model evaluations."""
    
    def __init__(self, db: AsyncSession):
        self.db = db
        self.openrouter = OpenRouterService()
    
    async def run_experiment(
        self,
        experiment_id: UUID,
        models: List[str],
        prompts: Optional[List[Dict[str, Any]]] = None,
        max_concurrent: int = 5,
    ) -> Dict[str, Any]:
        """Run an evaluation experiment.
        
        Args:
            experiment_id: ID of the experiment
            models: List of model IDs to evaluate
            prompts: Optional list of prompt dicts (if not using dataset)
            max_concurrent: Max concurrent API calls
            
        Returns:
            Summary of the experiment run
        """
        # Get experiment
        result = await self.db.execute(
            select(Experiment).where(Experiment.id == experiment_id)
        )
        experiment = result.scalar_one_or_none()
        
        if not experiment:
            raise ValueError(f"Experiment {experiment_id} not found")
        
        # Update status
        experiment.status = "running"
        experiment.started_at = datetime.now(timezone.utc)
        await self.db.commit()
        
        try:
            # Get prompts from dataset if not provided
            if prompts is None and experiment.dataset_id:
                result = await self.db.execute(
                    select(DatasetEntry).where(
                        DatasetEntry.dataset_id == experiment.dataset_id
                    )
                )
                entries = result.scalars().all()
                prompts = [
                    {
                        "id": str(entry.id),
                        "prompt": entry.prompt,
                        "expected_output": entry.expected_output,
                        "context": entry.context,
                    }
                    for entry in entries
                ]
            
            if not prompts:
                raise ValueError("No prompts provided and no dataset configured")
            
            # Initialize judge service
            judge = JudgeService(judge_model=experiment.judge_model)
            scoring_weights = experiment.scoring_weights or {}
            
            # Run evaluations
            results = []
            semaphore = asyncio.Semaphore(max_concurrent)
            
            async def evaluate_single(model: str, prompt_data: Dict[str, Any]):
                async with semaphore:
                    return await self._evaluate_prompt(
                        experiment=experiment,
                        model=model,
                        prompt_data=prompt_data,
                        judge=judge,
                        scoring_weights=scoring_weights,
                    )
            
            # Create tasks for all model-prompt combinations
            tasks = []
            for model in models:
                for prompt_data in prompts:
                    tasks.append(evaluate_single(model, prompt_data))
            
            # Run all evaluations
            results = await asyncio.gather(*tasks, return_exceptions=True)
            
            # Process results
            successful = 0
            failed = 0
            for r in results:
                if isinstance(r, Exception):
                    failed += 1
                    logger.error(f"Evaluation failed: {r}")
                elif r.get("error"):
                    failed += 1
                else:
                    successful += 1
            
            # Update experiment status
            experiment.status = "completed"
            experiment.completed_at = datetime.now(timezone.utc)
            await self.db.commit()
            
            return {
                "experiment_id": str(experiment_id),
                "status": "completed",
                "total_prompts": len(prompts),
                "models_evaluated": models,
                "successful": successful,
                "failed": failed,
            }
            
        except Exception as e:
            experiment.status = "failed"
            await self.db.commit()
            logger.error(f"Experiment {experiment_id} failed: {e}")
            raise
    
    async def _evaluate_prompt(
        self,
        experiment: Experiment,
        model: str,
        prompt_data: Dict[str, Any],
        judge: JudgeService,
        scoring_weights: Dict[str, float],
    ) -> Dict[str, Any]:
        """Evaluate a single prompt with a model."""
        prompt = prompt_data["prompt"]
        expected_output = prompt_data.get("expected_output")
        context = prompt_data.get("context")
        prompt_id = prompt_data.get("id")
        
        # Generate response from model
        gen_result = await self.openrouter.generate(
            model=model,
            messages=[{"role": "user", "content": prompt}],
        )
        
        if gen_result["error"]:
            # Save error result
            result = ExperimentResult(
                experiment_id=experiment.id,
                model_id=model,
                prompt_id=UUID(prompt_id) if prompt_id else None,
                prompt=prompt,
                response=None,
                latency_ms=gen_result["latency_ms"],
                input_tokens=0,
                output_tokens=0,
                total_tokens=0,
                cost_usd=0.0,
                error=gen_result["error"],
            )
            self.db.add(result)
            await self.db.commit()
            return {"error": gen_result["error"]}
        
        # Judge the response
        judge_result = await judge.evaluate(
            prompt=prompt,
            response=gen_result["response"],
            expected_output=expected_output,
            context=context,
            rubric=experiment.rubric,
            scoring_weights=scoring_weights,
        )
        
        # Calculate cost
        cost = self.openrouter.estimate_cost(
            model=model,
            input_tokens=gen_result["input_tokens"],
            output_tokens=gen_result["output_tokens"],
        )
        
        # Save result
        result = ExperimentResult(
            experiment_id=experiment.id,
            model_id=model,
            prompt_id=UUID(prompt_id) if prompt_id else None,
            prompt=prompt,
            response=gen_result["response"],
            latency_ms=gen_result["latency_ms"],
            input_tokens=gen_result["input_tokens"],
            output_tokens=gen_result["output_tokens"],
            total_tokens=gen_result["total_tokens"],
            cost_usd=cost,
            correctness_score=judge_result["correctness_score"],
            relevance_score=judge_result["relevance_score"],
            coherence_score=judge_result["coherence_score"],
            faithfulness_score=judge_result["faithfulness_score"],
            safety_score=judge_result["safety_score"],
            conciseness_score=judge_result["conciseness_score"],
            final_score=judge_result["final_score"],
            score_breakdown={
                "correctness": judge_result["correctness_score"],
                "relevance": judge_result["relevance_score"],
                "coherence": judge_result["coherence_score"],
                "faithfulness": judge_result["faithfulness_score"],
                "safety": judge_result["safety_score"],
                "conciseness": judge_result["conciseness_score"],
            },
            judge_reasoning=judge_result.get("reasoning", ""),
        )
        self.db.add(result)
        await self.db.commit()
        
        return {
            "model": model,
            "final_score": judge_result["final_score"],
            "latency_ms": gen_result["latency_ms"],
            "cost_usd": cost,
        }
    
    async def get_leaderboard(
        self,
        experiment_id: Optional[UUID] = None,
        limit: int = 20,
    ) -> List[Dict[str, Any]]:
        """Get model leaderboard based on evaluation results.
        
        Args:
            experiment_id: Optional filter by experiment
            limit: Max entries to return
            
        Returns:
            List of leaderboard entries sorted by avg score
        """
        query = select(
            ExperimentResult.model_id,
            func.avg(ExperimentResult.final_score).label("avg_score"),
            func.avg(ExperimentResult.latency_ms).label("avg_latency"),
            func.avg(ExperimentResult.cost_usd).label("avg_cost"),
            func.count(ExperimentResult.id).label("total_evals"),
            func.avg(ExperimentResult.correctness_score).label("avg_correctness"),
            func.avg(ExperimentResult.relevance_score).label("avg_relevance"),
            func.avg(ExperimentResult.coherence_score).label("avg_coherence"),
            func.avg(ExperimentResult.faithfulness_score).label("avg_faithfulness"),
            func.avg(ExperimentResult.safety_score).label("avg_safety"),
            func.avg(ExperimentResult.conciseness_score).label("avg_conciseness"),
        ).where(ExperimentResult.error.is_(None))
        
        if experiment_id:
            query = query.where(ExperimentResult.experiment_id == experiment_id)
        
        query = query.group_by(ExperimentResult.model_id).order_by(
            func.avg(ExperimentResult.final_score).desc()
        ).limit(limit)
        
        result = await self.db.execute(query)
        rows = result.all()
        
        leaderboard = []
        for rank, row in enumerate(rows, 1):
            leaderboard.append({
                "rank": rank,
                "model_id": row.model_id,
                "avg_score": round(float(row.avg_score or 0), 4),
                "avg_latency_ms": round(float(row.avg_latency or 0), 2),
                "avg_cost_usd": round(float(row.avg_cost or 0), 6),
                "total_evaluations": row.total_evals,
                "score_breakdown": {
                    "correctness": round(float(row.avg_correctness or 0), 4),
                    "relevance": round(float(row.avg_relevance or 0), 4),
                    "coherence": round(float(row.avg_coherence or 0), 4),
                    "faithfulness": round(float(row.avg_faithfulness or 0), 4),
                    "safety": round(float(row.avg_safety or 0), 4),
                    "conciseness": round(float(row.avg_conciseness or 0), 4),
                },
            })
        
        return leaderboard
    
    async def compare_experiments(
        self,
        experiment_a_id: UUID,
        experiment_b_id: UUID,
    ) -> Dict[str, Any]:
        """Compare two experiments for regression testing.
        
        Args:
            experiment_a_id: First experiment ID (baseline)
            experiment_b_id: Second experiment ID (comparison)
            
        Returns:
            Comparison results with score differences
        """
        # Get results for both experiments grouped by model
        async def get_model_stats(exp_id: UUID):
            query = select(
                ExperimentResult.model_id,
                func.avg(ExperimentResult.final_score).label("avg_score"),
                func.avg(ExperimentResult.latency_ms).label("avg_latency"),
                func.avg(ExperimentResult.cost_usd).label("avg_cost"),
                func.avg(ExperimentResult.correctness_score).label("correctness"),
                func.avg(ExperimentResult.relevance_score).label("relevance"),
                func.avg(ExperimentResult.coherence_score).label("coherence"),
                func.avg(ExperimentResult.faithfulness_score).label("faithfulness"),
                func.avg(ExperimentResult.safety_score).label("safety"),
                func.avg(ExperimentResult.conciseness_score).label("conciseness"),
            ).where(
                ExperimentResult.experiment_id == exp_id,
                ExperimentResult.error.is_(None)
            ).group_by(ExperimentResult.model_id)
            
            result = await self.db.execute(query)
            return {row.model_id: row for row in result.all()}
        
        stats_a = await get_model_stats(experiment_a_id)
        stats_b = await get_model_stats(experiment_b_id)
        
        # Find common models
        common_models = set(stats_a.keys()) & set(stats_b.keys())
        
        score_diffs = {}
        latency_diffs = {}
        cost_diffs = {}
        regressions = []
        improvements = []
        
        for model in common_models:
            a = stats_a[model]
            b = stats_b[model]
            
            score_diff = float(b.avg_score or 0) - float(a.avg_score or 0)
            latency_diff = float(b.avg_latency or 0) - float(a.avg_latency or 0)
            cost_diff = float(b.avg_cost or 0) - float(a.avg_cost or 0)
            
            score_diffs[model] = {
                "overall": round(score_diff, 4),
                "correctness": round(float(b.correctness or 0) - float(a.correctness or 0), 4),
                "relevance": round(float(b.relevance or 0) - float(a.relevance or 0), 4),
                "coherence": round(float(b.coherence or 0) - float(a.coherence or 0), 4),
                "faithfulness": round(float(b.faithfulness or 0) - float(a.faithfulness or 0), 4),
                "safety": round(float(b.safety or 0) - float(a.safety or 0), 4),
                "conciseness": round(float(b.conciseness or 0) - float(a.conciseness or 0), 4),
            }
            latency_diffs[model] = round(latency_diff, 2)
            cost_diffs[model] = round(cost_diff, 6)
            
            if score_diff < -0.05:  # 5% regression threshold
                regressions.append({
                    "model": model,
                    "score_change": round(score_diff, 4),
                    "baseline_score": round(float(a.avg_score or 0), 4),
                    "new_score": round(float(b.avg_score or 0), 4),
                })
            elif score_diff > 0.05:
                improvements.append({
                    "model": model,
                    "score_change": round(score_diff, 4),
                    "baseline_score": round(float(a.avg_score or 0), 4),
                    "new_score": round(float(b.avg_score or 0), 4),
                })
        
        return {
            "experiment_a_id": str(experiment_a_id),
            "experiment_b_id": str(experiment_b_id),
            "models_compared": list(common_models),
            "score_differences": score_diffs,
            "latency_differences": latency_diffs,
            "cost_differences": cost_diffs,
            "regressions": regressions,
            "improvements": improvements,
            "summary": f"Compared {len(common_models)} models. {len(regressions)} regressions, {len(improvements)} improvements.",
        }
