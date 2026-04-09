import asyncio
from app.services.prediction import generate_predictions

ticker = "RELIANCE.NS"
print(f"Testing predictions for {ticker}...")
# Note: prediction pipeline calculates heuristics and uses XGB models
result = generate_predictions(
    ticker=ticker,
    sentiment=0.5,
    net_insider=1,
    activity_score=0.7,
    pe_ratio=25.0,
    short_ratio=0.05,
    vix=15.0
)

print(f"Predictions successfully generated:")
print(f"Earnings Beat Prob: {result.earningsBeat.probability} (Conf: {result.earningsBeat.confidence})")
print(f"One Month Target: {result.priceTarget.oneMonth} (Dir: {result.priceTarget.direction}, Prob: {result.priceTarget.probability})")
