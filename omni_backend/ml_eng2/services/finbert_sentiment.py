"""
FinBERT Sentiment Service
=========================
Loads the custom-trained FinBERT model from models/engineer2/keshav
(BertForSequenceClassification, 3 labels: positive=0, negative=1, neutral=2)
and replaces the VADER-based sentiment pipeline with precise financial NLP.

Drop-in replacement: exposes calculate_composite_sentiment() with the same
signature as the VADER version in sentiment.py so the orchestrator needs
zero changes to integrate this.
"""

import os
import math
import httpx
import praw
import structlog
import torch
from datetime import datetime, timedelta, timezone
from functools import lru_cache
from typing import Optional
from transformers import BertTokenizer, BertForSequenceClassification
from app.core.config import get_settings

logger = structlog.get_logger()

# ── Model path (relative to this file: app/services/ → ml/eng2/) ─────────────
_BASE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
FINBERT_MODEL_PATH = os.path.join(_BASE, "models", "engineer2", "keshav")

# Label mapping from config.json
LABEL_MAP = {0: "positive", 1: "negative", 2: "neutral"}
# Sentiment score per label: positive→+1, negative→-1, neutral→0
SCORE_MAP = {"positive": 1.0, "negative": -1.0, "neutral": 0.0}

# ── Singleton loader ────────────────────────────────────────────────────────
_tokenizer: Optional[BertTokenizer] = None
_model: Optional[BertForSequenceClassification] = None
_device: str = "cpu"


def _load_finbert():
    """Lazy-load the FinBERT model + tokenizer once and cache in module globals."""
    global _tokenizer, _model, _device

    if _tokenizer is not None and _model is not None:
        return _tokenizer, _model

    logger.info("finbert_loading", path=FINBERT_MODEL_PATH)

    if not os.path.isdir(FINBERT_MODEL_PATH):
        raise FileNotFoundError(
            f"FinBERT model not found at {FINBERT_MODEL_PATH}. "
            "Ensure models/engineer2/keshav/ contains config.json + model.safetensors."
        )

    _device = "cuda" if torch.cuda.is_available() else "cpu"
    logger.info("finbert_device", device=_device)

    _tokenizer = BertTokenizer.from_pretrained(FINBERT_MODEL_PATH, local_files_only=True)
    _model = BertForSequenceClassification.from_pretrained(
        FINBERT_MODEL_PATH, local_files_only=True
    )
    _model.eval()
    _model.to(_device)

    logger.info("finbert_loaded_successfully", labels=list(LABEL_MAP.values()))
    return _tokenizer, _model


# ── Inference helpers ─────────────────────────────────────────────────────────

def _score_texts_batch(texts: list[str], batch_size: int = 16) -> list[dict]:
    """
    Run FinBERT inference on a list of texts in batches.
    Returns a list of dicts: {"label": str, "score": float, "probs": dict}
    """
    tokenizer, model = _load_finbert()
    results = []

    for i in range(0, len(texts), batch_size):
        batch = texts[i : i + batch_size]
        # Truncate to 512 tokens (BERT max); financial headlines are short
        encoded = tokenizer(
            batch,
            padding=True,
            truncation=True,
            max_length=512,
            return_tensors="pt",
        )
        encoded = {k: v.to(_device) for k, v in encoded.items()}

        with torch.no_grad():
            logits = model(**encoded).logits          # shape: (batch, 3)
            probs = torch.softmax(logits, dim=-1)     # shape: (batch, 3)

        for prob_row in probs:
            prob_list = prob_row.tolist()
            label_idx = int(prob_row.argmax().item())
            label = LABEL_MAP[label_idx]
            results.append({
                "label": label,
                "score": SCORE_MAP[label],
                # Full probability breakdown for transparency
                "probs": {
                    "positive": round(prob_list[0], 4),
                    "negative": round(prob_list[1], 4),
                    "neutral":  round(prob_list[2], 4),
                },
            })

    return results


