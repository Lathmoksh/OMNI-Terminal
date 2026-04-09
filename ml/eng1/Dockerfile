# ── Stage 1: builder ─────────────────────────────────────────────────────────
# Use a full Python image for building to get all compile tools
ARG BASE_IMAGE=python:3.11-slim
FROM ${BASE_IMAGE} AS builder

WORKDIR /build

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libglib2.0-0 \
    libgl1-mesa-glx \
 && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .

# Install CPU torch only — override BASE_IMAGE and use CUDA base for GPU
RUN pip install --upgrade pip && \
    pip install --no-cache-dir torch==2.3.0 --index-url https://download.pytorch.org/whl/cpu && \
    pip install --no-cache-dir -r requirements.txt

# ── Stage 2: runtime ─────────────────────────────────────────────────────────
FROM ${BASE_IMAGE} AS runtime

# Runtime shared libraries required by OpenCV
RUN apt-get update && apt-get install -y --no-install-recommends \
    libglib2.0-0 \
    libgl1-mesa-glx \
 && rm -rf /var/lib/apt/lists/*

# Non-root user for security
RUN useradd --create-home appuser
WORKDIR /home/appuser/app

# Copy installed packages from builder
COPY --from=builder /usr/local/lib/python3.11 /usr/local/lib/python3.11
COPY --from=builder /usr/local/bin /usr/local/bin

# Copy only the application source
COPY app/ ./app/

# Cache dir for satellite images — will be populated at runtime or mounted via volume
RUN mkdir -p data/image_cache && chown -R appuser:appuser /home/appuser/app

USER appuser

ENV PORT=8001 \
    LOG_LEVEL=INFO \
    MODEL_WEIGHTS=yolov8s.pt \
    IMAGE_CACHE_DIR=data/image_cache \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

EXPOSE ${PORT}

CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port $PORT --workers $WORKERS"]
