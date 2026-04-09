import pandas as pd
import numpy as np
import xgboost as xgb
import joblib
import yfinance as yf
import json
import warnings
import time

# Terminal ko clean rakhne ke liye warnings hide ki hain
warnings.filterwarnings('ignore')

def calculate_rsi(series, period=14):
    delta = series.diff()
    gain = (delta.where(delta > 0, 0)).rolling(window=period).mean()
    loss = (-delta.where(delta < 0, 0)).rolling(window=period).mean()
    rs = gain / loss
    return 100 - (100 / (1 + rs))
import xgboost as xgb
import joblib
import yfinance as yf
import json
import warnings

# Terminal ko clean rakhne ke liye warnings hide ki hain
warnings.filterwarnings('ignore')

class HedgeFundPredictor:
    def __init__(self, stage1_path, stage2_path):
        # --- Load Models ---
        self.stage1_model = joblib.load(stage1_path)
        self.stage2_model = joblib.load(stage2_path)
        
        # --- The Clean Feature List (Strictly Stationary) ---
        self.features = [
            'Daily_Return', 'Ret_T_minus_1', 'Ret_T_minus_2', 'Ret_T_minus_3',
            'RSI_14', 'MACD_Pct', 'BB_Upper_Dist', 'BB_Lower_Dist', 
            'Dist_from_MA20', 'Dist_from_MA50', 'ATR_Pct', 
            'Rolling_Vol_20d', 'VaR_95', 'Max_Drawdown'
        ]

    def _calculate_live_features(self, df):
        # Calculate exactly the same features as build_features.py dynamically
        df['Daily_Return'] = df['Close'].pct_change()
        df['Ret_T_minus_1'] = df['Daily_Return'].shift(1)
        df['Ret_T_minus_2'] = df['Daily_Return'].shift(2)
        df['Ret_T_minus_3'] = df['Daily_Return'].shift(3)

        df['RSI_14'] = calculate_rsi(df['Close'])
        df['MACD'] = df['Close'].ewm(span=12).mean() - df['Close'].ewm(span=26).mean()
        
        bb_std = df['Close'].rolling(20).std()
        bb_mid = df['Close'].rolling(20).mean()
        df['BB_Upper_Dist'] = (df['Close'] - (bb_mid + (bb_std * 2))) / df['Close']
        df['BB_Lower_Dist'] = (df['Close'] - (bb_mid - (bb_std * 2))) / df['Close']
        
        ma_20 = df['Close'].rolling(20).mean()
        ma_50 = df['Close'].rolling(50).mean()
        df['Dist_from_MA20'] = (df['Close'] - ma_20) / ma_20
        df['Dist_from_MA50'] = (df['Close'] - ma_50) / ma_50
        
        high_low = df['High'] - df['Low']
        high_close = np.abs(df['High'] - df['Close'].shift(1))
        low_close = np.abs(df['Low'] - df['Close'].shift(1))
        df['ATR_14'] = pd.concat([high_low, high_close, low_close], axis=1).max(axis=1).rolling(14).mean()
        
        df['Rolling_Vol_20d'] = df['Daily_Return'].rolling(20).std()
        df['VaR_95'] = df['Daily_Return'].rolling(100).quantile(0.05)
        df['Max_Drawdown'] = (df['Close'] / df['Close'].rolling(252, min_periods=1).max()) - 1
        return df

    def fetch_fundamentals(self, ticker):
        """Live Fundamental Data Fetcher"""
        try:
            info = yf.Ticker(ticker).info
            return {
                "Sector": info.get('sector', 'Unknown'),
                "Industry": info.get('industry', 'Unknown'),
                "Trailing_EPS": round(info.get('trailingEps', 0.0), 2),
                "Forward_EPS": round(info.get('forwardEps', 0.0), 2),
                "PE_Ratio": round(info.get('trailingPE', 0.0), 2)
            }
        except Exception:
            return {"Sector": "API_Error", "Trailing_EPS": 0.0, "Forward_EPS": 0.0, "PE_Ratio": 0.0}

    def generate_final_signal(self, ticker):
        # --- Fetch Latest Data Dynamically ---
        stock_data = pd.DataFrame()
        for attempt in range(3):
            stock_data = yf.download(ticker, start="2024-01-01", progress=False)
            if not stock_data.empty:
                break
            time.sleep(1)
            
        if stock_data.empty:
            return {"error": f"Failed to download data for {ticker}. Check ticker spelling."}
            
        # Clean multi-index columns if present (yfinance modern bug)
        if isinstance(stock_data.columns, pd.MultiIndex):
            stock_data.columns = stock_data.columns.get_level_values(0)
            
        stock_data = stock_data.reset_index()
        
        # Drop trailing NaN rows caused by in-progress trading days (yfinance bug)
        stock_data = stock_data.dropna(subset=['Close']).reset_index(drop=True)
        
        if stock_data.empty:
            return {"error": f"No valid OHLCV rows returned for {ticker} after NaN cleanup."}
        
        # Compute all mathematical features in real-time
        stock_data = self._calculate_live_features(stock_data)
        
        # --- Live Market Truncation Logic ---
        # Always drop today's candle unconditionally — if the market is currently open,
        # the intraday data is incomplete and would bias all technical features.
        # We always analyse using the last FULLY CLOSED trading day.
        from datetime import datetime
        import pytz
        ist_tz = pytz.timezone('Asia/Kolkata')
        now_ist = datetime.now(ist_tz)
        today = now_ist.date()
        if 'Date' in stock_data.columns:
            last_row_date = stock_data['Date'].iloc[-1]
            if hasattr(last_row_date, 'tzinfo') and last_row_date.tzinfo is None:
                last_row_date = last_row_date.tz_localize('UTC')
            last_date_ist = last_row_date.tz_convert(ist_tz).date()
            if last_date_ist == today:
                # Drop today's partial/live candle regardless of time
                stock_data = stock_data.iloc[:-1].reset_index(drop=True)
        # ------------------------------------
        
        # Drop any rows still NaN after feature computation (warm-up rows)
        stock_data = stock_data.dropna(subset=['ATR_14', 'Rolling_Vol_20d', 'VaR_95', 'Max_Drawdown']).reset_index(drop=True)
        if stock_data.empty:
            return {"error": f"Insufficient history to compute all risk features for {ticker}."}
            
        latest_row = stock_data.iloc[-1:].copy()
        
        # --- STATIONARY DATA FIX: Convert Raw ₹ to Percentages ---
        latest_row['ATR_Pct'] = latest_row['ATR_14'] / latest_row['Close']
        latest_row['MACD_Pct'] = latest_row['MACD'] / latest_row['Close']
        
        # --- Base Variables ---
        # Predict using strictly the clean closed historical candle
        current_close = float(latest_row['Close'].values[0])
        
        atr_pct_raw = latest_row['ATR_Pct'].values[0]
        atr_pct = float(atr_pct_raw) if atr_pct_raw is not None and str(atr_pct_raw) != 'nan' else 0.0
        atr = current_close * atr_pct if atr_pct > 0 else 0.0  
        vol_raw = latest_row['Rolling_Vol_20d'].values[0]
        volatility = float(vol_raw) if vol_raw is not None and str(vol_raw) != 'nan' else 0.0
        
        # ==============================================================
        # CORE LOGIC 1: PARALLEL PREDICTIONS & PROBABILITY AMPLIFIER
        # ==============================================================
        X_features = latest_row[self.features]
        
        # Stage 1: Momentum estimate (Predicts raw return)
        raw_expected_return = float(self.stage1_model.predict(X_features)[0])
        
        # Stage 2: Classifier independently predicts Probability
        raw_bullish_prob = float(self.stage2_model.predict_proba(X_features)[0][1])
        
        # --- THE AMPLIFIER MATH ---
        # Fixes XGBoost's "Long Bias" clustering. Neutral point shifted to 51.5%
        # Amplifier raised from 3.5 → 4.0 for wider conviction spread
        TRUE_NEUTRAL = 0.515
        AMPLIFIER = 4.0
        
        calibrated_prob = 0.50 + ((raw_bullish_prob - TRUE_NEUTRAL) * AMPLIFIER)
        bullish_prob = float(np.clip(calibrated_prob, 0.05, 0.95)) # Cap between 5% and 95%
        
        # ==============================================================
        # CORE LOGIC 2: VOLATILITY SCALING (The Hedge Fund Math)
        # ==============================================================
        # 50% probability = 0 Conviction. 100% prob = +1.0 Conviction. 0% prob = -1.0 Conviction.
        conviction_score = (bullish_prob - 0.5) * 2.0
        
        # The user requested to strictly use the actual Stage 1 Regressor prediction for precision.
        smart_expected_return = raw_expected_return
        
        # ==============================================================
        # CORE LOGIC 3: MODULARIZED THRESHOLDS
        # ==============================================================
        is_bullish_trend = smart_expected_return > 0
        is_bearish_trend = smart_expected_return < 0

        # Double confirmation: Probability + Direction
        if bullish_prob >= 0.60 and is_bullish_trend:
            master_signal = "STRONG BUY"
        elif bullish_prob >= 0.52 and is_bullish_trend:
            master_signal = "BUY"
        elif bullish_prob <= 0.40 and is_bearish_trend:
            master_signal = "STRONG SELL"
        elif bullish_prob <= 0.48 and is_bearish_trend:
            master_signal = "SELL"
        else:
            master_signal = "HOLD"

        # ==============================================================
        # CORE LOGIC 4: STRICT OHLC CANDLESTICK GEOMETRY
        # ==============================================================
        pred_close = current_close * (1 + smart_expected_return)
        
        # Open partially absorbs the sentiment (20% gap)
        pred_open = current_close + ((pred_close - current_close) * 0.20)
        
        # Wicks (High/Low) are bounded by Average True Range (ATR)
        pred_high = max(pred_open, pred_close) + (atr * 0.3)
        pred_low  = min(pred_open, pred_close) - (atr * 0.3)
        
        # Logical Failsafe: Stock price cannot be negative
        pred_low = max(pred_low, 0.05)

        # --- Final Output Assembly ---
        fundamentals = self.fetch_fundamentals(ticker)
        
        return {
            "Ticker": ticker,
            "Date_of_Prediction": str(latest_row['Date'].dt.date.values[0]),
            "FINAL_MASTER_SIGNAL": master_signal,
            
            "Predicted_Next_Day_Prices": {
                "Current_Close": round(current_close, 2),
                "Predicted_Open": round(pred_open, 2),
                "Predicted_High": round(pred_high, 2),
                "Predicted_Low": round(pred_low, 2),
                "Predicted_Close": round(pred_close, 2),
                "Smart_Expected_Return_Pct": round(smart_expected_return * 100, 3)
            },
            
            "Risk_Parameters": {
                "VaR_95_Daily_Pct": round(float(latest_row['VaR_95'].values[0]) * 100, 2) if str(latest_row['VaR_95'].values[0]) != 'nan' else 0.0,
                "Max_Drawdown_Pct": round(float(latest_row['Max_Drawdown'].values[0]) * 100, 2) if str(latest_row['Max_Drawdown'].values[0]) != 'nan' else 0.0,
                "Volatility_20d": round(volatility, 4),
                "ATR_Absolute_Points": round(atr, 2),
                "RSI_14": round(float(latest_row['RSI_14'].values[0]), 2) if str(latest_row['RSI_14'].values[0]) != 'nan' else 50.0,
                "Calibrated_Confidence": f"{round(bullish_prob * 100, 1)}%"
            },
            
            "Earnings_Sector_Wise": fundamentals
        }

