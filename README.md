# 🏡 Smart House Valuator
### AI-Powered House Price Prediction System

Smart House Valuator is a machine learning-based web application designed to estimate residential property prices using historical housing data. It combines a modern React frontend with a Python Flask backend and a trained Scikit-learn model to generate house price predictions.

The project uses the **Ames Housing Dataset** and a **Gradient Boosting Regressor** to learn relationships between property characteristics and their sale prices.

---

## 🚀 Project Overview

The main objective of Smart House Valuator is to make house price estimation easier, faster and more data-driven.

Users can enter property details, request price predictions, explore housing data and perform batch predictions using CSV files.

### Key Features

- 🏠 **House Price Prediction:** Estimate property prices using a trained machine learning model.
- 🤖 **Gradient Boosting Regression:** Uses supervised machine learning for price prediction.
- 📊 **Data Analysis:** Explore housing information and dataset characteristics.
- 📁 **CSV Upload:** Upload housing datasets for batch prediction and analysis.
- 🧹 **Data Cleaning:** Handle missing values and inspect dataset quality.
- 📈 **Prediction History:** Review previously generated predictions.
- 💰 **Mortgage Calculator:** Explore estimated mortgage affordability.
- 🎨 **Interactive Dashboard:** Modern React-based user interface.

---

## 🧠 Machine Learning

### Algorithm Used

**Gradient Boosting Regressor**

Gradient Boosting is a supervised machine learning algorithm that combines multiple decision trees sequentially. Each new tree attempts to correct errors made by the previous trees.

The trained model learns from historical property information and known sale prices.

### Model Configuration

| Parameter | Value |
|---|---|
| Algorithm | Gradient Boosting Regressor |
| Number of estimators | 150 |
| Maximum depth | 4 |
| Minimum samples split | 10 |
| Minimum samples leaf | 2 |
| Random state | 42 |

### Input Features

The integrated prediction model uses five core features:

| Feature | Description |
|---|---|
| OverallQual | Overall material and finish quality |
| GrLivArea | Above-ground living area |
| GarageCars | Garage capacity in cars |
| TotalBsmtSF | Total basement area |
| Neighborhood | Property neighborhood |

### Data Preprocessing

The machine learning pipeline uses:

- **Median Imputation:** Handles missing numerical values.
- **Most-Frequent Imputation:** Handles missing categorical values.
- **StandardScaler:** Standardizes numerical features.
- **One-Hot Encoding:** Converts categorical values into numerical representations.
- **PCA:** Principal Component Analysis for dimensionality reduction in the trained pipeline.

### Model Evaluation

Reported validation performance:

| Metric | Result |
|---|---:|
| R² Score | 0.8851 |
| RMSE | $29,690.70 |
| MAE | $18,948.14 |

These are validation results, not a guarantee of accuracy for every property.

---

## 🛠️ Technologies Used

### Frontend
- React 19
- TypeScript
- Vite
- Tailwind CSS
- Recharts
- Lucide React
- Motion

### Backend
- Python
- Flask
- Flask API

### Machine Learning and Data Processing
- Scikit-learn
- Pandas
- NumPy
- Joblib

### Development Tools
- Visual Studio Code
- Git
- GitHub
- Node.js
- npm

---

## 🏗️ System Architecture

The application follows a frontend-backend architecture.

```text
              USER
                |
                v
       REACT FRONTEND
       (TypeScript)
                |
                v
          FLASK API
           (Python)
                |
                v
       DATA PREPROCESSING
                |
                v
    GRADIENT BOOSTING MODEL
                |
                v
       PRICE PREDICTION
                |
                v
       RESULT TO REACT
                |
                v
          USER DISPLAY
```

### How It Works

1. The user enters property information in the React interface.
2. React sends the prediction request to the Flask backend.
3. Flask processes the input data.
4. The trained Scikit-learn pipeline generates a prediction.
5. The predicted house price is returned to the frontend.
6. React displays the prediction to the user.

---

## 📂 Project Structure

```text
smart-house-valuator/
│
├── backend/
│   ├── app.py
│   ├── train_model.py
│   └── requirements.txt
│
├── data/
│   ├── train.csv
│   └── test.csv
│
├── models/
│   ├── best_model.joblib
│   └── model_metrics.json
│
├── src/
│   ├── components/
│   │   ├── AnimatedPrice.tsx
│   │   ├── ArchitecturalVisual.tsx
│   │   ├── HistoryView.tsx
│   │   ├── OverviewView.tsx
│   │   ├── Sidebar.tsx
│   │   ├── TestDataLabView.tsx
│   │   └── ValuationView.tsx
│   │
│   ├── data/
│   │   └── amesHousing.ts
│   │
│   ├── utils/
│   │   ├── mlApi.ts
│   │   └── valuationEngine.ts
│   │
│   ├── App.tsx
│   ├── main.tsx
│   ├── index.css
│   └── types.ts
│
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
├── .env.example
├── .gitignore
└── README.md
```

---

## ⚙️ Installation and Setup

### Prerequisites

Install the following before running the project:

- Python 3.10 or later
- Node.js (recommended: Node.js 22 LTS)
- npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/preator8139/smart-house-valuator.git
```

Navigate into the project:

```bash
cd smart-house-valuator
```

### 2. Set Up the Python Backend

Create a virtual environment:

```bash
python -m venv .venv
```

Activate it on Windows:

```cmd
.venv\Scripts\activate
```

Install Python dependencies:

```bash
pip install -r backend/requirements.txt
```

Start the Flask server:

```bash
python backend/app.py
```

The backend will run at:

```text
http://127.0.0.1:5000
```

### 3. Set Up the React Frontend

Open another terminal in the project directory.

Install frontend dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed by Vite in your browser.

**Important:** Keep both the Flask backend and React frontend running while using the application.

---

## 📊 Dataset

This project uses the **Ames Housing Dataset**, originally created for the Kaggle competition:

[House Prices: Advanced Regression Techniques](https://www.kaggle.com/competitions/house-prices-advanced-regression-techniques)

The dataset contains residential property information, including:

- Property quality
- Living area
- Garage capacity
- Basement area
- Neighborhood
- Actual sale prices

The training dataset contains 1,460 records and 81 columns. The test dataset contains 1,459 records and 80 columns.

---

## 📌 Project Objectives

1. Understand and process real-world housing data.
2. Apply supervised machine learning techniques.
3. Train a regression model for house price estimation.
4. Integrate a trained ML model with a web application.
5. Build an interactive platform for property valuation.
6. Explore how data science can support real-estate decisions.

---

## ⚠️ Limitations

- Predictions depend on the features available to the trained model.
- The integrated ML model uses five core property features.
- Estimated prices are not guaranteed market values.
- Actual property prices can vary based on market conditions, location and other factors.
- The project is intended for educational and demonstration purposes, not professional property appraisal.

---

## 🔮 Future Enhancements

- Integrate more property features into the trained model.
- Compare Random Forest, Decision Tree and other regression algorithms.
- Improve model accuracy through hyperparameter optimization.
- Integrate real-time real-estate market information.
- Deploy the application to a cloud hosting platform.
- Add user authentication and personalized prediction reports.

---

## 👨‍💻 Developer

**Sai Sainath**

GitHub: [@preator8139](https://github.com/preator8139)

Project: [Smart House Valuator](https://github.com/preator8139/smart-house-valuator)

---

## 📜 Disclaimer

This project was developed for educational purposes as a demonstration of machine learning, data preprocessing, regression modelling and full-stack web application development.

The predicted prices are estimates and should not be treated as official property valuations or financial advice.

---

⭐ If you find this project interesting, consider giving the repository a star!
