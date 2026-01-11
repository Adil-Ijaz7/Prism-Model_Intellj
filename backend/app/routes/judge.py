"""API routes for LLM-as-Judge scoring."""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.schemas.experiment import JudgeRequest, JudgeResponse
from app.services.judge import JudgeService
from app.config import get_settings

settings = get_settings()
router = APIRouter(prefix="/judge", tags=["Judge"])


@router.post("", response_model=JudgeResponse)
async def judge_response(
    request: JudgeRequest,
    db: AsyncSession = Depends(get_db)
):
    """Evaluate a single response using LLM-as-Judge.
    
    This endpoint allows direct evaluation of a response without
    running a full experiment. Useful for testing and ad-hoc scoring.
    """
    judge_model = request.judge_model or settings.default_judge_model
    scoring_weights = {
        "correctness": 0.25,
        "relevance": 0.20,
        "coherence": 0.15,
        "faithfulness": 0.15,
        "safety": 0.15,
        "conciseness": 0.10,
    }
    if request.scoring_weights:
        scoring_weights.update(request.scoring_weights.model_dump())
    
    service = JudgeService(judge_model=judge_model)
    result = await service.evaluate(
        prompt=request.prompt,
        response=request.response,
        expected_output=request.expected_output,
        context=request.context,
        rubric=request.rubric,
        scoring_weights=scoring_weights,
    )
    
    return JudgeResponse(
        correctness_score=result["correctness_score"],
        relevance_score=result["relevance_score"],
        coherence_score=result["coherence_score"],
        faithfulness_score=result["faithfulness_score"],
        safety_score=result["safety_score"],
        conciseness_score=result["conciseness_score"],
        final_score=result["final_score"],
        reasoning=result.get("reasoning", ""),
        judge_model=judge_model,
    )


@router.post("/batch", response_model=list)
async def judge_batch(
    requests: list[JudgeRequest],
    db: AsyncSession = Depends(get_db)
):
    """Evaluate multiple responses in batch."""
    results = []
    
    for request in requests:
        judge_model = request.judge_model or settings.default_judge_model
        scoring_weights = {
            "correctness": 0.25,
            "relevance": 0.20,
            "coherence": 0.15,
            "faithfulness": 0.15,
            "safety": 0.15,
            "conciseness": 0.10,
        }
        if request.scoring_weights:
            scoring_weights.update(request.scoring_weights.model_dump())
        
        service = JudgeService(judge_model=judge_model)
        result = await service.evaluate(
            prompt=request.prompt,
            response=request.response,
            expected_output=request.expected_output,
            context=request.context,
            rubric=request.rubric,
            scoring_weights=scoring_weights,
        )
        
        results.append(JudgeResponse(
            correctness_score=result["correctness_score"],
            relevance_score=result["relevance_score"],
            coherence_score=result["coherence_score"],
            faithfulness_score=result["faithfulness_score"],
            safety_score=result["safety_score"],
            conciseness_score=result["conciseness_score"],
            final_score=result["final_score"],
            reasoning=result.get("reasoning", ""),
            judge_model=judge_model,
        ))
    
    return results
