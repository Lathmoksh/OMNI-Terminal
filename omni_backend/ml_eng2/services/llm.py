import json
import structlog
from groq import Groq
from app.core.config import get_settings
from app.models.schemas import AISummary
from app.services.fundamentals import Fundamentals

logger = structlog.get_logger()

# ── Intent-to-prompt focus instructions ──────────────────────────────────────
_INTENT_INSTRUCTIONS = {
    "Geospatial": (
        "FOCUS YOUR THESIS PRIMARILY on the Satellite Geospatial Activity Score. "
        "Lead with what the physical footprint data reveals about operational momentum. "
        "Reference the XGBoost prediction as secondary supporting evidence."
    ),
    "Sentiment": (
        "FOCUS YOUR THESIS PRIMARILY on the FinBERT NLP Social Sentiment score and "
        "SEBI/BSE Insider Activity signals. Lead with what the market narrative and smart "
        "money movement reveal. Reference fundamentals as secondary context."
    ),
    "Prediction": (
        "FOCUS YOUR THESIS PRIMARILY on the XGBoost Earnings Beat Probability and "
        "what it implies for near-term price action. Lead with the quantitative signal. "
        "Reference sentiment and satellite data as confirming evidence."
    ),
    "Full Analysis": (
        "Give a BALANCED synthesis across all four signals: "
        "FinBERT Sentiment, SEBI/BSE Insider Activity, Satellite Geospatial Score, and "
        "XGBoost Earnings Probability. No single factor should dominate."
    ),
}


def _get_groq_client():
    config = get_settings()
    if config.groq_api_key in ("", "placeholder_groq", "your-groq-api-key"):
        return None
    return Groq(api_key=config.groq_api_key)


def generate_ai_summary(
    entity_name: str,
    sentiment_score: float,
    insider_signals: list,
    prob_beat: float,
    fund_data: Fundamentals,
    activity_score: float,
    intent_focus: str = "Full Analysis",   # ← NEW param from orchestrator
    raw_query: str | None = None,
) -> AISummary:
    """
    Injects 6-factor context into Llama-3 via Groq and forces structured JSON.
    The synthesis prompt is shaped by intent_focus so the 2-sentence exec summary
    directly answers what the user actually asked about.
    """
    client = _get_groq_client()

    insider_messages = [item.message for item in insider_signals]
    insider_ctx = " ".join(insider_messages) if insider_messages else "No recent insider activity."

    # Pick focus instruction (default to Full Analysis if unrecognised)
    focus_instruction = _INTENT_INSTRUCTIONS.get(intent_focus, _INTENT_INSTRUCTIONS["Full Analysis"])
    
    query_instruction = ""
    if raw_query:
        query_instruction = f"\nCRITICAL INSTRUCTION: The user asked: '{raw_query}'. You MUST directly answer this specific query in your 2-sentence thesis. IMPORTANT: YOU MUST WRITE YOUR `text` MATCHING THE EXACT LANGUAGE OR DIALECT THE USER USED (e.g., if they asked in Hinglish, reply in Hinglish!).\n"

    prompt = f"""
You are a tier-1 hedge fund analyst AI writing a brief intelligence report on {entity_name}.

ANALYSIS INTENT: {intent_focus}
{focus_instruction}
{query_instruction}

CONTEXT DATA:
- FinBERT NLP Social Sentiment (-1 to 1): {sentiment_score:.3f}
- SEBI/BSE Insider Activity: {insider_ctx}
- Satellite Geospatial Activity Score (0 to 1): {activity_score:.2f}
- Financials: P/E {fund_data.pe_ratio:.1f}, Short Interest {(fund_data.short_ratio * 100):.1f}%, YoY Growth {(fund_data.revenue_growth * 100):.1f}%
- Macroeconomic VIX (Volatility Index): {fund_data.vix:.1f}
- XGBoost Earnings Beat Probability: {prob_beat * 100:.1f}%

Write a 2-sentence thesis that respects the ANALYSIS INTENT above.
State a recommendation (BUY, SELL, HOLD, or WATCH).
State a confidence score out of 10.0.
State the single most important key catalyst driving your recommendation.

You MUST respond with valid JSON matching EXACTLY this schema, with NO markdown formatting:
{{
  "text": "The 2 sentence thesis.",
  "recommendation": "BUY",
  "confidence": 8.5,
  "keyCatalyst": "Strong insider buying coupled with geospatial factory momentum."
}}
"""

    if client:
        try:
            chat_completion = client.chat.completions.create(
                messages=[
                    {
                        "role": "system",
                        "content": "You are a JSON-only API that strictly outputs JSON matching the schema. No markdown, no extra text.",
                    },
                    {"role": "user", "content": prompt},
                ],
                model="llama3-70b-8192",
                temperature=0.2,
                response_format={"type": "json_object"},
            )
            raw_json = chat_completion.choices[0].message.content
            logger.info("groq_generation_success", entity=entity_name, intent=intent_focus)
            return AISummary.model_validate_json(raw_json)

        except Exception as exc:
            logger.error("groq_generation_failed", error=str(exc))

    # ── FALLBACK (no Groq key or API error) ──────────────────────────────────
    logger.warning("using_ai_fallback_template", entity=entity_name, intent=intent_focus)

    if intent_focus == "Geospatial":
        text = (
            f"{entity_name} satellite imagery shows a geospatial activity score of {activity_score:.2f}, "
            f"indicating {'elevated' if activity_score > 0.6 else 'subdued'} physical operational momentum. "
            f"XGBoost flags a {prob_beat * 100:.0f}% earnings beat probability as secondary confirmation."
        )
    elif intent_focus == "Sentiment":
        sentiment_label = "bullish" if sentiment_score > 0.1 else "bearish" if sentiment_score < -0.1 else "neutral"
        text = (
            f"FinBERT scores {entity_name}'s market narrative at {sentiment_score:.3f} ({sentiment_label}), "
            f"with insider activity showing {'net buying' if len(insider_signals) > 0 else 'minimal movement'}. "
            f"Combined sentiment signals suggest {'accumulation' if sentiment_score > 0 else 'distribution'} pressure."
        )
    elif intent_focus == "Prediction":
        text = (
            f"XGBoost projects a {prob_beat * 100:.0f}% probability of an earnings beat for {entity_name}, "
            f"driven by a P/E of {fund_data.pe_ratio:.1f} against a VIX environment of {fund_data.vix:.1f}. "
            f"FinBERT sentiment at {sentiment_score:.3f} provides {'confirming' if sentiment_score > 0 else 'contradicting'} signal."
        )
    else:
        text = (
            f"{entity_name} shows a unified AI prediction beat probability of {prob_beat * 100:.0f}%, "
            f"anchored by FinBERT sentiment of {sentiment_score:.3f}, P/E of {fund_data.pe_ratio:.1f}, "
            f"and satellite activity of {activity_score:.2f}."
        )

    rec = "BUY" if prob_beat > 0.6 else "SELL" if prob_beat < 0.4 else "HOLD"

    return AISummary(
        text=text,
        recommendation=rec,
        confidence=7.0,
        keyCatalyst=f"XGBoost + FinBERT multi-factor signal ({intent_focus}).",
    )
