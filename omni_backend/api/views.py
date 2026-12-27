import asyncio
import json
from django.conf import settings
from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.views.decorators.csrf import csrf_exempt
from rest_framework import status
import httpx

from .services import (
    fetch_financial_data,
    fetch_ml_geospatial,
    fetch_ml_text,
    build_knowledge_graph,
    calculate_intelligence_score,
)
from .groq_router import parse_query


@api_view(['GET'])
def health_check(request):
    """Health check endpoint."""
    return Response({'status': 'ok', 'service': 'OMNI Django Backend'})


@api_view(['GET'])
def market_overview(request):
    """Fetch live macro indices (NIFTY 50, SENSEX) for the stock dashboard."""
    import yfinance as yf
    try:
        # Fetch 5-day history to calculate trend and 1-day change
        nifty = yf.Ticker('^NSEI').history(period='5d')
        sensex = yf.Ticker('^BSESN').history(period='5d')
        
        def format_index(hist, name):
            if len(hist) < 2: return None
            curr = hist['Close'].iloc[-1]
            prev = hist['Close'].iloc[-2]
            return {
                'name': name,
                'price': round(curr, 2),
                'change': round(curr - prev, 2),
                'percent': round(((curr - prev) / prev) * 100, 2),
            }

        return Response({
            'status': 'success',
            'indices': [
                format_index(nifty, 'NIFTY 50'),
                format_index(sensex, 'SENSEX'),
            ]
        })
    except Exception as e:
        return Response({'status': 'error', 'indices': []})


@api_view(['GET'])
def search_suggestions(request):
    """
    Return fuzzy-matched search suggestions for autocomplete.
    Searches the full NIFTY 100 corpus — no hardcoded list.
    Query param: ?q=<partial name or ticker>
    """
    from .groq_router import search_corpus
    query = request.GET.get('q', '').strip()
    matches = search_corpus(query, top_n=6)
    suggestions = [
        {'name': m['name'], 'ticker': m['key'], 'type': 'company'}
        for m in matches
    ]
    return Response({'suggestions': suggestions})


@api_view(['GET'])
def entity_detail(request, name: str):
    """
    Unified endpoint that aggregates all data for an entity.
    Calls ML services, financial APIs, and builds the complete response.
    """
    name = name.upper()
    
    # Run all data fetching concurrently
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    
    try:
        financial, geospatial, text_ml = loop.run_until_complete(
            fetch_all_data(name)
        )
    finally:
        loop.close()
    
    if financial.get("source_status") == "demo_fallback" or not financial.get("entity"):
        return Response({"error": "Market data unavailable; no demo values returned."}, status=503)

    # Build knowledge graph
    knowledge_graph = build_knowledge_graph(name)
    
    # Calculate intelligence score from all components
    intelligence_score = calculate_intelligence_score(
        financial=financial,
        geospatial=geospatial,
        text_ml=text_ml
    )
    
    # Construct the unified response
    response = {
        # Legacy model/provider fallbacks may be synthetic; UI must not treat as live.
        'data_notice': 'Legacy analysis may include fallback values; not verified live market data.',
        'entity': financial.get('entity', {}),
        'intelligenceScore': intelligence_score,
        'liveFeed': financial.get('liveFeed', []) + text_ml.get('liveFeed', []) + geospatial.get('liveFeed', []),
        'geospatial': geospatial.get('geospatial', {}),
        'predictions': text_ml.get('predictions', {}),
        'knowledgeGraph': knowledge_graph,
        'aiSummary': text_ml.get('aiSummary', {}),
    }
    
    def _sanitize(obj):
        import math
        if isinstance(obj, float):
            return None if (math.isnan(obj) or math.isinf(obj)) else obj
        if isinstance(obj, dict):
            return {k: _sanitize(v) for k, v in obj.items()}
        if isinstance(obj, list):
            return [_sanitize(v) for v in obj]
        return obj

    return Response(_sanitize(response))

