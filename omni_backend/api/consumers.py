"""WebSocket delivery of the worker's shared cached market snapshots."""
from asgiref.sync import sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from .market_feed import GROUP, parse_symbols, snapshot


class LiveFeedConsumer(AsyncJsonWebsocketConsumer):
    async def connect(self):
        self.symbols = parse_symbols(None)
        await self.accept()
        await self.channel_layer.group_add(GROUP, self.channel_name)
        await self.send_snapshot()

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(GROUP, self.channel_name)

    async def receive_json(self, content, **kwargs):
        try:
            if not isinstance(content, dict) or content.get("type") != "subscribe":
                raise ValueError("send {'type': 'subscribe', 'symbols': [...]}")
            self.symbols = parse_symbols(content.get("symbols"))
        except ValueError as exc:
            await self.send_json({"type": "error", "error": str(exc)})
            return
        await self.send_snapshot()

    async def send_snapshot(self):
        try:
            payload = await sync_to_async(snapshot, thread_sensitive=False)(self.symbols)
            await self.send_json({"type": "quotes", **payload})
        except Exception:
            await self.send_json({"type": "error", "error": "market cache unavailable"})

    async def market_refresh(self, event):
        await self.send_snapshot()
