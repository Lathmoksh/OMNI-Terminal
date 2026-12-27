"""Technical indicator features used by both XGBoost training and inference."""
import numpy as np
import pandas as pd
from ta.momentum import RSIIndicator
from ta.trend import MACD, SMAIndicator
from ta.volatility import BollingerBands, AverageTrueRange

STAGE_FEATURES = [
    "Daily_Return", "Ret_T_minus_1", "Ret_T_minus_2", "Ret_T_minus_3",
    "RSI_14", "MACD_Pct", "BB_Upper_Dist", "BB_Lower_Dist",
    "Dist_from_MA20", "Dist_from_MA50", "ATR_Pct",
    "Rolling_Vol_20d", "VaR_95", "Max_Drawdown",
]


def build_features(bars: pd.DataFrame) -> pd.DataFrame:
    """Input: chronologically ordered OHLC bars for one instrument only."""
    df = bars.copy()
    if len(df) < 50:
        raise ValueError("at least 50 daily bars required")
    close = df["close"].astype(float)
    high, low = df["high"].astype(float), df["low"].astype(float)
    if (close <= 0).any() or (high < low).any():
        raise ValueError("invalid OHLC data")
    df["Daily_Return"] = close.pct_change(fill_method=None)
    for n in range(1, 4):
        df[f"Ret_T_minus_{n}"] = df["Daily_Return"].shift(n)
    df["RSI_14"] = RSIIndicator(close, window=14).rsi()
    df["MACD_Pct"] = MACD(close, window_slow=26, window_fast=12, window_sign=9).macd() / close
    bb = BollingerBands(close, window=20, window_dev=2)
    df["BB_Upper_Dist"] = (bb.bollinger_hband() - close) / close
    df["BB_Lower_Dist"] = (close - bb.bollinger_lband()) / close
    for n in (20, 50):
        df[f"Dist_from_MA{n}"] = (close - SMAIndicator(close, window=n).sma_indicator()) / close
    df["ATR_14"] = AverageTrueRange(high, low, close, window=14).average_true_range()
    df["ATR_Pct"] = df["ATR_14"] / close
    df["Rolling_Vol_20d"] = df["Daily_Return"].rolling(20).std()
    df["VaR_95"] = df["Daily_Return"].rolling(20).quantile(0.05)
    maximum = close.rolling(20).max()
    df["Max_Drawdown"] = (close - maximum) / maximum
    return df.replace([np.inf, -np.inf], np.nan)
