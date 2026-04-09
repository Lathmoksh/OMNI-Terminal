import pytest
from unittest.mock import patch, MagicMock
from dataclasses import dataclass


@dataclass
class _MockSettings:
    """Minimal settings object used in unit tests."""
    reddit_client_id: str = "placeholder_id"
    reddit_client_secret: str = "placeholder_secret"
    reddit_user_agent: str = "omni/test"
    news_api_key: str = "placeholder_news"
    groq_api_key: str = "placeholder_groq"
    search_lookback_days: int = 7


@dataclass
class _MockSettingsReal:
    """Simulates settings with real (non-placeholder) keys to exercise live code paths."""
    reddit_client_id: str = "real_client_id"
    reddit_client_secret: str = "real_client_secret"
    reddit_user_agent: str = "omni/test"
    news_api_key: str = "real_news_key"
    groq_api_key: str = "real_groq_key"
    search_lookback_days: int = 7


@pytest.fixture
def mock_settings():
    return _MockSettings()


@pytest.fixture
def mock_settings_with_real_keys():
    return _MockSettingsReal()


@pytest.fixture(autouse=True)
def inject_test_env(monkeypatch):
    """Ensure tests run perfectly even if no .env exists on the developer's machine."""
    monkeypatch.setenv("REDDIT_CLIENT_ID", "test-client")
    monkeypatch.setenv("REDDIT_CLIENT_SECRET", "test-secret")
    monkeypatch.setenv("NEWS_API_KEY", "test-news")
    monkeypatch.setenv("GROQ_API_KEY", "test-groq")

    from app.core.config import get_settings
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


@pytest.fixture
def mock_sentiment():
    with patch("app.services.sentiment.calculate_composite_sentiment") as mock:
        mock.return_value = (0.65, 120)
        yield mock


@pytest.fixture
def mock_insider():
    with patch("app.services.insider.extract_insider_signals") as mock:
        from app.models.schemas import LiveFeedItem
        mock.return_value = [
            LiveFeedItem(
                source="SEBI Filing",
                severity="positive",
                message="Director purchased ₹2Cr stock.",
                timestamp="2026-04-03T00:00:00Z"
            )
        ]
        yield mock


@pytest.fixture
def mock_llm():
    with patch("app.services.llm.generate_ai_summary") as mock:
        from app.models.schemas import AISummary
        mock.return_value = AISummary(
            text="Mock generative testing summary.",
            recommendation="BUY",
            confidence=8.0,
            keyCatalyst="Mock earnings beat."
        )
        yield mock


@pytest.fixture(autouse=True)
def mock_fund():
    with patch("app.services.fundamentals.fetch_fundamentals") as mock:
        from app.services.fundamentals import Fundamentals
        mock.return_value = Fundamentals(pe_ratio=25.0, short_ratio=0.05, revenue_growth=0.10, vix=15.0)
        yield mock
