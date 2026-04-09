"""Tests for the LLM synthesis service."""
import pytest
from unittest.mock import patch, MagicMock
from app.services.llm import generate_ai_summary
from app.services.fundamentals import Fundamentals
from app.models.schemas import AISummary, LiveFeedItem


@pytest.fixture
def sample_fund_data():
    return Fundamentals(
        pe_ratio=25.0,
        short_ratio=0.03,
        revenue_growth=0.12,
        vix=16.0,
    )


@pytest.fixture
def sample_insider_signals():
    return [
        LiveFeedItem(
            source="SEBI Filing",
            timestamp="2026-04-03T00:00:00+00:00",
            message="Director purchased ₹2Cr of RELIANCE stock.",
            severity="positive",
        )
    ]


class TestGenerateAISummaryFallback:
    """Tests using the fallback template (no Groq key configured)."""

    def test_returns_ai_summary_object(self, sample_fund_data, sample_insider_signals):
        with patch("app.services.llm._get_groq_client", return_value=None):
            result = generate_ai_summary(
                "RELIANCE", 0.65, sample_insider_signals, 0.72, sample_fund_data, 0.8
            )
        assert isinstance(result, AISummary)

    def test_fallback_recommendation_buy_when_high_prob(self, sample_fund_data, sample_insider_signals):
        with patch("app.services.llm._get_groq_client", return_value=None):
            result = generate_ai_summary(
                "TCS", 0.7, sample_insider_signals, 0.75, sample_fund_data, 0.9
            )
        assert result.recommendation == "BUY"

    def test_fallback_recommendation_sell_when_low_prob(self, sample_fund_data, sample_insider_signals):
        with patch("app.services.llm._get_groq_client", return_value=None):
            result = generate_ai_summary(
                "PAYTM", -0.3, sample_insider_signals, 0.25, sample_fund_data, 0.2
            )
        assert result.recommendation == "SELL"

    def test_fallback_recommendation_hold_when_neutral(self, sample_fund_data, sample_insider_signals):
        with patch("app.services.llm._get_groq_client", return_value=None):
            result = generate_ai_summary(
                "INFY", 0.1, sample_insider_signals, 0.50, sample_fund_data, 0.5
            )
        assert result.recommendation == "HOLD"

    def test_fallback_text_contains_entity(self, sample_fund_data, sample_insider_signals):
        with patch("app.services.llm._get_groq_client", return_value=None):
            result = generate_ai_summary(
                "ZOMATO", 0.2, sample_insider_signals, 0.55, sample_fund_data, 0.6
            )
        assert "ZOMATO" in result.text

    def test_confidence_is_numeric(self, sample_fund_data, sample_insider_signals):
        with patch("app.services.llm._get_groq_client", return_value=None):
            result = generate_ai_summary(
                "HDFC", 0.5, sample_insider_signals, 0.60, sample_fund_data, 0.7
            )
        assert isinstance(result.confidence, float)
        assert 0.0 <= result.confidence <= 10.0


class TestGenerateAISummaryGroq:
    """Tests that exercise the actual Groq code path (mocked client)."""

    def test_groq_success_returns_summary(self, sample_fund_data, sample_insider_signals):
        mock_client = MagicMock()
        mock_resp = MagicMock()
        mock_resp.choices[0].message.content = (
            '{"text": "TCS looks strong.", "recommendation": "BUY", "confidence": 8.5, "keyCatalyst": "Insider buying"}'
        )
        mock_client.chat.completions.create.return_value = mock_resp

        with patch("app.services.llm._get_groq_client", return_value=mock_client):
            result = generate_ai_summary(
                "TCS", 0.8, sample_insider_signals, 0.80, sample_fund_data, 0.9
            )
        assert result.recommendation == "BUY"
        assert result.confidence == 8.5

    def test_groq_failure_falls_back_gracefully(self, sample_fund_data, sample_insider_signals):
        mock_client = MagicMock()
        mock_client.chat.completions.create.side_effect = Exception("Rate limit exceeded")

        with patch("app.services.llm._get_groq_client", return_value=mock_client):
            result = generate_ai_summary(
                "WIPRO", 0.4, sample_insider_signals, 0.40, sample_fund_data, 0.4
            )
        # Should not raise; should return a fallback AISummary
        assert isinstance(result, AISummary)
