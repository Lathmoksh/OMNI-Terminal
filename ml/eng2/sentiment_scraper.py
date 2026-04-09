import os
import yfinance as yf
import pandas as pd
from transformers import pipeline

# Path to the fine-tuned FinBERT model 'keshav'
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "models", "engineer2", "keshav")

print(f"Loading FinBERT model from: {MODEL_PATH}")
try:
    sentiment_pipeline = pipeline("text-classification", model=MODEL_PATH, tokenizer=MODEL_PATH)
    print("✅ Model loaded successfully.\n")
except Exception as e:
    print(f"❌ Failed to load model: {e}")
    sentiment_pipeline = None

def get_stock_news(ticker: str) -> list:
    """Scrapes latest news for a given stock ticker using yfinance."""
    print(f"📰 Fetching news for ticker: {ticker}...")
    try:
        stock = yf.Ticker(ticker)
        news_items = stock.news
        if not news_items:
            print("No news found.")
            return []
        
        articles = []
        for item in news_items:
            title = item.get("title", "")
            publisher = item.get("publisher", "")
            link = item.get("link", "")
            if title:
                articles.append({
                    "title": title,
                    "publisher": publisher,
                    "link": link
                })
        return articles
    except Exception as e:
        print(f"❌ Error fetching news: {e}")
        return []

def analyze_sentiment(articles: list) -> pd.DataFrame:
    """Runs the news titles through the FinBERT model to get sentiment."""
    if not sentiment_pipeline:
        print("Model is not loaded. Cannot perform sentiment analysis.")
        return pd.DataFrame()
        
    results = []
    
    for article in articles:
        # Predict sentiment of the title
        try:
            # FinBERT models typically output labels like 'Positive', 'Negative', 'Neutral'
            prediction = sentiment_pipeline(article["title"])[0]
            label = prediction['label']
            score = prediction['score']
            
            results.append({
                "Title": article["title"],
                "Publisher": article["publisher"],
                "Sentiment": label,
                "Confidence": score,
                "Link": article["link"]
            })
        except Exception as e:
             print(f"Error analyzing article '{article['title']}': {e}")
             
    df = pd.DataFrame(results)
    return df

def aggregate_sentiment(df: pd.DataFrame):
    """Calculates an overall sentiment score for the stock based on current news."""
    if df.empty:
        return {"Overall Sentiment": "Neutral", "Net Score": 0.0, "Articles Processed": 0}
        
    score_mapping = {
        "positive": 1.0,
        "neutral": 0.0,
        "negative": -1.0,
        # Sometimes models use capital letters, so map strictly to lower
    }
    
    total_score = 0
    for _, row in df.iterrows():
        label = str(row['Sentiment']).lower()
        multiplier = score_mapping.get(label, 0.0)
        total_score += (multiplier * row['Confidence'])
        
    avg_score = total_score / len(df)
    
    if avg_score > 0.15:
        overall = "Bullish"
    elif avg_score < -0.15:
        overall = "Bearish"
    else:
        overall = "Neutral"
        
    return {
        "Overall Sentiment": overall, 
        "Net Score": round(avg_score, 3), 
        "Articles Processed": len(df)
    }

if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description="Scrape stock news and analyze sentiment.")
    parser.add_argument("ticker", type=str, nargs="?", default="RELIANCE.NS", help="Stock Ticker (e.g., RELIANCE.NS)")
    args = parser.parse_args()
    
    ticker = args.ticker
    news = get_stock_news(ticker)
    
    if news:
        df_results = analyze_sentiment(news)
        if not df_results.empty:
            print("\n" + "="*80)
            print(f"  NEWS SENTIMENT ANALYSIS FOR {ticker}")
            print("="*80)
            
            # Print table
            pd.set_option('display.max_colwidth', 60)
            print(df_results[['Sentiment', 'Confidence', 'Title']])
            
            print("\n" + "-"*80)
            summary = aggregate_sentiment(df_results)
            print(f"✅ OVERALL CONSENSUS: {summary['Overall Sentiment']} (Score: {summary['Net Score']})")
            print(f"📚 Based on {summary['Articles Processed']} recent articles.")
            print("-"*80 + "\n")
