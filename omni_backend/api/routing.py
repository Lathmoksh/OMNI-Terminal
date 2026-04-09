from django.urls import path
from . import consumers

websocket_urlpatterns = [
    path('ws/live/', consumers.LiveFeedConsumer.as_asgi()),
]