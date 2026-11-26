# Smart House Valuator

React + TypeScript frontend with a Python Flask API serving a real scikit-learn Gradient Boosting regression pipeline.

## Project setup

### 1. Install frontend dependencies

```bash
npm install
```

### 2. Set up Python backend (Windows PowerShell)

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend/requirements.txt
```

If PowerShell blocks activation, run the commands using `.venv\Scripts\python.exe` directly.

### 3. Put the Kaggle training file in place

Ensure the original Ames Housing `train.csv` is at `data/train.csv`. It must include `SalePrice` and the five model features.

### 4. Train and save the model

```powershell
python backend/train_model.py
```

This creates `models/best_model.joblib` and `models/model_metrics.json`. The model is trained on the five inputs: `OverallQual`, `GrLivArea`, `GarageCars`, `TotalBsmtSF`, and `Neighborhood`.

### 5. Start Flask (Terminal 1)

```powershell
python backend/app.py
```

Flask runs at `http://127.0.0.1:5000`.

### 6. Start React (Terminal 2)

```powershell
npm run dev
```

Open `http://localhost:3000`. Vite proxies `/api` requests to Flask.

## API

- `GET /api/health`: backend/model status and validation metrics
- `POST /api/predict`: one property prediction
- `POST /api/predict/batch`: batch predictions

The React valuation and Test Data Lab call these Python endpoints. The Full Property Model is not trained in this project version; extra property fields remain for display and data exploration, but the prediction uses only the five trained features. Batch CSV export requires running Batch Predict All first.

## Model details

- Supervised learning task: regression
- Algorithm: `GradientBoostingRegressor`
- Preprocessing: median imputation + standard scaling for numeric fields; most-frequent imputation + one-hot encoding for Neighborhood
- Dimensionality reduction: PCA retaining 95% variance
- Model parameters: `n_estimators=150`, `max_depth=4`, `min_samples_leaf=2`, `min_samples_split=10`, `random_state=42`

The training script reports holdout validation MAE, RMSE and R² for the model it actually trains. These values are not assumed to match previous experiments.
