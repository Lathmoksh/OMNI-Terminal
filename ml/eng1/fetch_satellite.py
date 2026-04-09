import os
import datetime
from sentinelhub import SHConfig, SentinelHubRequest, DataCollection, MimeType, BBox, CRS

# Ensure you define SH_CLIENT_ID and SH_CLIENT_SECRET in the environment variables
config = SHConfig()
config.sh_client_id = os.getenv("SH_CLIENT_ID", "YOUR_CLIENT_ID")
config.sh_client_secret = os.getenv("SH_CLIENT_SECRET", "YOUR_CLIENT_SECRET")

def get_bounding_box(lat: float, lng: float, offset: float = 0.01) -> BBox:
    """Creates a local bounding box around the lat/lng."""
    return BBox(bbox=[lng - offset, lat - offset, lng + offset, lat + offset], crs=CRS.WGS84)

def fetch_satellite_image(lat: float, lng: float, date: str, output_path: str) -> str:
    """
    Fetches a True Color satellite image from Sentinel-2 L2A for a specific date or date range.
    `date` should be in the format 'YYYY-MM-DD'.
    Returns the path to the downloaded image.
    """
    bbox = get_bounding_box(lat, lng)
    
    # We span a 30-day window ending on the given date to ensure we get a cloud-free image
    end_date = datetime.datetime.strptime(date, "%Y-%m-%d")
    start_date = end_date - datetime.timedelta(days=30)
    time_interval = (start_date.strftime("%Y-%m-%d"), end_date.strftime("%Y-%m-%d"))

    evalscript_true_color = """
    //VERSION=3
    function setup() {
        return {
            input: ["B04", "B03", "B02", "dataMask"],
            output: { bands: 3 }
        };
    }
    function evaluatePixel(sample) {
        return [2.5 * sample.B04, 2.5 * sample.B03, 2.5 * sample.B02];
    }
    """

    request = SentinelHubRequest(
        evalscript=evalscript_true_color,
        input_data=[
            SentinelHubRequest.input_data(
                data_collection=DataCollection.SENTINEL2_L2A,
                time_interval=time_interval,
                maxcc=0.2 # maximum cloud coverage 20%
            )
        ],
        responses=[
            SentinelHubRequest.output_response("default", MimeType.TIFF)
        ],
        bbox=bbox,
        size=[512, 512],
        config=config,
    )

    data = request.get_data()
    if data and len(data) > 0:
        import cv2
        import numpy as np
        
        # S2 output is RGB, OpenCV expects BGR
        img = data[0] * 255.0
        img = img.astype(np.uint8)
        img_bgr = cv2.cvtColor(img, cv2.COLOR_RGB2BGR)
        
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        cv2.imwrite(output_path, img_bgr)
        return output_path
    else:
        raise ValueError(f"No Sentinel data found for interval {time_interval}")
