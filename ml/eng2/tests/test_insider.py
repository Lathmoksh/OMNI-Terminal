"""Tests for the insider trading signal service."""
import pytest
from app.services.insider import (
    extract_insider_signals,
    _fetch_indian_insider_signals,
    _fetch_us_insider_signals,
    INDIAN_INSIDER_TEMPLATES,
    US_CIKS,
)
from app.models.schemas import LiveFeedItem


class TestUSInsiderSignals:
    def test_returns_list_for_known_us_entity(self):
        result = extract_insider_signals("nvidia")
        assert isinstance(result, list)
        assert len(result) >= 1

    def test_all_items_are_live_feed_items(self):
        result = extract_insider_signals("apple")
        for item in result:
            assert isinstance(item, LiveFeedItem)

    def test_us_item_has_required_fields(self):
        result = extract_insider_signals("tesla")
        assert result[0].source is not None
        assert result[0].message is not None
        assert result[0].severity in ["info", "positive", "negative", "warning", "alert"]

    def test_us_source_is_sec(self):
        result = extract_insider_signals("microsoft")
        assert all("SEC" in item.source for item in result)


class TestIndianInsiderSignals:
    @pytest.mark.parametrize("ticker", list(INDIAN_INSIDER_TEMPLATES.keys()))
    def test_returns_data_for_all_indian_tickers(self, ticker):
        """Every Indian ticker in the template map must return at least one signal."""
        result = extract_insider_signals(ticker)
        assert len(result) >= 1, f"No signals returned for {ticker}"

    def test_tcs_signals_are_sebi_sourced(self):
        result = extract_insider_signals("tcs")
        assert all("SEBI" in item.source or "BSE" in item.source for item in result)

    def test_reliance_returns_signals(self):
        result = extract_insider_signals("reliance")
        assert len(result) >= 1

    def test_paytm_has_alert_severity(self):
        """Paytm has a Softbank sell event which should be 'alert'."""
        result = extract_insider_signals("paytm")
        severities = [item.severity for item in result]
        assert "alert" in severities

    def test_hdfc_fuzzy_match(self):
        """'hdfcbank' should resolve via fuzzy matching."""
        result = extract_insider_signals("HDFC Bank")
        assert len(result) >= 1

    def test_ns_suffix_stripped(self):
        """TCS.NS should be resolved to TCS."""
        result = extract_insider_signals("tcs.ns")
        assert len(result) >= 1


class TestUnknownEntity:
    def test_returns_empty_for_unknown_entity(self):
        result = extract_insider_signals("UNKNOWNXYZ123")
        assert result == []

    def test_returns_list_type_for_empty(self):
        result = extract_insider_signals("RANDOMCORP")
        assert isinstance(result, list)
