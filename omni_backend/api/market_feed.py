"""Cached market snapshots backed by Yahoo Finance intraday bars.

The feed is near-real-time polling, not a licensed exchange tick feed. Missing
provider data is explicitly unavailable; stale data retains its original source time.
"""
from __future__ import annotations

import json
import math
from datetime import datetime, timezone
from functools import lru_cache
from pathlib import Path
from typing import Callable

from django.conf import settings
from django.core.cache import cache

SNAPSHOT_KEY = "market-feed-v1"
GROUP = "market.quotes"
CATALOG_PATH = Path(__file__).with_name("nifty100.json")


def utc_timestamp():
    return datetime.now(timezone.utc).isoformat()


@lru_cache(maxsize=1)
def catalog():
    data = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    unique = {}
    for row in data:
        symbol = row["ticker"].strip().upper()
        unique.setdefault(symbol, {"symbol": symbol, "name": row["name"]})
    return tuple(unique.values())


def parse_symbols(value):
    known = {r["symbol"] for r in catalog()}
    if value is None or value == "":
        return tuple(sorted(known))
    if not isinstance(value, (str, list, tuple)):
        raise ValueError("symbols must be a comma-separated string or a list")
    parts = value.split(",") if isinstance(value, str) else value
    if any(not isinstance(s, str) or len(s) > 32 for s in parts):
        raise ValueError("invalid symbol")
    requested = tuple(dict.fromkeys(s.strip().upper() for s in parts if s.strip()))
    if not requested:
        raise ValueError("subscribe to at least one instrument")
    unsupported = set(requested) - known
    if unsupported:
        raise ValueError("unsupported symbols: " + ", ".join(sorted(unsupported)))
    return requested


def _number(value):
    try:
        value = float(value)
        return value if math.isfinite(value) else None
    except (TypeError, ValueError):
        return None


def yahoo_bars(symbols):
    """Return the latest usable intraday bar for each symbol, without fake quotes."""
    import pandas as pd
    import yfinance as yf

    result = {}
    for start in range(0, len(symbols), 20):
        batch = list(symbols[start:start + 20])
        try:
            frame = yf.download(
                tickers=batch, period="1d", interval="1m",
                auto_adjust=False, group_by="ticker", threads=False,
                progress=False, timeout=12,
            )
        except Exception:
            continue
        for symbol in batch:
            try:
                data = frame[symbol] if isinstance(frame.columns, pd.MultiIndex) else frame
                if "Close" not in data:
                    continue
                data = data.dropna(subset=["Close"])
                if data.empty:
                    continue
                row = data.iloc[-1]
                price = _number(row["Close"])
                opened = _number(row.get("Open"))
                stamp = pd.Timestamp(data.index[-1])
                if stamp.tzinfo is None:
                    # yfinance intraday normally returns timezone-aware exchange times.
                    continue
                result[symbol] = {
                    "price": price, "open": opened,
                    "high": _number(row.get("High")), "low": _number(row.get("Low")),
                    "volume": _number(row.get("Volume")),
                    "source_timestamp": stamp.tz_convert("UTC").isoformat(),
                    "source": "yahoo_finance_1m",
                } if price is not None and price > 0 else None
            except (KeyError, TypeError, ValueError, IndexError):
                continue
    return {k: v for k, v in result.items() if v is not None}


def _age_seconds(stamp):
    try:
        at = datetime.fromisoformat(stamp.replace("Z", "+00:00"))
        return max(0, (datetime.now(timezone.utc) - at).total_seconds())
    except (TypeError, ValueError, AttributeError):
        return None


def snapshot(symbols=None):
    """Read once from Redis; no request-time market or ML calls."""
    chosen = tuple(symbols) if symbols is not None else parse_symbols(None)
    stored = cache.get(SNAPSHOT_KEY) or {"quotes": {}, "refreshed_at": None}
    names = {r["symbol"]: r["name"] for r in catalog()}
    values = []
    for symbol in chosen:
        q = stored["quotes"].get(symbol)
        if not q:
            values.append({"symbol": symbol, "name": names[symbol], "status": "unavailable", "price": None})
            continue
        age = _age_seconds(q.get("source_timestamp"))
        stale = bool(q.get("provider_error") or age is None or age > settings.MARKET_MAX_BAR_AGE_SECONDS)
        values.append({**q, "symbol": symbol, "name": names[symbol],
                       "age_seconds": round(age, 1) if age is not None else None,
                       "status": "stale" if stale else "fresh"})
    return {
        "configured_count": len(catalog()), "selected_count": len(chosen),
        "available_count": sum(v["price"] is not None for v in values),
        "fresh_count": sum(v["status"] == "fresh" for v in values),
        "refreshed_at": stored.get("refreshed_at"), "quotes": values,
        "delivery": "polled intraday bars (may be delayed)",
    }


def refresh(provider: Callable = yahoo_bars):
    """Single worker cycle. Preserve last-known quotes when upstream is empty."""
    symbols = parse_symbols(None)
    old = cache.get(SNAPSHOT_KEY) or {"quotes": {}}
    previous = old["quotes"]
    try:
        received = provider(symbols)
    except Exception:
        received = {}
    current = {}
    observed = utc_timestamp()
    for symbol in symbols:
        quote = received.get(symbol)
        if quote and _number(quote.get("price")) is not None and quote.get("source_timestamp"):
            current[symbol] = {**quote, "provider_error": False, "observed_at": observed}
        elif symbol in previous:
            current[symbol] = {**previous[symbol], "provider_error": True}
    cache.set(SNAPSHOT_KEY, {"quotes": current, "refreshed_at": observed},
              timeout=settings.MARKET_CACHE_TTL_SECONDS)
    return snapshot()
