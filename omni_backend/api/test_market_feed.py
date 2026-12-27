from datetime import datetime, timezone

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from channels.testing import WebsocketCommunicator
from django.core.cache import cache
from django.core.management import call_command
from django.test import SimpleTestCase, override_settings
from unittest.mock import patch

from api.market_feed import GROUP, catalog, parse_symbols, refresh, yahoo_bars
from core.asgi import application

MEMORY = {
    "default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache", "LOCATION": "market-test"}
}
CHANNELS = {"default": {"BACKEND": "channels.layers.InMemoryChannelLayer"}}


@override_settings(CACHES=MEMORY, CHANNEL_LAYERS=CHANNELS, OMNI_IN_MEMORY=True)
class MarketFeedTests(SimpleTestCase):
    def setUp(self):
        cache.clear()
        self.symbol = parse_symbols(None)[0]

    def provider(self, symbols):
        return {self.symbol: {"price": 123.45, "volume": 10.0,
                              "source_timestamp": datetime.now(timezone.utc).isoformat(),
                              "source": "test_fixture"}}

    def test_catalog_unique(self):
        symbols = [row["symbol"] for row in catalog()]
        self.assertGreaterEqual(len(symbols), 50)
        self.assertEqual(len(symbols), len(set(symbols)))
        response = self.client.get("/api/streams/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["configured_count"], len(symbols))

    def test_cache_miss_reports_unavailable(self):
        response = self.client.get("/api/quotes/")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["available_count"], 0)
        self.assertTrue(all(q["price"] is None and q["status"] == "unavailable" for q in data["quotes"]))

    def test_refresh_rest_and_stale(self):
        refresh(self.provider)
        response = self.client.get("/api/quotes/", {"symbols": self.symbol})
        data = response.json()
        self.assertEqual(data["selected_count"], 1)
        self.assertEqual(data["fresh_count"], 1)
        self.assertEqual(data["quotes"][0]["price"], 123.45)
        original_stamp = data["quotes"][0]["source_timestamp"]
        refresh(lambda _: {})
        quote = self.client.get("/api/quotes/", {"symbols": self.symbol}).json()["quotes"][0]
        self.assertEqual(quote["status"], "stale")
        self.assertEqual(quote["source_timestamp"], original_stamp)

    def test_yahoo_batch_parser_preserves_timestamp(self):
        import pandas as pd
        bars = pd.DataFrame(
            {(self.symbol, "Close"): [120.0, 122.0], (self.symbol, "Volume"): [1, 2]},
            index=pd.date_range("2026-01-02T04:00:00Z", periods=2, freq="min"),
        )
        with patch("yfinance.download", return_value=bars):
            result = yahoo_bars([self.symbol])
        quote = result[self.symbol]
        self.assertEqual(quote["price"], 122.0)
        self.assertEqual(quote["volume"], 2.0)
        self.assertEqual(quote["source_timestamp"], "2026-01-02T04:01:00+00:00")

    def test_bad_symbol(self):
        self.assertEqual(self.client.get("/api/quotes/", {"symbols": "NOT-A-STREAM"}).status_code, 400)

    def test_cache_failure_is_reported(self):
        with patch("api.market_views.snapshot", side_effect=ConnectionError):
            self.assertEqual(self.client.get("/api/quotes/").status_code, 503)

    def test_worker_once(self):
        from api import market_feed
        with patch("api.management.commands.refresh_market.refresh", side_effect=lambda: market_feed.refresh(self.provider)):
            call_command("refresh_market", once=True)
        self.assertEqual(self.client.get("/api/quotes/").json()["available_count"], 1)

    def test_websocket_subscription_and_worker_broadcast(self):
        symbol = self.symbol

        async def scenario():
            socket = WebsocketCommunicator(application, "/ws/live/")
            connected, _ = await socket.connect()
            self.assertTrue(connected)
            initial = await socket.receive_json_from()
            self.assertEqual(initial["type"], "quotes")
            await socket.send_json_to({"type": "subscribe", "symbols": [symbol]})
            sub = await socket.receive_json_from()
            self.assertEqual(sub["selected_count"], 1)
            await socket.send_json_to({"type": "subscribe", "symbols": ["NOPE"]})
            self.assertEqual((await socket.receive_json_from())["type"], "error")
            from asgiref.sync import sync_to_async
            await sync_to_async(refresh, thread_sensitive=False)(self.provider)
            await get_channel_layer().group_send(GROUP, {"type": "market.refresh"})
            event = await socket.receive_json_from()
            self.assertEqual(event["quotes"][0]["price"], 123.45)
            await socket.disconnect()

        async_to_sync(scenario)()
