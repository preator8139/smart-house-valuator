from pathlib import Path
import json
import joblib
import pandas as pd
from flask import Flask, jsonify, request
from flask_cors import CORS

ROOT = Path(__file__).resolve().parents[1]
MODEL_PATH = ROOT / "models" / "best_model.joblib"
METRICS_PATH = ROOT / "models" / "model_metrics.json"
FEATURES = ["OverallQual", "GrLivArea", "GarageCars", "TotalBsmtSF", "Neighborhood"]
app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": ["http://localhost:3000", "http://127.0.0.1:3000"]}})
model = None
metrics = {}


def load_model():
    global model, metrics
    if METRICS_PATH.exists() and not metrics:
        metrics = json.loads(METRICS_PATH.read_text(encoding="utf-8"))
    if model is None:
        if not MODEL_PATH.exists():
            raise FileNotFoundError("Model not found. Run: python backend/train_model.py")
        model = joblib.load(MODEL_PATH)
        if METRICS_PATH.exists():
            metrics = json.loads(METRICS_PATH.read_text(encoding="utf-8"))
    return model


def validate_records(records):
    if not isinstance(records, list) or not records:
        raise ValueError("'records' must be a non-empty array")
    clean = []
    for index, item in enumerate(records):
        if not isinstance(item, dict):
            raise ValueError(f"Row {index + 1} must be an object")
        row = {}
        for field in FEATURES:
            if field not in item:
                raise ValueError(f"Row {index + 1}: missing {field}")
            row[field] = item[field]
        for field in FEATURES[:-1]:
            if row[field] is None or row[field] == "":
                row[field] = float("nan")
                continue
            try:
                row[field] = float(row[field])
            except (TypeError, ValueError):
                raise ValueError(f"Row {index + 1}: {field} must be numeric")
        row["Neighborhood"] = str(row["Neighborhood"]).strip()
        if not row["Neighborhood"]:
            raise ValueError(f"Row {index + 1}: Neighborhood cannot be empty")
        clean.append(row)
    return pd.DataFrame(clean, columns=FEATURES)


@app.get("/api/health")
def health():
    exists = MODEL_PATH.exists()
    return jsonify({"status": "ok" if exists else "model_missing", "model_loaded": model is not None,
                    "model_file_exists": exists, "algorithm": "Gradient Boosting Regressor",
                    "features": FEATURES, "metrics": metrics})


@app.post("/api/predict")
def predict():
    try:
        payload = request.get_json(force=True) or {}
        frame = validate_records([payload])
        estimator = load_model()
        price = float(estimator.predict(frame)[0])
        rmse = float(metrics.get("validation_rmse", 0))
        area = max(float(frame.iloc[0]["GrLivArea"]), 1)
        return jsonify({"prediction": round(price, 2), "low_estimate": round(max(0, price-rmse), 2),
                        "high_estimate": round(price+rmse, 2), "price_per_sqft": round(price/area, 2),
                        "algorithm": "Gradient Boosting Regressor", "mode": "core5",
                        "validation_rmse": rmse, "metrics": metrics})
    except FileNotFoundError as exc:
        return jsonify({"error": str(exc)}), 503
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    except Exception as exc:
        app.logger.exception("Prediction failed")
        return jsonify({"error": f"Prediction failed: {exc}"}), 500


@app.post("/api/predict/batch")
def predict_batch():
    try:
        payload = request.get_json(force=True) or {}
        frame = validate_records(payload.get("records"))
        estimator = load_model()
        values = estimator.predict(frame)
        return jsonify({"predictions": [round(float(v), 2) for v in values],
                        "count": len(values), "algorithm": "Gradient Boosting Regressor"})
    except FileNotFoundError as exc:
        return jsonify({"error": str(exc)}), 503
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    except Exception as exc:
        app.logger.exception("Batch prediction failed")
        return jsonify({"error": f"Batch prediction failed: {exc}"}), 500

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
