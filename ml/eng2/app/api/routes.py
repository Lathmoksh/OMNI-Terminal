from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
import structlog
from app.services.orchestrator import run_text_prediction_pipeline
from app.models.schemas import TextPredictionPayload
from app.core.config import get_settings

logger = structlog.get_logger()
router = APIRouter()

VALID_INTENTS = {"Full Analysis", "Sentiment", "Geospatial", "Prediction"}


class TextRequest(BaseModel):
    entity_name: str
    activity_score: float | None = Field(
        default=None,
        description="Current satellite activity anomaly score from ML Eng 1.",
    )
    intent_focus: str = Field(
        default="Full Analysis",
        description="Analysis intent from the Groq Intent Router. "
                    "One of: 'Full Analysis', 'Sentiment', 'Geospatial', 'Prediction'.",
    )
    raw_query: str | None = Field(
        default=None,
        description="The original user query to match the response language/style.",
    )


@router.post("/ml/text", response_model=TextPredictionPayload)
async def analyze_text_and_predictions(request: TextRequest):
    """
    Primary endpoint for ML Engineer 2 pipeline.
    Accepts: { "entity_name": "HDFC", "intent_focus": "Sentiment", "activity_score": 0.72 }
    Runs: FinBERT NLP → XGBoost → intent-aware Groq synthesis.
    """
    # Normalise intent (case-insensitive from router)
    intent = request.intent_focus.strip().title()
    if intent not in VALID_INTENTS:
        intent = "Full Analysis"

    try:
        payload = await run_text_prediction_pipeline(
            request.entity_name, request.activity_score, intent, request.raw_query
        )
        return payload
    except Exception as exc:
        logger.exception("pipeline_failed", entity=request.entity_name, error=str(exc))
        raise HTTPException(status_code=500, detail="Internal server error in ML pipeline")


@router.get("/health")
def health_check():
    return {"status": "ok", "service": "ML Eng 2 — FinBERT + XGBoost"}


@router.get("/readiness")
def readiness_check():
    """Ensure FinBERT model can be loaded and config is valid."""
    try:
        get_settings()
        # Trigger FinBERT lazy-load to confirm model files are present
        from app.services.finbert_sentiment import _load_finbert
        _load_finbert()
        return {"status": "ready", "sentiment_model": "FinBERT (custom keshav checkpoint)"}
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Service not ready: {exc}")
