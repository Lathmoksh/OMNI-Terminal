"""
groq_router.py  -  3-Layer Natural Language Stock Resolution

Layer 1: Groq LLM          - zero-shot NL -> NSE ticker  (online path)
Layer 2: rapidfuzz          - fuzzy match against bundled nifty100.json corpus
Layer 3: yfinance.Search    - live dynamic search fallback

No hardcoded keyword maps. Entity resolution is fully data-driven.
"""

import json
import os
import logging
from pathlib import Path
from functools import lru_cache

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Corpus loader
# ---------------------------------------------------------------------------
_CORPUS_PATH = Path(__file__).parent / "nifty100.json"


@lru_cache(maxsize=1)
def _load_corpus() -> tuple:
    """
    Load nifty100.json once and return two parallel tuples:
      search_strings  - lowercased strings to match against
      records         - corresponding corpus dicts
    """
    try:
        with open(_CORPUS_PATH, "r", encoding="utf-8") as f:
            corpus = json.load(f)
    except Exception as e:
        logger.error(f"Failed to load nifty100.json: {e}")
        return (), ()

    strings, records = [], []
    for entry in corpus:
        for text in [entry["name"], entry["key"], entry["ticker"].split(".")[0]]:
            strings.append(text.lower())
            records.append(entry)
        for alias in entry.get("aliases", []):
            strings.append(alias.lower())
            records.append(entry)

    return tuple(strings), tuple(records)


# ---------------------------------------------------------------------------
# Layer 2 - rapidfuzz corpus fuzzy match
# ---------------------------------------------------------------------------

def _fuzzy_resolve(query: str, threshold: int = 72):
    """
    Fuzzy-match query against the NIFTY 100 corpus using WRatio scorer.
    Handles abbreviations, partial matches, and typos.
    Returns the matched corpus entry dict or None if below threshold.
    """
    try:
        from rapidfuzz import process, fuzz
    except ImportError:
        logger.warning("rapidfuzz not installed. Run: pip install rapidfuzz")
        return None

    search_strings, records = _load_corpus()
    if not search_strings:
        return None

    result = process.extractOne(query.lower().strip(), search_strings, scorer=fuzz.WRatio)
    if result and result[1] >= threshold:
        matched_str, score, idx = result
        entry = records[idx]
        logger.info(f"[Layer 2 fuzzy] '{query}' -> '{entry['name']}' (score={score})")
        return entry

    logger.info(f"[Layer 2 fuzzy] No match for '{query}' (best score below {threshold})")
    return None


# ---------------------------------------------------------------------------
# Layer 3 - yfinance live search
# ---------------------------------------------------------------------------

def _yfinance_resolve(query: str):
    """
    Use yfinance Search API to dynamically find a stock.
    Filters to Indian NSE (.NS) tickers only.
    Returns a synthetic corpus-like dict or None.
    """
    try:
        import yfinance as yf
        search = yf.Search(query, max_results=10, news_count=0)
        results = search.quotes if hasattr(search, "quotes") else []
        for r in results:
            symbol = r.get("symbol", "")
            if symbol.endswith(".NS"):
                name = r.get("longname") or r.get("shortname") or symbol
                key = symbol.replace(".NS", "")
                logger.info(f"[Layer 3 yfinance] '{query}' -> '{name}' ({symbol})")
                return {"name": name, "ticker": symbol, "key": key, "aliases": []}
    except Exception as e:
        logger.warning(f"[Layer 3 yfinance] Search failed for '{query}': {e}")
    return None


# ---------------------------------------------------------------------------
# Intent detection
# ---------------------------------------------------------------------------

_INTENT_KEYWORDS = {
    "Geospatial": ["satellite", "geospatial", "factory", "facility", "location",
                   "plant", "construction", "traffic", "physical", "aerial", "imagery"],
    "Sentiment":  ["sentiment", "bullish", "bearish", "feeling", "opinion", "news",
                   "social", "reddit", "market mood", "analyst", "rating", "buzz"],
    "Prediction": ["predict", "forecast", "price target", "target price", "xgboost",
                   "beat", "earnings", "guidance", "next month", "next quarter", "outlook"],
}


def _resolve_intent(query: str) -> str:
    q = query.lower()
    for intent, keywords in _INTENT_KEYWORDS.items():
        if any(k in q for k in keywords):
            return intent
    return "Full Analysis"


# ---------------------------------------------------------------------------
# Groq client
# ---------------------------------------------------------------------------

# Updated: replaces decommissioned llama3-70b-8192
_GROQ_MODEL = "llama-3.3-70b-versatile"


def _get_groq_client():
    api_key = None
    try:
        from django.conf import settings
        api_key = getattr(settings, "GROQ_API_KEY", None)
    except Exception:
        pass
    if not api_key:
        api_key = os.getenv("GROQ_API_KEY", "")
    if not api_key or api_key in ("your-groq-api-key", "placeholder_groq"):
        return None
    try:
        from groq import Groq
        return Groq(api_key=api_key)
    except ImportError:
        logger.error("groq package not installed.")
        return None


# ---------------------------------------------------------------------------
# Main public API
# ---------------------------------------------------------------------------

