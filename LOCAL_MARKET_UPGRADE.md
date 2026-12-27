# Local-only OMNI Terminal market upgrade

The root Next.js app now consumes Django REST and WebSocket snapshots; the
existing Vite frontend is retained under frontend/. All market rows are from
the bundled catalog (deduplicated; 104 instruments at the audited commit),
but currently available/fresh data counts are measured separately. Yahoo
Finance 1-minute bars are polled and may be delayed, so these are not 104
simultaneous exchange tick feeds. No fabricated quotes are inserted.

## Windows quick start (no cloud/production services)

Run PowerShell from repo root. Use a local Redis service on localhost:6379
(e.g. Redis installed in WSL or Docker Desktop, configured and started by
the user). No Redis service or remote host is started by this change.

    python -m venv .venv
    .\.venv\Scripts\python.exe -m pip install -r omni_backend\requirements-market.txt
    npm install

Start Django in one shell, the worker in another, and Next in a third:

    cd omni_backend
    ..\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000

    cd omni_backend
    ..\.venv\Scripts\python.exe manage.py refresh_market

    npm run dev

Open http://127.0.0.1:3000. REST endpoints:
- GET /api/streams/ lists configured instruments.
- GET /api/quotes/ provides a single Redis-backed snapshot, including explicit
  unavailable/stale/fresh and retained provider timestamps.
- GET /api/quotes/?symbols=TCS.NS,INFY.NS selects instruments.
- WS /ws/live/ sends a snapshot on connect and on worker refresh.
  Subscribe with {"type":"subscribe","symbols":["TCS.NS","INFY.NS"]}.

The original /api/query/ multi-model endpoint is still available. Its
upstream dependencies and model checkpoints must be configured separately.
Its legacy fallback behavior is not evidence of a working financial model.
No trained XGBoost or FinBERT weights were present in the original checkout,
and none are fabricated or silently downloaded. For complete model support,
install ml/eng1/requirements.txt and ml/eng2/requirements.txt in separate
venvs, obtain trained weights and configure the existing .env templates.

## Reproduce verification

    cd omni_backend
    $env:OMNI_IN_MEMORY = "true"
    ..\.venv\Scripts\python.exe manage.py test api.test_market_feed
    ..\.venv\Scripts\python.exe manage.py benchmark_market --requests 100 --fixture
    Remove-Item Env:OMNI_IN_MEMORY

These tests use fixtures to verify the API, cache, stale-data behavior and
WebSocket publication, not actual market results. The benchmark measures the
warm in-process DRF/cache response; it excludes market retrieval, ML model
inference, browser and network. For real Redis timing, use a local Redis
instance and run refresh_market --once before benchmarking without memory
mode. The in-memory mode is single-process testing only and intentionally
rejected for a long-running separate refresh worker.

    npm run build

All changes are local and uncommitted. No deployment or external messaging.


## Reproducible XGBoost training

The original train_pipeline.py was only an RSI helper; it now trains both stages from a real user-supplied CSV (date, symbol, close, high, low, optionally open and volume). Features are shared with inference. The 80/20 split uses chronological dates across symbols with training labels purged at the test boundary; output metrics compare against zero-return and majority-class baselines. Existing outputs won't be overwritten unless explicitly requested.

    cd ml/eng2
    python -m pip install -r requirements.txt
    python models/engineer2/train_pipeline.py path/to/completed_daily_bars.csv

No real OHLC training data was supplied, so no model weights or accuracy claims were generated. With absent weights inference reports model_status=unavailable and no price target rather than random confidence or synthetic prices.

## Verification on the Windows desktop

- Next.js production compilation, TypeScript checking, and static page generation completed successfully (Next.js 16.5.3).
- 8/8 Django test-client/ASGI tests passed: catalog, empty/fresh/stale/error cache results, validation, mocked Yahoo parser, worker and WebSocket subscription/broadcast.
- Warm in-process DRF endpoint, 100 requests, 104 synthetic fixture rows in local in-memory cache: p50 4.73 ms, p95 10.07 ms, max 14.44 ms. This is not a Redis integration or live-provider/model latency result.
- Real Redis and provider connectivity were not tested; no local Redis service was installed or launched, no external service or market provider was called. Model training/inference was not verified because no actual training CSV or model artifacts were supplied; the ML code passed syntax checks only.
- The staticfiles warning refers to the optional unbuilt legacy Vite frontend and does not prevent the new decoupled Next.js build or API tests.
