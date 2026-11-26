"""Train the Smart House Valuator Core-5 Gradient Boosting pipeline."""
from pathlib import Path
import json
import joblib
import pandas as pd
from sklearn.base import clone
from sklearn.compose import ColumnTransformer
from sklearn.decomposition import PCA
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.impute import SimpleImputer
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = ROOT / "data" / "train.csv"
MODEL_DIR = ROOT / "models"
MODEL_PATH = MODEL_DIR / "best_model.joblib"
METRICS_PATH = MODEL_DIR / "model_metrics.json"
NUMERIC = ["OverallQual", "GrLivArea", "GarageCars", "TotalBsmtSF"]
CATEGORICAL = ["Neighborhood"]
FEATURES = NUMERIC + CATEGORICAL


def main():
    if not DATA_PATH.exists():
        raise FileNotFoundError(f"Training data not found: {DATA_PATH}. Put Kaggle train.csv in data/.")
    df = pd.read_csv(DATA_PATH)
    missing = [c for c in FEATURES + ["SalePrice"] if c not in df.columns]
    if missing:
        raise ValueError(f"train.csv is missing required columns: {missing}")
    X = df[FEATURES].copy()
    y = df["SalePrice"].astype(float)

    numeric_pipe = Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
    ])
    categorical_pipe = Pipeline([
        ("imputer", SimpleImputer(strategy="most_frequent")),
        ("onehot", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
    ])
    prep = ColumnTransformer([
        ("numeric", numeric_pipe, NUMERIC),
        ("categorical", categorical_pipe, CATEGORICAL),
    ])
    pipeline = Pipeline([
        ("preprocessor", prep),
        ("pca", PCA(n_components=0.95)),
        ("model", GradientBoostingRegressor(
            max_depth=4, min_samples_leaf=2, min_samples_split=10,
            n_estimators=150, random_state=42,
        )),
    ])

    X_train, X_valid, y_train, y_valid = train_test_split(
        X, y, test_size=0.2, random_state=42
    )
    validation_pipeline = clone(pipeline)
    validation_pipeline.fit(X_train, y_train)
    pred = validation_pipeline.predict(X_valid)
    metrics = {
        "algorithm": "Gradient Boosting Regressor",
        "features": FEATURES,
        "pca_variance_retained": 0.95,
        "validation_split": 0.2,
        "random_state": 42,
        "validation_mae": float(mean_absolute_error(y_valid, pred)),
        "validation_rmse": float(mean_squared_error(y_valid, pred) ** 0.5),
        "validation_r2": float(r2_score(y_valid, pred)),
        "training_rows": int(len(df)),
        "validation_rows": int(len(X_valid)),
    }

    pipeline.fit(X, y)
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(pipeline, MODEL_PATH)
    METRICS_PATH.write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    print("Model trained and saved:", MODEL_PATH)
    print(json.dumps(metrics, indent=2))

if __name__ == "__main__":
    main()
