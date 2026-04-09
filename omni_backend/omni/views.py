from django.shortcuts import render
from pathlib import Path

def dashboard(request):
    """Serve the root React SPA index.html."""
    return render(request, 'index.html')

def entity_terminal(request, ticker=None):
    """Serve the React SPA for specific entity routes (React Router handles the rest)."""
    return render(request, 'index.html')