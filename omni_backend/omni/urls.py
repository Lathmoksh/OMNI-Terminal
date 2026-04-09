from django.urls import path
from . import views

urlpatterns = [
    path('', views.dashboard, name='dashboard'),
    path('entity/<str:ticker>/', views.entity_terminal, name='entity_terminal'),
]