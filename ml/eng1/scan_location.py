import httpx
import json

def main():
    print("\n🌍 OMNI Terminal - Geospatial Intelligence Scanner 🌍")
    print("-----------------------------------------------------")
    
    entity_name = input("Enter Location Name (e.g., Tesla_Giga): ").strip()
    if not entity_name:
        entity_name = "Tesla_Giga"
        
    lat_str = input("Enter Latitude (e.g., 30.222): ").strip()
    if not lat_str:
        lat_str = "30.222"
        
    lng_str = input("Enter Longitude (e.g., -97.617): ").strip()
    if not lng_str:
        lng_str = "-97.617"
    
    try:
        lat = float(lat_str)
        lng = float(lng_str)
    except ValueError:
        print("\n❌ Invalid coordinates. Please enter numbers.")
        return
        
    print(f"\n📡 Initiating Satellite Scan against live Sentinel Hub...")
    print(f"📍 Target: {entity_name} ({lat}, {lng})")
    print("⏳ Please wait (~10 seconds to fetch 30 days of telemetry)...\n")
    
    try:
        # Increase timeout because downloading satellite imagery and running YOLO takes ~10 seconds
        with httpx.Client(timeout=120.0) as client:
            response = client.post(
                "http://localhost:8001/ml/geospatial",
                json={
                    "entity_name": entity_name,
                    "lat": lat,
                    "lng": lng
                }
            )
            
            if response.status_code == 200:
                data = response.json()
                print("✅ Scan Complete! Intelligence Report:")
                # Delete raw_boxes to keep the terminal output clean and readable
                if "raw_boxes" in data.get("geospatial", {}).get("detections", {}):
                    data["geospatial"]["detections"]["raw_boxes"] = f"[{len(data['geospatial']['detections']['raw_boxes'])} detections hidden]"
                print(json.dumps(data, indent=2))
                
                print("\n📸 **SUCCESS**: The actual satellite images have been downloaded to:")
                print("   -> ml/eng1/data/image_cache/")
                print("   (Check the folder to see what the satellite saw!)")
                
            else:
                print(f"\n❌ API Error: HTTP {response.status_code}")
                # Try parsing JSON error
                try:
                    error_data = response.json()
                    print(json.dumps(error_data, indent=2))
                except json.JSONDecodeError:
                    print(response.text)
                    
    except httpx.RequestError:
        print("\n❌ Connection Error: Ensure your Uvicorn server is running on port 8001!")
        print("Run `uvicorn app.main:app --port 8001` in another terminal.")

if __name__ == "__main__":
    main()
