"""Train two local XGBoost models from a user-provided historical OHLC CSV.

Use genuine completed daily bars. No download, fake market records or claimed
accuracy. Chronological holdout is held out across symbols, with a one-day label
purge at the boundary to avoid training on a target from the test period.
"""
from argparse import ArgumentParser
from pathlib import Path
import json
import sys

import joblib
import numpy as np
import pandas as pd
from sklearn.metrics import accuracy_score, balanced_accuracy_score, mean_absolute_error, mean_squared_error
from xgboost import XGBClassifier, XGBRegressor

ENG2 = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ENG2))
from app.services.features import STAGE_FEATURES, build_features


def make_dataset(path):
    original = pd.read_csv(path)
    original.columns = original.columns.str.lower()
    required = {"date", "symbol", "close", "high", "low"}
    if not required.issubset(original.columns):
        raise ValueError(f"CSV missing columns: {required - set(original.columns)}")
    original["date"] = pd.to_datetime(original["date"], errors="raise").dt.normalize()
    if original.duplicated(["symbol", "date"]).any():
        raise ValueError("duplicate symbol/date rows")
    if (original["date"] >= pd.Timestamp.now().normalize()).any():
        raise ValueError("training data contains today's incomplete or future bars")
    frames = []
    for _, bars in original.groupby("symbol"):
        bars = bars.sort_values("date").reset_index(drop=True)
        if len(bars) < 60:
            continue
        features = build_features(bars)
        features["target_return"] = bars["close"].shift(-1) / bars["close"] - 1
        features["target_date"] = bars["date"].shift(-1)
        frames.append(features.dropna(subset=STAGE_FEATURES + ["target_return", "target_date"]))
    if not frames:
        raise ValueError("no instrument has sufficient complete historical data")
    return pd.concat(frames, ignore_index=True).sort_values("date")


def train(csv, output_dir, overwrite=False):
    data = make_dataset(csv)
    dates = sorted(data["date"].unique())
    if len(dates) < 40:
        raise ValueError("need at least 40 usable dates after indicator warmup")
    cutoff = dates[int(0.8 * len(dates))]
    train = data[(data["date"] < cutoff) & (data["target_date"] < cutoff)]
    test = data[data["date"] >= cutoff]
    if len(train) < 20 or len(test) < 10:
        raise ValueError("insufficient purged train/holdout rows")
    X_train, X_test = train[STAGE_FEATURES], test[STAGE_FEATURES]
    y_train, y_test = train["target_return"], test["target_return"]
    labels_train = (y_train > 0).astype(int)
    labels_test = (y_test > 0).astype(int)
    if labels_train.nunique() < 2:
        raise ValueError("direction classifier requires both classes")
    common = dict(n_estimators=200, max_depth=3, learning_rate=.05,
                  subsample=.8, colsample_bytree=.8, random_state=42, n_jobs=2)
    regression = XGBRegressor(objective="reg:squarederror", **common).fit(X_train, y_train)
    classifier = XGBClassifier(objective="binary:logistic", eval_metric="logloss", **common).fit(X_train, labels_train)
    returns = regression.predict(X_test)
    direction = classifier.predict(X_test)
    baseline = np.full(len(y_test), int(labels_train.mean() >= .5))
    metrics = {
        "method": "chronological 80/20 distinct-date split, purge labels crossing cutoff",
        "features": STAGE_FEATURES, "cutoff_date": str(pd.Timestamp(cutoff).date()),
        "train_rows": len(train), "holdout_rows": len(test),
        "return_mae": float(mean_absolute_error(y_test, returns)),
        "return_rmse": float(np.sqrt(mean_squared_error(y_test, returns))),
        "zero_return_mae": float(mean_absolute_error(y_test, np.zeros(len(y_test)))),
        "direction_accuracy": float(accuracy_score(labels_test, direction)),
        "direction_balanced_accuracy": float(balanced_accuracy_score(labels_test, direction)),
        "majority_direction_accuracy": float(accuracy_score(labels_test, baseline)),
    }
    output_dir = Path(output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)
    outputs = [output_dir/"stage1_flawless_momentum.pkl", output_dir/"stage2_flawless_classifier.pkl", output_dir/"training_metrics.json"]
    if not overwrite and any(p.exists() for p in outputs):
        raise FileExistsError("existing model output; choose another directory or explicitly --overwrite")
    joblib.dump(regression, outputs[0])
    joblib.dump(classifier, outputs[1])
    outputs[2].write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    return metrics


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("csv", type=Path)
    parser.add_argument("--output-dir", type=Path, default=Path(__file__).resolve().parent)
    parser.add_argument("--overwrite", action="store_true")
    args = parser.parse_args()
    print(json.dumps(train(args.csv, args.output_dir, args.overwrite), indent=2))
