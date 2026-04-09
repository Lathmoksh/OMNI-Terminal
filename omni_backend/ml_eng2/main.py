from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import structlog
from app.api.routes import router

logger = structlog.get_logger()

def create_app() -> FastAPI:
    app = FastAPI(
        title="OMNI Terminal ML Eng 2",
        version="2.0.0",
        description="Sentiment, SEC Insider, and Prediction API"
    )

    # Allow frontend requests
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(router)
    return app

app = create_app()
