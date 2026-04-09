import cv2
import numpy as np

def calculate_change_detection(img_path_current: str, img_path_baseline: str) -> dict:
    """
    Compares two images (current vs 30 days ago) using pixel differencing
    to determine the percentage of structural change.
    """
    img1 = cv2.imread(img_path_current, cv2.IMREAD_GRAYSCALE)
    img2 = cv2.imread(img_path_baseline, cv2.IMREAD_GRAYSCALE)

    if img1 is None or img2 is None:
        return {
            "newConstruction": False,
            "percentChange": 0
        }

    # Ensure same size for pixel-wise operation
    if img1.shape != img2.shape:
        img2 = cv2.resize(img2, (img1.shape[1], img1.shape[0]))

    # Apply Gaussian blur to reduce noise
    img1_blur = cv2.GaussianBlur(img1, (5, 5), 0)
    img2_blur = cv2.GaussianBlur(img2, (5, 5), 0)

    # Apply CLAHE (Contrast Limited Adaptive Histogram Equalization) 
    # This mitigates simple lighting or cloud shadow differences
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8,8))
    img1_clahe = clahe.apply(img1_blur)
    img2_clahe = clahe.apply(img2_blur)

    # Compute absolute difference
    diff = cv2.absdiff(img1_clahe, img2_clahe)

    # Threshold the difference (pixels that changed by more than 30 intensity value)
    _, thresh = cv2.threshold(diff, 30, 255, cv2.THRESH_BINARY)
    
    # Calculate percentage of changed pixels
    total_pixels = thresh.shape[0] * thresh.shape[1]
    changed_pixels = np.count_nonzero(thresh)
    
    percent_change = (changed_pixels / total_pixels) * 100
    
    # Heuristic: more than 10% change might indicate new construction or earth-moving
    new_construction = percent_change > 10.0

    return {
        "newConstruction": bool(new_construction),
        "percentChange": round(percent_change, 1)
    }