# ==============================================================
# TERMINAL EXECUTION LOOP
# ==============================================================
if __name__ == "__main__":
    # Ensure these point to your newly trained FLAWLESS models
    S1 = r"C:\Users\01roh\Downloads\hackathon\ml\eng2\models\engineer2\stage1_flawless_momentum.pkl" 
    S2 = r"C:\Users\01roh\Downloads\hackathon\ml\eng2\models\engineer2\stage2_flawless_classifier.pkl"
    
    try:
        engine = HedgeFundPredictor(S1, S2)
        print("\n=======================================================")
        print("🚀 QUANT INFERENCE ENGINE ONLINE (AMPLIFIER ACTIVE) 🚀")
        print("🌍 GLOBAL MODE: CAN PREDICT ANY STOCK IN THE WORLD 🌍")
        print("=======================================================")
        
        while True:
            ticker = input("\nEnter Ticker (e.g., RELIANCE.NS, AAPL, ZOMATO.NS) or 'q' to quit: ").strip().upper()
            if ticker == 'Q': 
                print("\nShutting down engine. Happy Trading!")
                break
                
            # Smart Ticker Fallback
            # Try predicting exactly what they typed first
            payload = engine.generate_final_signal(ticker)
            
            # If it failed, and there is no dot, assume they forgot the Indian extension '.NS' and retry
            if "error" in payload and "." not in ticker:
                print(f"[{ticker}] not found globally. Checking Indian Markets as [{ticker}.NS]...")
                ind_ticker = ticker + '.NS'
                payload_ind = engine.generate_final_signal(ind_ticker)
                
                if "error" not in payload_ind:
                    ticker = ind_ticker
                    payload = payload_ind
            
            print("\n" + json.dumps(payload, indent=4))
            
    except FileNotFoundError as e:
        print(f"\n[CRITICAL ERROR] Missing File: {e.filename}")