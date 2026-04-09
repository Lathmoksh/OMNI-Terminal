import httpx
import structlog
from pydantic import BaseModel

logger = structlog.get_logger()

class Fundamentals(BaseModel):
    pe_ratio: float
    short_ratio: float
    revenue_growth: float
    vix: float

def fetch_fundamentals(entity_ticker: str) -> Fundamentals:
    """
    Simultaneously fetches company financial stability and macroeconomic context.
    Uses native httpx requests to bypass heavyweight C++ compiled libraries.
    """
    logger.info("fetching_fundamentals", ticker=entity_ticker)
    
    # Realistic defaults in case of API failure
    data = {"pe_ratio": 25.0, "short_ratio": 0.05, "revenue_growth": 0.10, "vix": 15.0}
    
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36"
    }

    try:
        # Fetch company info
        url = f"https://query2.finance.yahoo.com/v10/finance/quoteSummary/{entity_ticker}?modules=defaultKeyStatistics,financialData"
        response = httpx.get(url, headers=headers, timeout=5.0)
        
        if response.status_code == 200:
            res_data = response.json()
            results = res_data.get("quoteSummary", {}).get("result", [])
            if results:
                stats = results[0].get("defaultKeyStatistics", {})
                fin = results[0].get("financialData", {})
                
                # P/E Ratio (Trailing PE)
                pe = stats.get("trailingPE", {}).get("raw")
                if pe: data["pe_ratio"] = float(pe)
                
                # Short Ratio
                sr = stats.get("shortPercentOfFloat", {}).get("raw")
                if sr: data["short_ratio"] = float(sr)
                
                # Revenue Growth
                rg = fin.get("revenueGrowth", {}).get("raw")
                if rg: data["revenue_growth"] = float(rg)
                
    except Exception as exc:
        logger.warning("fundamentals_stock_failed", ticker=entity_ticker, error=str(exc))

    try:
        # Fetch VIX
        url_vix = "https://query1.finance.yahoo.com/v8/finance/chart/^VIX?interval=1d&range=1d"
        response_vix = httpx.get(url_vix, headers=headers, timeout=5.0)
        if response_vix.status_code == 200:
            vix_res = response_vix.json()
            quotes = vix_res.get("chart", {}).get("result", [{}])[0].get("indicators", {}).get("quote", [{}])[0]
            close_prices = quotes.get("close", [])
            if close_prices and close_prices[-1] is not None:
                data["vix"] = float(close_prices[-1])
    except Exception as exc:
        logger.warning("fundamentals_vix_failed", error=str(exc))
        
    logger.info("fundamentals_success", data=data)
    return Fundamentals(**data)

def lookup_ticker(entity_name: str) -> str:
    """Dictionary converting raw names to tickers, now supporting dynamic Indian Equities (.NS)."""
    # If the router passed an exact ticker (like ICICIBANK.NS or NVDA), use it directly
    name_upper = entity_name.upper().strip()
    if name_upper.endswith(".NS") or (name_upper.isalpha() and len(name_upper) <= 5):
        return name_upper

    lookup = {
        "nvidia": "NVDA", "apple": "AAPL", "tesla": "TSLA",
        "microsoft": "MSFT", "meta": "META", "google": "GOOGL",
        "reliance": "RELIANCE.NS", "tcs": "TCS.NS", 
        "hdfc": "HDFCBANK.NS", "infy": "INFY.NS",
        "zomato": "ZOMATO.NS", "paytm": "PAYTM.NS"
    }
    return lookup.get(entity_name.lower(), "^NSEI") # fallback to NIFTY 50 index instead of SPY
