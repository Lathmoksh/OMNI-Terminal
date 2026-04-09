from app.services.prediction import generate_predictions

def test_prediction_logic():
    # Provide a highly bearish signal: Low sentiment, selling, low activity, high PE, high short, high VIX
    result = generate_predictions(
        sentiment=-0.8, 
        net_insider=-3, 
        activity_score=0.1, 
        pe_ratio=50.0, 
        short_ratio=0.30, 
        vix=35.0
    )
    
    assert result.earningsBeat.probability < 0.5
    assert result.priceTarget.direction == "down"
    
def test_prediction_logic_bullish():
    # Provide highly bullish signal
    result = generate_predictions(
        sentiment=0.9, 
        net_insider=2, 
        activity_score=0.9, 
        pe_ratio=20.0, 
        short_ratio=0.05, 
        vix=14.0
    )
    
    assert result.earningsBeat.probability > 0.5
    assert result.priceTarget.direction == "up"