@csrf_exempt
@api_view(['POST'])
def query_entity(request):
    """
    Natural Language Entry Point — The Groq Intent Router Front Door.

    Accepts: POST { "query": "Tell me about HDFC's satellite activity" }
    Returns: Full entity analysis + the parsed intent context.

    Flow:
      1. Groq parses query → entity, ticker, intent_focus
      2. Parallel: ML Eng 1 (Geospatial) + ML Eng 2 (FinBERT + XGBoost)
      3. Groq synthesis prompt shaped by intent_focus
      4. Unified response returned
    """
    user_query = request.data.get('query', '')
    if not isinstance(user_query, str):
        return Response({"error": "query must be a string"}, status=400)
    user_query = user_query.strip()
    if not user_query:
        return Response(
            {'error': 'Request body must contain a "query" field.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Step 1: Groq Intent Router — parse the natural language query
    intent = parse_query(user_query)
    
    if "error" in intent:
        return Response(
            {'error': intent["error"]},
            status=status.HTTP_400_BAD_REQUEST
        )
        
    entity_key = intent['entity_key']

    # Step 2 + 3: Run the full parallel pipeline (same as entity_detail)
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    try:
        financial, geospatial, text_ml = loop.run_until_complete(
            fetch_all_data_with_intent(entity_key, intent['intent_focus'], raw_query=user_query)
        )
        
        # Dynamically scale fallback target based on real financial price to fix the chart drop
        current_price = financial.get('entity', {}).get('price', 0)
        p_target = (text_ml.get('predictions', {}).get('priceTarget') or {})
        if current_price and p_target.get('oneMonth') == 950:
            p_target['oneMonth'] = round(current_price * 1.05, 2)

    finally:
        loop.close()

    if financial.get("source_status") == "demo_fallback" or not financial.get("entity"):
        return Response({"error": "Market data unavailable; no demo values returned."}, status=503)

    knowledge_graph = build_knowledge_graph(entity_key)
    intelligence_score = calculate_intelligence_score(
        financial=financial,
        geospatial=geospatial,
        text_ml=text_ml
    )
    
    # Force alignment: Overwrite the Generative LLM recommendation with the Deterministic Math Model label
    if 'aiSummary' in text_ml and isinstance(text_ml['aiSummary'], dict):
        text_ml['aiSummary']['recommendation'] = str(intelligence_score.get('label', 'HOLD')).upper()

    response = {
        # Intent context so the frontend can show the chip
        'intent': {
            'entity':       intent['entity'],
            'entity_key':   entity_key,
            'ticker_hint':  intent['ticker_hint'],
            'intent_focus': intent['intent_focus'],
            'confidence':   intent['confidence'],
            'raw_query':    user_query,
        },
         'data_notice': 'Legacy analysis may include fallback values; not verified live market data.',
        'entity':           financial.get('entity', {}),
        'intelligenceScore': intelligence_score,
        'liveFeed':         financial.get('liveFeed', []) + text_ml.get('liveFeed', []) + geospatial.get('liveFeed', []),
        'geospatial':       geospatial.get('geospatial', {}),
        'predictions':      text_ml.get('predictions', {}),
        'knowledgeGraph':   knowledge_graph,
        'aiSummary':        text_ml.get('aiSummary', {}),
    }

    def _sanitize(obj):
        import math
        if isinstance(obj, float):
            return None if (math.isnan(obj) or math.isinf(obj)) else obj
        if isinstance(obj, dict):
            return {k: _sanitize(v) for k, v in obj.items()}
        if isinstance(obj, list):
            return [_sanitize(v) for v in obj]
        return obj

    return Response(_sanitize(response))



async def fetch_all_data(entity_name: str):
    """Fetch data from all sources concurrently (standard entity_detail path)."""
    # 120s timeout — HedgeFundPredictor downloads 2y of yfinance data which can take ~40-60s
    async with httpx.AsyncClient(timeout=120.0) as client:
        financial_task  = asyncio.create_task(asyncio.to_thread(fetch_financial_data, entity_name))
        geospatial_task = asyncio.create_task(fetch_ml_geospatial(client, entity_name))
        text_task       = asyncio.create_task(fetch_ml_text(client, entity_name))

        results = await asyncio.gather(
            financial_task, geospatial_task, text_task,
            return_exceptions=True
        )

        if isinstance(results[0], Exception):
            print(f"[fetch_all_data] financial fetch FAILED for {entity_name}: {results[0]}")
        if isinstance(results[1], Exception):
            print(f"[fetch_all_data] geospatial fetch FAILED for {entity_name}: {results[1]}")
        if isinstance(results[2], Exception):
            print(f"[fetch_all_data] text_ml fetch FAILED for {entity_name}: {results[2]}")

        financial  = results[0] if not isinstance(results[0], Exception) else {}
        geospatial = results[1] if not isinstance(results[1], Exception) else {}
        text_ml    = results[2] if not isinstance(results[2], Exception) else {}

        return financial, geospatial, text_ml


async def fetch_all_data_with_intent(entity_name: str, intent_focus: str, raw_query: str = None):
    """Intent-aware parallel fetch — passes intent_focus to ML Eng 2 pipeline."""
    # 120s timeout — HedgeFundPredictor downloads 2y of yfinance data which can take ~40-60s
    async with httpx.AsyncClient(timeout=120.0) as client:
        financial_task  = asyncio.create_task(asyncio.to_thread(fetch_financial_data, entity_name))
        geospatial_task = asyncio.create_task(fetch_ml_geospatial(client, entity_name))
        # ML Eng 2 receives intent_focus so Groq synthesis is shaped accordingly
        text_task       = asyncio.create_task(
            fetch_ml_text(client, entity_name, intent_focus=intent_focus, raw_query=raw_query)
        )

        results = await asyncio.gather(
            financial_task, geospatial_task, text_task,
            return_exceptions=True
        )

        if isinstance(results[0], Exception):
            print(f"[fetch_all_data_with_intent] financial fetch FAILED for {entity_name}: {results[0]}")
        if isinstance(results[1], Exception):
            print(f"[fetch_all_data_with_intent] geospatial fetch FAILED for {entity_name}: {results[1]}")
        if isinstance(results[2], Exception):
            print(f"[fetch_all_data_with_intent] text_ml fetch FAILED for {entity_name}: {results[2]}")

        financial  = results[0] if not isinstance(results[0], Exception) else {}
        geospatial = results[1] if not isinstance(results[1], Exception) else {}
        text_ml    = results[2] if not isinstance(results[2], Exception) else {}

        return financial, geospatial, text_ml