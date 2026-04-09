"""Tests for the sentiment analysis service."""
import pytest
from unittest.mock import patch, MagicMock
from app.services.sentiment import (
    calculate_composite_sentiment,
    _fetch_reddit_posts,
    _fetch_news_articles,
    get_sia,
)


class TestGetSia:
    def test_returns_sia_instance(self):
        sia = get_sia()
        assert sia is not None

    def test_singleton_pattern(self):
        sia1 = get_sia()
        sia2 = get_sia()
        assert sia1 is sia2


class TestFetchRedditPosts:
    def test_returns_mock_when_placeholder_id(self, mock_settings):
        """Should return synthetic posts when reddit_client_id is placeholder."""
        result = _fetch_reddit_posts("TCS", mock_settings)
        assert isinstance(result, list)
        assert len(result) == 2
        assert "TCS" in result[0]

    def test_handles_praw_exception(self, mock_settings_with_real_keys):
        """Should return empty list on any PRAW exception."""
        with patch("praw.Reddit") as mock_reddit:
            mock_reddit.return_value.subreddit.side_effect = Exception("Connection refused")
            result = _fetch_reddit_posts("TCS", mock_settings_with_real_keys)
            assert result == []


class TestFetchNewsArticles:
    def test_returns_mock_when_placeholder_key(self, mock_settings):
        """Should return synthetic articles when news_api_key is placeholder."""
        result = _fetch_news_articles("Reliance", mock_settings)
        assert isinstance(result, list)
        assert len(result) == 2
        assert "Reliance" in result[0]

    def test_handles_http_exception(self, mock_settings_with_real_keys):
        """Should return empty list on HTTP failure."""
        with patch("httpx.get") as mock_get:
            mock_get.side_effect = Exception("Network error")
            result = _fetch_news_articles("HDFC", mock_settings_with_real_keys)
            assert result == []


class TestCalculateCompositeSentiment:
    def test_returns_float_and_count_tuple(self, mock_settings):
        with patch("app.services.sentiment.get_settings", return_value=mock_settings):
            score, count = calculate_composite_sentiment("TCS")
            assert isinstance(score, float)
            assert isinstance(count, int)
            assert -1.0 <= score <= 1.0

    def test_score_in_valid_range(self, mock_settings):
        with patch("app.services.sentiment.get_settings", return_value=mock_settings):
            score, count = calculate_composite_sentiment("INFY")
            assert -1.0 <= score <= 1.0
            assert count > 0

    def test_returns_zero_when_no_data(self, mock_settings):
        with patch("app.services.sentiment.get_settings", return_value=mock_settings):
            with patch("app.services.sentiment._fetch_reddit_posts", return_value=[]):
                with patch("app.services.sentiment._fetch_news_articles", return_value=[]):
                    score, count = calculate_composite_sentiment("UNKNOWNSTOCK")
                    assert score == 0.0
                    assert count == 0
