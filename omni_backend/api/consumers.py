import json
import asyncio
from channels.generic.websocket import AsyncWebsocketConsumer


class LiveFeedConsumer(AsyncWebsocketConsumer):
    """WebSocket consumer for real-time live feed updates."""
    
    async def connect(self):
        self.room_group_name = 'live_feed'
        
        # Join room group
        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )
        
        await self.accept()
        
        # Start sending periodic updates
        self.keep_running = True
        asyncio.create_task(self.send_periodic_updates())
    
    async def disconnect(self, close_code):
        self.keep_running = False
        await self.channel_layer.group_discard(
            self.room_group_name,
            self.channel_name
        )
    
    async def receive(self, text_data):
        """Handle incoming messages (e.g., entity subscriptions)."""
        data = json.loads(text_data)
        entity = data.get('entity', 'NVIDIA')
        
        # Acknowledge subscription
        await self.send(text_data=json.dumps({
            'type': 'subscription',
            'entity': entity,
            'status': 'subscribed'
        }))
    
    async def send_periodic_updates(self):
        """No synthetic data updates - only authentic connections pass through"""
        while self.keep_running:
            await asyncio.sleep(5)

    
    async def live_update(self, event):
        """Handle live_update messages from channel layer."""
        await self.send(text_data=json.dumps(event['data']))