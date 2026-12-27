> **Local market-feed upgrade:** [Setup, runtime limitations and verification](LOCAL_MARKET_UPGRADE.md). The root Next.js UI uses real DRF snapshots/WebSockets from a Redis-backed polling worker. Configured instrument count is not a guarantee of live data or model performance. The existing Vite frontend remains available.

<div align="center">
  <img src="https://via.placeholder.com/150x150?text=OMNI" alt="OMNI Terminal Logo" width="150" height="150" />
  <h1>OMNI Terminal</h1>
  <p><b>Institutional-Grade Alpha Generation & Alternative Data Financial Terminal</b></p>
  
  [![Python](https://img.shields.io/badge/Python-3.10+-blue.svg)](https://www.python.org)
  [![Django](https://img.shields.io/badge/Django-Backend-092E20.svg)](https://www.djangoproject.com/)
  [![React](https://img.shields.io/badge/React-Frontend-61DAFB.svg)](https://reactjs.org/)
  [![PyTorch](https://img.shields.io/badge/PyTorch-ML%20Engine-EE4C2C.svg)](https://pytorch.org/)
  [![XGBoost](https://img.shields.io/badge/XGBoost-Predictive%20Modelling-1785E0.svg)](https://xgboost.ai/)
</div>

<hr/>

## 🚀 Overview

**OMNI Terminal** is a next-generation, institutional-grade market analysis and financial data terminal built for extreme edge alpha generation. Designed as a modern alternative to legacy systems, OMNI integrates traditional financial metrics with cutting-edge alternative data streams sourced directly from Earth-observation satellites, natural language sentence transformers, and ensemble machine learning models.

The system fuses structural market data with unstructured real-world data to deliver actionable, deterministic trading signals (WMFCS).

## ✨ Key Features

### 📡 1. Geospatial Intelligence (ML Eng 1)
- **Sentinel-2 & YOLOv8 Integration**: Automatically fetches and processes satellite imagery for major corporate assets (e.g., TSMC fabs, Tesla Gigafactories, Reliance Refineries).
- **Supply Chain Telemetry**: Quantifies active machinery, new structural developments, and industrial activity to detect supply-chain anomalies before they hit quarterly earnings.

### 🧠 2. Predictive Modelling (ML Eng 2)
- **2-Stage XGBoost Pipeline**:
  - **Stage 1**: Momentum regressor predicting raw expected returns.
  - **Stage 2**: Bullish classifier determining probability direction.
- **FinBERT Sentiment Analysis**: Ingests live news feeds to process context-aware, financial sentiment scoring.
- **Risk Metrics**: Automatically computes VaR (Value at Risk), MAX Drawdown, Volatility (20d), and ATR (Average True Range).

### 📈 3. Unbreakable Data Pipelines
- **Live Market Feeds**: Integration with Yahoo Finance for standard OHLC data, pre-market/after-hours handling, and real-time news propagation.
- **Intraday Bias Protection**: The prediction pipeline unconditionally drops incomplete intraday candles, enforcing inference strictly on completed daily closes.
- **Graceful Fallbacks**: Intelligent fallback mechanisms trigger localized prediction anchoring if upstream APIs or external models ungracefully detach.

### 🖥️ 4. High-Performance Dashboard
- **Glassmorphism & Dark Mode**: A stunning, hardware-accelerated dashboard featuring dynamic animations, interactive charting, and real-time DOM hydration.
- **Unified Risk Parameter UI**: Visualizes the Weighted Multi-Factor Composite Score (WMFCS) — blending XGBoost, FinBERT, insider signal netting, fundamental anchoring, and geospatial momentum into a single 5-tier recommendation.

---

## 🏗️ Architecture Stack

* **Frontend**: React, TypeScript, Next.js / Vite, TailwindCSS (glassmorphism design system)
* **Backend Framework**: Django, Django REST Framework, Uvicorn / Daphne (Asynchronous routing)
* **Machine Learning Pipelines**: PyTorch, Scikit-Learn, XGBoost, Transformers (HuggingFace FinBERT), Ultralytics (YOLOv8)
* **Data Sources**: yfinance, custom satellite APIs

---

## 🚀 Getting Started

### Prerequisites
* Python 3.10+
* Node.js v18+ 
* Optional but recommended: CUDA-capable GPU for YOLO and Transformer execution.

### Installation

1. **Clone the Repository**
   ```bash
   git clone https://github.com/yourusername/omni-terminal.git
   cd omni-terminal
   ```

2. **Setup Backend & ML Services**
   ```bash
   # Create a virtual environment
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate

   # Install requirements
   pip install -r omni_backend/requirements.txt
   ```

   **Important:** Before running OMNI, download **Keshav's custom-trained FinBERT model** and place it in the expected local model path used by the ML service.

3. **Setup Frontend**
   ```bash
   cd frontend
   npm install
   ```

### Running the Ecosystem

OMNI relies on multiple specialized micro-services. For ease of use, a startup wrapper script is provided:

```bash
# From the root directory:
python run_omni.py
```
*Alternatively, you can run the services individually:*
- **Django Core**: `cd omni_backend && python manage.py runserver`
- **ML Geospatial**: `uvicorn ml.eng1.scan_location:app --port 8001`
- **ML Predictions**: `uvicorn ml.eng2.app.main:app --port 8002`
- **Frontend Development**: `cd frontend && npm run dev`

---

## 🧪 System Mechanics: WMFCS
The **Weighted Multi-Factor Composite Score** is the heartbeat of OMNI's signal generation, fusing 7 independent signals into a deterministic recommendation:

### Scoring Components (Weights)
- **30% - FinBERT Sentiment**: Real-time market narrative derived from live news feeds.
- **30% - XGBoost Prediction**: Quantitative momentum & multi-stage classification.
- **15% - Price Trend (1-Month)**: Absolute technical continuation vectors.
- **10% - Insider Activity**: Smart-money netting (buys vs. sells).
- **05% - Fundamentals**: Value anchoring (P/E, Growth, EPS).
- **05% - VIX Regime**: Macro environment fear/greed adjustment.
- **05% - Geospatial Momentum**: Physical world telemetry confirmation via YOLOv8.

### 5-Tier Recommendation Thresholds
The composite score (`-1.0` to `+1.0`) is mapped to the following institutional labels:
| Score Range | Recommendation | Actionable Logic |
|:---|:---|:---|
| **≥ +0.40** | **STRONG BUY** | Unanimous multi-factor convergence. |
| **≥ +0.15** | **BUY** | Bullish momentum with positive sentiment backing. |
| **-0.15 to +0.15** | **HOLD** | Sideways consolidation or conflicting signals. |
| **< -0.15** | **SELL** | Bearish technicals or decaying sentiment. |
| **≤ -0.40** | **STRONG SELL** | Aggressive institutional distribution detected. |


---
## 🛡️ License
MIT License.

*Disclaimer: OMNI Terminal is an experimental project. Predictions, signals, and generated intelligence are for informational purposes only and do not constitute financial advice.*
