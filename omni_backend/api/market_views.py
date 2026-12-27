from rest_framework.decorators import api_view
from rest_framework.response import Response

from .market_feed import catalog, parse_symbols, snapshot


@api_view(["GET"])
def streams(request):
    return Response({"configured_count": len(catalog()), "streams": catalog(),
                     "provider": "Yahoo Finance intraday bars", "transport": "WebSocket + REST snapshots"})


@api_view(["GET"])
def quotes(request):
    try:
        symbols = parse_symbols(request.query_params.get("symbols"))
    except ValueError as exc:
        return Response({"error": str(exc)}, status=400)
    try:
        return Response(snapshot(symbols))
    except Exception:
        return Response({"error": "market cache unavailable; check Redis and the refresh worker"}, status=503)