def parse_query(user_query: str) -> dict:
    """
    Resolve a natural language query to a structured intent dict.

    Resolution order:
      1. Groq LLM            (best accuracy - requires API key)
      2. rapidfuzz corpus    (fast, offline - handles typos/abbreviations)
      3. yfinance Search     (live catch-all for anything not in corpus)

    Returns dict with: entity, entity_key, ticker_hint, intent_focus, confidence, raw_query
    Or on failure:    { error, intent_focus: "Invalid", raw_query }
    """
    client = _get_groq_client()

    # ---- Layer 1: Groq LLM --------------------------------------------------
    if client:
        try:
            prompt = f"""You are a financial query intent parser for the OMNI Terminal.
A user typed a natural language query. Extract structured information from it.

USER QUERY: "{user_query}"

ENTITY EXTRACTION RULES:
1. The user may use a full natural language sentence or question (e.g. "Why is Reliance falling?", "Is TCS a good buy?", "What happened to HDFC Bank?").
   In ALL such cases, EXTRACT the Indian company they are asking about. Do NOT reject these as invalid.
2. Only output "INVALID_ENTITY" if the query contains absolutely NO reference to any Indian NSE-listed company.
3. If a valid Indian stock is found, output its exact NSE ticker with ".NS" suffix.
   Examples: JSW -> JSWSTEEL.NS, "why is reliance falling" -> RELIANCE.NS, Zomato -> ZOMATO.NS

INTENT TYPES (pick exactly one based on what user wants to know):
- "Sentiment"    -> user asks why a stock is moving, mood, news, opinion, falling/rising
- "Prediction"   -> user asks about future price, forecast, target
- "Geospatial"   -> user asks about factory, satellite, physical activity
- "Full Analysis" -> general overview (default)

Respond with valid JSON ONLY:
{{
  "entity": "Full company name",
  "entity_key": "NSE ticker with .NS or INVALID_ENTITY",
  "ticker_hint": "same as entity_key",
  "intent_focus": "one of the 4 intent types",
  "confidence": 0.95
}}"""
            response = client.chat.completions.create(
                messages=[
                    {"role": "system", "content": "You are a JSON-only API. Output only valid JSON."},
                    {"role": "user", "content": prompt},
                ],
                model=_GROQ_MODEL,
                temperature=0.0,
                response_format={"type": "json_object"},
            )
            parsed = json.loads(response.choices[0].message.content)
            entity_key = parsed.get("entity_key", "").upper()

            if "INVALID" in entity_key:
                return {
                    "error": "Pipeline Restricted: Please query NIFTY 100 Indian equities only.",
                    "intent_focus": "Invalid",
                    "raw_query": user_query,
                }

            ticker_hint = parsed.get("ticker_hint", entity_key).upper()
            if not ticker_hint.endswith(".NS"):
                ticker_hint += ".NS"
            # Keep the full .NS ticker — fetch_financial_data() needs it to
            # correctly resolve against Yahoo Finance. Do NOT strip .NS here.
            key = entity_key if entity_key.endswith(".NS") else entity_key

            logger.info(f"[Layer 1 Groq] '{user_query}' -> {key}")
            return {
                "entity":       parsed.get("entity", key),
                "entity_key":   key,
                "ticker_hint":  ticker_hint,
                "intent_focus": parsed.get("intent_focus", "Full Analysis"),
                "confidence":   float(parsed.get("confidence", 0.95)),
                "raw_query":    user_query,
            }
        except Exception as exc:
            logger.warning(f"[Layer 1 Groq] Failed ({exc}), falling back to Layer 2")

    # ---- Layer 2: rapidfuzz corpus ------------------------------------------
    entry = _fuzzy_resolve(user_query)
    if entry:
        return {
            "entity":       entry["name"],
            "entity_key":   entry["key"],
            "ticker_hint":  entry["ticker"],
            "intent_focus": _resolve_intent(user_query),
            "confidence":   0.82,
            "raw_query":    user_query,
        }

    # ---- Layer 3: yfinance live search --------------------------------------
    entry = _yfinance_resolve(user_query)
    if entry:
        return {
            "entity":       entry["name"],
            "entity_key":   entry["key"],
            "ticker_hint":  entry["ticker"],
            "intent_focus": _resolve_intent(user_query),
            "confidence":   0.70,
            "raw_query":    user_query,
        }

    # ---- All layers failed ---------------------------------------------------
    logger.warning(f"[All layers failed] Could not resolve: '{user_query}'")
    return {
        "error": (
            f"Could not identify a NIFTY 100 stock from '{user_query}'. "
            "Try a more specific name or NSE ticker (e.g. RELIANCE, JSW, TCS)."
        ),
        "intent_focus": "Invalid",
        "raw_query": user_query,
    }


# ---------------------------------------------------------------------------
# Helper for search suggestions endpoint
# ---------------------------------------------------------------------------

def search_corpus(query: str, top_n: int = 5) -> list:
    """
    Return top-N fuzzy matches from the NIFTY 100 corpus.
    Used by the /api/search/ autocomplete endpoint.
    """
    search_strings, records = _load_corpus()

    if not query or len(query.strip()) < 1:
        seen, results = set(), []
        for entry in records:
            if entry["key"] not in seen:
                seen.add(entry["key"])
                results.append({"name": entry["name"], "ticker": entry["ticker"], "key": entry["key"]})
            if len(results) >= top_n:
                break
        return results

    try:
        from rapidfuzz import process, fuzz
        if not search_strings:
            return []
        matches = process.extract(
            query.lower().strip(), search_strings, scorer=fuzz.WRatio, limit=top_n * 4
        )
        seen, results = set(), []
        for matched_str, score, idx in matches:
            if score < 40:
                continue
            entry = records[idx]
            if entry["key"] not in seen:
                seen.add(entry["key"])
                results.append({
                    "name":   entry["name"],
                    "ticker": entry["ticker"],
                    "key":    entry["key"],
                    "score":  score,
                })
            if len(results) >= top_n:
                break
        return results
    except Exception as e:
        logger.warning(f"search_corpus failed: {e}")
        return []
