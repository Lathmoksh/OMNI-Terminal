"""
app/core/logging.py
Structured JSON logging using structlog.
Every log line carries a per-request request_id bound automatically via context vars.
"""
import logging
import sys
from contextvars import ContextVar

import structlog

# Context var so each async request carries its own request_id without passing it around
_request_id_ctx: ContextVar[str] = ContextVar("request_id", default="-")


def bind_request_id(request_id: str) -> None:
    _request_id_ctx.set(request_id)


def _add_request_id(
    logger: object, method: str, event_dict: dict  # noqa: ARG001
) -> dict:
    event_dict["request_id"] = _request_id_ctx.get()
    return event_dict


def configure_logging(log_level: str = "INFO") -> None:
    """
    Call once at application startup. Configures structlog to emit JSON
    in production and pretty coloured output in development.
    """
    level = getattr(logging, log_level.upper(), logging.INFO)

    shared_processors = [
        structlog.stdlib.add_log_level,
        structlog.stdlib.add_logger_name,
        structlog.processors.TimeStamper(fmt="iso"),
        _add_request_id,
        structlog.processors.StackInfoRenderer(),
        structlog.processors.format_exc_info,
    ]

    structlog.configure(
        processors=shared_processors
        + [
            structlog.stdlib.ProcessorFormatter.wrap_for_formatter,
        ],
        logger_factory=structlog.stdlib.LoggerFactory(),
        cache_logger_on_first_use=True,
    )

    formatter = structlog.stdlib.ProcessorFormatter(
        # JSON in production; pretty in dev when LOG_LEVEL=DEBUG
        processor=structlog.dev.ConsoleRenderer()
        if log_level.upper() == "DEBUG"
        else structlog.processors.JSONRenderer(),
        foreign_pre_chain=shared_processors,
    )

    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(formatter)

    root_logger = logging.getLogger()
    root_logger.handlers.clear()
    root_logger.addHandler(handler)
    root_logger.setLevel(level)


def get_logger(name: str) -> structlog.BoundLogger:
    return structlog.get_logger(name)
