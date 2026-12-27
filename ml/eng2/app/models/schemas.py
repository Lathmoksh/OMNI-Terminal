from typing import List, Optional, Literal
from pydantic import BaseModel, Field

# ── Service Outputs ──────────────────────────────────────────────────────────

class LiveFeedItem(BaseModel):
    """Real-time event to be displayed in the scrolling terminal feed."""
    type: str = Field(..., description="e.g., 'insider', 'satellite'")
    severity: Literal["positive", "neutral", "alert", "info", "warning"]
    message: str
    timestamp: str

class SentimentScore(BaseModel):
    """Aggregate valence of text over a lookback period."""
    score: float = Field(..., ge=-1.0, le=1.0, description="-1 = perfectly negative, +1 = perfectly positive")
    data_points: int = Field(..., description="Number of posts/articles evaluated")

class EarningsBeatResult(BaseModel):
    probability: float = Field(..., ge=0.0, le=1.0)
    confidence: Literal["low", "medium", "high", "very_high"]

class PriceTargetResult(BaseModel):
    oneMonth: Optional[float] = None  # Legacy field; no one-month model trained
    forecast_horizon_days: int = 1
    direction: Literal["up", "down", "flat"]
    probability: float = Field(..., ge=0.0, le=1.0)
    predictedOpen: Optional[float] = None
    predictedHigh: Optional[float] = None
    predictedLow: Optional[float] = None
    predictedClose: Optional[float] = None

class PredictionResult(BaseModel):
    earningsBeat: EarningsBeatResult
    priceTarget: Optional[PriceTargetResult] = None
    model_status: str = "unavailable"

class AISummary(BaseModel):
    text: str = Field(..., description="2-sentence investment thesis")
    recommendation: Literal["BUY", "SELL", "HOLD", "WATCH"]
    confidence: float = Field(..., ge=0.0, le=10.0, description="10-point scale")
    keyCatalyst: str

# ── Master Output ────────────────────────────────────────────────────────────

class TextPredictionPayload(BaseModel):
    """The JSON response exactly matching the ML Engineer 2 slice of OMNI.md"""
    sentimentScore: float = Field(..., ge=-1.0, le=1.0, description="Composite NLP sentiment")
    liveFeed: List[LiveFeedItem]
    predictions: PredictionResult
    aiSummary: AISummary
