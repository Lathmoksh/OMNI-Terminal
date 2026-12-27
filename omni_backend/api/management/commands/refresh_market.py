"""Standalone polling worker; run separately from Django ASGI."""
import time
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from api.market_feed import GROUP, refresh


class Command(BaseCommand):
    help = "Poll the configured market instruments and broadcast cached snapshots."

    def add_arguments(self, parser):
        parser.add_argument("--once", action="store_true", help="Run one refresh and exit.")
        parser.add_argument("--interval", type=int, default=settings.MARKET_REFRESH_INTERVAL_SECONDS)

    def handle(self, *args, **options):
        if options["interval"] < 30:
            raise CommandError("The refresh interval must be at least 30 seconds.")
        if settings.OMNI_IN_MEMORY and not options["once"]:
            raise CommandError("A separate worker requires Redis. Disable OMNI_IN_MEMORY.")
        layer = get_channel_layer()
        while True:
            started = time.monotonic()
            data = refresh()
            async_to_sync(layer.group_send)(GROUP, {"type": "market.refresh"})
            self.stdout.write(
                f'{data["refreshed_at"]}: {data["available_count"]}/{data["configured_count"]} '
                f'available, {data["fresh_count"]} fresh, {time.monotonic()-started:.2f}s refresh'
            )
            if options["once"]:
                break
            time.sleep(max(1, options["interval"] - (time.monotonic() - started)))
