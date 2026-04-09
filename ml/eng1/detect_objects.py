from ultralytics import YOLO

# Load a pretrained YOLOv8 model (small version provides a better balance 
# of speed vs accuracy for small objects like vehicles in aerial views)
model = YOLO("yolov8s.pt")

def run_object_detection(image_path: str):
    """
    Runs YOLOv8 object detection on the provided image to track factory structural assets and construction zones.
    YOLOv8 COCO classes for factory proxy:
      7: truck (proxy for heavy machinery / earthmovers)
      5: bus (proxy for large site containers)
    """
    results = model(image_path, verbose=False)
    
    active_machinery = 0
    new_structures = 0
    detections_list = []

    for r in results:
        boxes = r.boxes
        for box in boxes:
            cls_id = int(box.cls[0].item())
            conf = float(box.conf[0].item())
            
            # Extract bounding box (x_min, y_min, x_max, y_max)
            x1, y1, x2, y2 = box.xyxy[0].tolist()
            
            # Use trucks and large vehicles as a proxy for factory machinery/construction equipment
            if cls_id in [7, 5, 2]: # truck, bus, car (simulating onsite equipment)
                active_machinery += 1
                detections_list.append({
                    "class": "machinery",
                    "confidence": conf,
                    "bbox": [x1, y1, x2, y2]
                })

    # Activity calculation heuristic: 25 pieces of heavy machinery = heavy construction activity
    activity_score = min(active_machinery / 25.0, 1.0)
    
    # Optional logic: if vehicles == 0, maybe the image is too zoomed out or low res.
    # In a real scenario we'd use a satellite-specific YOLO variant (like xView/DOTA weights).
    if active_machinery == 0:
        activity_score = 0.1

    return {
        "active_machinery": active_machinery,
        "new_structures": new_structures, # 0 unless using custom model
        "activityScore": round(activity_score, 2),
        "raw_boxes": detections_list
    }
