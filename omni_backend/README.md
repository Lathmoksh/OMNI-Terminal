# OMNI Terminal - Django Backend

A professional intelligence dashboard built with Django, featuring real-time data aggregation from ML services, financial APIs, and satellite imagery.

## Quick Start

```bash
# Install dependencies
pip install -r requirements.txt

# Set up environment
cp .env.example .env
# Edit .env with your settings

# Run migrations
python manage.py migrate

# Start the server
python manage.py runserver
```

For WebSocket support (real-time updates):
```bash
daphne core.asgi:application
```

## Architecture

```
omni_backend/
├── core/              # Django project settings
│   ├── settings.py    # Configuration
│   ├── urls.py        # URL routing
│   └── asgi.py        # WebSocket support
├── api/               # REST API app
│   ├── views.py       # API endpoints
│   ├── services.py    # Business logic
│   ├── consumers.py   # WebSocket handlers
│   └── routing.py     # WebSocket routes
└── omni/              # Frontend app
    ├── templates/     # HTML templates
    └── static/        # CSS & JavaScript
```

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/health/` | GET | Health check |
| `/api/search/` | GET | Search suggestions |
| `/api/entity/<name>/` | GET | Full entity data |
| `/ws/live/` | WebSocket | Real-time updates |

## Features

- 🛰️ **Satellite Intelligence** - Real-time geospatial analysis
- 📊 **Financial Data** - Stock prices, market cap, insider trading
- 🤖 **ML Predictions** - Earnings beat probability, price targets
- 💬 **Sentiment Analysis** - News & social media sentiment
- 🔗 **Knowledge Graph** - Entity relationships
- ⚡ **Real-time Updates** - WebSocket live feed

## ML Service Integration

The backend integrates with two ML services:
- **ML Eng 1** (port 8001): Geospatial & Vision
- **ML Eng 2** (port 8002): Text & Predictions

## Demo

Visit `http://localhost:8000` after starting the server.

Try searching for: NVIDIA, RELIANCE, TCS, AAPL, TSLA