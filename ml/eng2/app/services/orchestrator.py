import asyncio
import structlog
from app.services.finbert_sentiment import calculate_composite_sentiment  # ← FinBERT replaces VADER
from app.services.insider import extract_insider_signals
from app.services.fundamentals import fetch_fundamentals, lookup_ticker
from app.services.prediction import generate_predictions
from app.services.llm import generate_ai_summary
from app.models.schemas import TextPredictionPayload

logger = structlog.get_logger()

async def run_text_prediction_pipeline(
    entity_name: str,
    activity_score: float | None = None,
    intent_focus: str = "Full Analysis",   # ← NEW: from Groq Intent Router
    raw_query: str | None = None,          # ← NEW: raw query to guide LLM style
) -> TextPredictionPayload:
    """
    Orchestrates FinBERT, SEBI/BSE, Fundamentals, and XGBoost intelligence.
    intent_focus controls how Groq synthesises the final executive summary.
    Accepted values: 'Full Analysis' | 'Sentiment' | 'Geospatial' | 'Prediction'
    """
    logger.info("starting_v2_pipeline", entity=entity_name, intent=intent_focus)
    loop = asyncio.get_running_loop()

    ticker = lookup_ticker(entity_name)

    # 1. Parallel I/O: FinBERT Sentiment, SEBI/BSE, and yfinance Data
    sentiment_task    = loop.run_in_executor(None, calculate_composite_sentiment, entity_name)
    insider_task      = loop.run_in_executor(None, extract_insider_signals, entity_name)
    fundamentals_task = loop.run_in_executor(None, fetch_fundamentals, ticker)

    sentiment_result, insider_signals, fund_data = await asyncio.gather(
        sentiment_task, insider_task, fundamentals_task
    )

    # calculate_composite_sentiment returns (score, num_texts)
    if isinstance(sentiment_result, tuple):
        sentiment_score, _ = sentiment_result
    else:
        sentiment_score = float(sentiment_result)

    net_insider_buys = sum(
        1 if i.severity == "positive" else -1
        for i in insider_signals if i.severity in ["positive", "warning", "alert"]
    )

    # Default activity score if Geospatial team hasn't sent it
    clean_activity = activity_score if activity_score is not None else 0.5

    # 2. XGBoost Prediction
    prediction_task = loop.run_in_executor(
        None,
        generate_predictions,
        ticker,
        sentiment_score,
        net_insider_buys,
        clean_activity,
        fund_data.pe_ratio,
        fund_data.short_ratio,
        fund_data.vix,
    )
    predictions = await prediction_task

    # 3. Intent-Aware Groq LLM Synthesis
    llm_task = loop.run_in_executor(
        None,
        generate_ai_summary,
        entity_name,
        sentiment_score,
        insider_signals,
        predictions.earningsBeat.probability,
        fund_data,
        clean_activity,
        intent_focus,      # ← passed to llm.py
        raw_query,         # ← pass original query for language matching
    )
    ai_summary = await llm_task

    payload = TextPredictionPayload(
        sentimentScore=float(round(sentiment_score, 3)),
        liveFeed=insider_signals,
        predictions=predictions,
        aiSummary=ai_summary,
    )

    logger.info("v2_pipeline_completed_successfully", entity=entity_name, intent=intent_focus)
    return payload
