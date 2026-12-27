"""Benchmark the warm cached DRF endpoint (not provider or model latency)."""
import math
import statistics
import time
from django.core.management.base import BaseCommand, CommandError
from django.test import Client
from django.conf import settings
from api.market_feed import refresh, utc_timestamp


class Command(BaseCommand):
    help = "Measure warm DRF /api/quotes/ response latency using the configured cache."

    def add_arguments(self, parser):
        parser.add_argument("--requests", type=int, default=100)
        parser.add_argument("--fixture", action="store_true", help="Seed synthetic benchmark rows in in-memory test cache only.")

    def handle(self, *args, **options):
        n = options["requests"]
        if n < 1:
            raise CommandError("requests must be positive")
        if options["fixture"]:
            if not settings.OMNI_IN_MEMORY:
                raise CommandError("Fixture benchmark requires OMNI_IN_MEMORY=true.")
            refresh(lambda symbols: {
                symbol: {"price": float(100 + i), "open": float(99 + i),
                         "volume": 10.0, "source": "BENCHMARK_FIXTURE",
                         "source_timestamp": utc_timestamp()}
                for i, symbol in enumerate(symbols)
            })
        client = Client()
        warmup = client.get("/api/quotes/")
        if warmup.status_code != 200:
            raise CommandError(f"Cache endpoint not healthy: HTTP {warmup.status_code}")
        samples = []
        for _ in range(n):
            start = time.perf_counter()
            response = client.get("/api/quotes/")
            samples.append((time.perf_counter() - start) * 1000)
            if response.status_code != 200:
                raise CommandError(f"HTTP {response.status_code} while measuring")
        ordered = sorted(samples)
        p95 = ordered[math.ceil(0.95 * n) - 1]
        payload = response.json()
        self.stdout.write(f"Warm in-process DRF/cache only (fixture={options['fixture']}): n={n}; configured={payload['configured_count']}; "
                          f"quotes available={payload['available_count']}; p50={statistics.median(samples):.2f}ms; "
                          f"p95={p95:.2f}ms; max={max(samples):.2f}ms. "
                          "Excludes Yahoo refresh, ML, browser and network.")
