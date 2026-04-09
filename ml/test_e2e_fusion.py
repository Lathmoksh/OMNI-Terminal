import httpx
import time
import json

URL_ENG1 = "http://localhost:8001"
URL_ENG2 = "http://localhost:8002"

TARGET = {
    "entity_name": "NVIDIA",
    "lat": 24.7833, # TSMC Taiwan Fab Coordinates
    "lng": 120.9833
}

def main():
    print("[INIT] Initiating OMNI Terminal End-to-End Intelligence Test...\n")
    
    with httpx.Client(timeout=30.0) as client:
        # --- 1. HEALTH CHECKS ---
        print("1. Checking Microservice Health...")
        try:
            r1 = client.get(f"{URL_ENG1}/readiness")
            print(f"   [ENG 1 - Vision]: {r1.status_code} OK")
        except httpx.ConnectError:
            print("   [ENG 1 - Vision]: FAILING (Is it running on port 8001?)")
            return
            
        try:
            r2 = client.get(f"{URL_ENG2}/readiness")
            print(f"   [ENG 2 - NLP]:    {r2.status_code} OK")
        except httpx.ConnectError:
            print("   [ENG 2 - NLP]:    FAILING (Is it running on port 8002?)")
            return

        # --- 2. VISION PIPELINE (ENG 1) ---
        print(f"\n2. Commanding Airborne Assets (Eng 1) for {TARGET['entity_name']}...")
        start_time = time.time()
        res_eng1 = client.post(f"{URL_ENG1}/ml/geospatial", json=TARGET)
        t_eng1 = time.time() - start_time
        
        if res_eng1.status_code != 200:
            print(f"   [ERROR] Eng 1 failed: {res_eng1.text}")
            return
            
        data_eng1 = res_eng1.json()
        geo = data_eng1.get("geospatial", {})
        activity_score = geo.get("detections", {}).get("activityScore", 0.5)
        percent_change = geo.get("changeDetection", {}).get("percentChange", 0.0)
        
        print(f"   [+] Eng 1 Success! ({t_eng1:.2f}s)")
        print(f"   [+] Activity Score (Anomaly): {activity_score:.2f}")
        print(f"   [+] Structural Change: {percent_change}%")
        
        # --- 3. NLP & PREDICTIONS PIPELINE (ENG 2) ---
        print(f"\n3. Commanding NLP & Financial Data (Eng 2) for {TARGET['entity_name']}...")
        print("   [!] Passing Satellite Activity Score directly into the NLP XGBoost model...")
        
        start_time = time.time()
        res_eng2 = client.post(
            f"{URL_ENG2}/ml/text", 
            json={
                "entity_name": TARGET["entity_name"],
                "activity_score": activity_score  # The crucial fusion of both engines!
            }
        )
        t_eng2 = time.time() - start_time
        
        if res_eng2.status_code != 200:
            print(f"   [ERROR] Eng 2 failed: {res_eng2.text}")
            return
            
        data_eng2 = res_eng2.json()
        print(f"   [+] Eng 2 Success! ({t_eng2:.2f}s)")
        print(f"   [+] Sentiment (VADER): {data_eng2['sentimentScore']:.2f} (-1 to 1)")
        print(f"   [+] Insider Live Feeds found: {len(data_eng2['liveFeed'])}")
        
        # --- 4. FINAL LLM & ML PREDICTIONS SUMMARY ---
        print("\n=======================================================")
        print("             OMNI TERMINAL FINAL OUTPUT")
        print("=======================================================")
        print(f"\n[XGBoost] Earnings Prediction: {data_eng2['predictions']['earningsBeat']['probability']*100:.0f}% chance to beat.")
        print(f"[XGBoost] 1-Month Price Direction: {data_eng2['predictions']['priceTarget']['direction'].upper()}")
        
        ai = data_eng2['aiSummary']
        print(f"\n[LLM STRATEGY] ({ai['recommendation']} - Confidence: {ai['confidence']}/10):")
        print(f"\"{ai['text']}\"")
        print(f"\n[Catalyst]: {ai['keyCatalyst']}")
        print("=======================================================\n")

if __name__ == "__main__":
    main()