def _weighted_sentiment(results: list[dict]) -> float:
    """
    Weighted mean sentiment score using the model's confidence as weight.
    Score = Σ(confidence × label_score) / Σ(confidence)
    This is more accurate than a simple average: a 95%-confident positive
    text carries much more weight than a 34%-confident neutral text.
    """
    if not results:
        return 0.0

    weighted_sum = 0.0
    weight_total = 0.0

    for r in results:
        probs = r["probs"]
        label = r["label"]
        confidence = probs[label]            # the probability of the winning class
        label_score = SCORE_MAP[label]
        weighted_sum += confidence * label_score
        weight_total += confidence

    return weighted_sum / weight_total if weight_total > 0 else 0.0


# ── Data fetchers (identical to sentiment.py) ─────────────────────────────────

def _fetch_reddit_posts(entity_name: str, config) -> list[str]:
    """Fetch recent top posts mentioning the entity on Reddit."""
    if config.reddit_client_id in ("placeholder_id", "your-reddit-client-id", ""):
        logger.warning("finbert_mocking_reddit", entity=entity_name)
        return [
            f"{entity_name} reported record quarterly revenue growth this year.",
            f"Analysts upgrading {entity_name} on strong margin expansion.",
            f"Markets worried about {entity_name} guidance miss next quarter.",
        ]

    try:
        reddit = praw.Reddit(
            client_id=config.reddit_client_id,
            client_secret=config.reddit_client_secret,
            user_agent=config.reddit_user_agent,
            check_for_async=False,
        )
        posts = []
        for submission in reddit.subreddit("all").search(
            entity_name, sort="new", time_filter="week", limit=50
        ):
            posts.append(submission.title + " " + (submission.selftext or ""))
        return posts
    except Exception as exc:
        logger.error("finbert_reddit_failed", error=str(exc))
        return []


def _fetch_news_articles(entity_name: str, config) -> list[str]:
    """Fetch recent news headlines mentioning the entity."""
    if config.news_api_key in ("placeholder_news", "your-newsapi-key", ""):
        logger.warning("finbert_mocking_news", entity=entity_name)
        return [
            f"{entity_name} announces strong earnings beat driven by new product lines.",
            f"{entity_name} faces supply chain disruptions in Q3.",
            f"Institutional investors increase stake in {entity_name}.",
        ]

    try:
        from_date = (
            datetime.now(timezone.utc)
            - timedelta(days=config.search_lookback_days)
        ).strftime("%Y-%m-%d")
        url = (
            f"https://newsapi.org/v2/everything"
            f"?q={entity_name}&from={from_date}&sortBy=publishedAt"
            f"&apiKey={config.news_api_key}&language=en"
        )
        response = httpx.get(url, timeout=10.0)
        response.raise_for_status()
        data = response.json()

        headlines = []
        for article in data.get("articles", [])[:50]:
            title = article.get("title", "")
            desc = article.get("description", "")
            if title:
                headlines.append(f"{title}. {desc}")
        return headlines
    except Exception as exc:
        logger.error("finbert_news_failed", error=str(exc))
        return []


# ── Public API (same signature as calculate_composite_sentiment in sentiment.py) ──

def calculate_composite_sentiment(entity_name: str) -> tuple[float, int]:
    """
    Scrape Reddit + News → run custom FinBERT (BertForSequenceClassification)
    → return (weighted_sentiment_score, num_texts_scored).

    Score is in [-1, 1]:
      +1.0 → all texts strongly positive
       0.0 → neutral / mixed
      -1.0 → all texts strongly negative

    Compatible drop-in for VADER calculate_composite_sentiment().
    """
    config = get_settings()

    reddit_texts = _fetch_reddit_posts(entity_name, config)
    news_texts = _fetch_news_articles(entity_name, config)
    all_texts = reddit_texts + news_texts

    if not all_texts:
        logger.warning("finbert_no_texts", entity=entity_name)
        return 0.0, 0

    try:
        results = _score_texts_batch(all_texts)
        score = _weighted_sentiment(results)

        # Label distribution for observability
        dist = {"positive": 0, "negative": 0, "neutral": 0}
        for r in results:
            dist[r["label"]] += 1

        logger.info(
            "finbert_sentiment_done",
            entity=entity_name,
            score=round(score, 4),
            total_texts=len(results),
            distribution=dist,
        )
        return score, len(results)

    except Exception as exc:
        logger.error("finbert_inference_failed", entity=entity_name, error=str(exc))
        # Hard fallback: return neutral so the pipeline doesn't crash
        return 0.0, 0
