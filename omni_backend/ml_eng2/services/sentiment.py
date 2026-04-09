import asyncio
import httpx
import praw
import structlog
from datetime import datetime, timedelta, timezone
from app.core.config import get_settings

logger = structlog.get_logger()

# Global singleton to keep CPU scoring fast
_sia = None

def get_sia():
    global _sia
    if _sia is None:
        from nltk.sentiment.vader import SentimentIntensityAnalyzer
        import nltk
        try:
            _sia = SentimentIntensityAnalyzer()
        except LookupError:
            nltk.download('vader_lexicon')
            _sia = SentimentIntensityAnalyzer()
    return _sia


def _fetch_reddit_posts(entity_name: str, config) -> list[str]:
    """Fetch recent top posts mentioning the entity on Reddit."""
    if config.reddit_client_id == "placeholder_id":
        logger.warning("mocking_reddit", entity=entity_name)
        return [f"{entity_name} is looking incredibly strong this quarter.", f"I'm worried about {entity_name} missing earnings."]
        
    try:
        reddit = praw.Reddit(
            client_id=config.reddit_client_id,
            client_secret=config.reddit_client_secret,
            user_agent=config.reddit_user_agent,
            check_for_async=False
        )
        # Search r/all or specific subs (stocks, wallstreetbets)
        subreddit = reddit.subreddit("all")
        posts = []
        for submission in subreddit.search(entity_name, sort="new", time_filter="week", limit=50):
            posts.append(submission.title + " " + (submission.selftext or ""))
        return posts
    except Exception as exc:
        logger.error("reddit_fetch_failed", error=str(exc))
        return []

def _fetch_news_articles(entity_name: str, config) -> list[str]:
    """Fetch recent news headlines mentioning the entity."""
    if config.news_api_key == "placeholder_news":
        logger.warning("mocking_news", entity=entity_name)
        return [f"{entity_name} announces revolutionary new product structure.", f"{entity_name} faces supply chain headwinds."]
        
    try:
        from_date = (datetime.now(timezone.utc) - timedelta(days=config.search_lookback_days)).strftime("%Y-%m-%d")
        url = f"https://newsapi.org/v2/everything?q={entity_name}&from={from_date}&sortBy=publishedAt&apiKey={config.news_api_key}&language=en"
        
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
        logger.error("news_fetch_failed", error=str(exc))
        return []

def calculate_composite_sentiment(entity_name: str) -> tuple[float, int]:
    """
    Scrape Reddit + News, run NLTK VADER on CPU, return (score, num_sources).
    Score is squashed from [-1, 1] space.
    """
    config = get_settings()
    
    # In a prod setup you might asyncio.gather these (requires async praw wrapper),
    # but for typical sync python thread pools this is okay or handled by orchestrator
    reddit_texts = _fetch_reddit_posts(entity_name, config)
    news_texts = _fetch_news_articles(entity_name, config)
    
    all_texts = reddit_texts + news_texts
    if not all_texts:
        logger.warning("no_sentiment_data", entity=entity_name)
        return 0.0, 0
        
    sia = get_sia()
    compound_scores = []
    
    for text in all_texts:
        # returns dict with 'neg', 'neu', 'pos', 'compound'
        score = sia.polarity_scores(text)["compound"]
        compound_scores.append(score)
        
    avg_score = sum(compound_scores) / len(compound_scores)
    logger.info("sentiment_calculated", entity=entity_name, score=avg_score, count=len(compound_scores))
    
    return avg_score, len(compound_scores)
