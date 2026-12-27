from django.urls import path
from . import views, market_views

urlpatterns = [
    path('streams/', market_views.streams, name='streams'),
    path('quotes/', market_views.quotes, name='quotes'),
    path('health/', views.health_check, name='health'),
    path('market/', views.market_overview, name='market_overview'),
    path('search/', views.search_suggestions, name='search'),
    path('entity/<str:name>/', views.entity_detail, name='entity-detail'),
    path('query/', views.query_entity, name='query'),   # ← Groq Intent Router
]