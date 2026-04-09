import logging
import structlog
from app.core.config import get_settings

def setup_logging():
    """
    Configure global structured logging.
    Emits JSON in production (INFO) and colourful local logs for development (DEBUG).
    """
    settings = get_settings()
    log_level_str = settings.log_level.upper()
    log_level = getattr(logging, log_level_str, logging.INFO)

    # Standard library configuration
    logging.basicConfig(level=log_level, format="%(message)s")

    # Structlog configuration
    structlog.configure(
        processors=[
            structlog.stdlib.filter_by_level,
            structlog.contextvars.merge_contextvars,
            structlog.processors.add_log_level,
            structlog.processors.TimeStamper(fmt="iso"),
            structlog.processors.JSONRenderer() 
            if log_level_str == "INFO" 
            else structlog.dev.ConsoleRenderer(colors=True),
        ],
        logger_factory=structlog.stdlib.LoggerFactory(),
        wrapper_class=structlog.stdlib.BoundLogger,
        cache_logger_on_first_use=True,
    )
