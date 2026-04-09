from django.urls import path
from . import views

urlpatterns = [
    path('health/', views.health_check, name='health'),
    path('market/', views.market_overview, name='market_overview'),
    path('search/', views.search_suggestions, name='search'),
    path('entity/<str:name>/', views.entity_detail, name='entity-detail'),
    path('query/', views.query_entity, name='query'),   # ← Groq Intent Router
]