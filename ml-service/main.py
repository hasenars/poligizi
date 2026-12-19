import json
import time
from pathlib import Path
import joblib
import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(title="PoliGizi ML Inference Service", version="1.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MODEL_DIR = Path(__file__).parent / "models"

# Load semua model & preprocessor saat server menyala
best_model = joblib.load(MODEL_DIR / "model_gizi_terbaik.pkl")
scaler = joblib.load(MODEL_DIR / "scaler.pkl")
le_target = joblib.load(MODEL_DIR / "label_encoder_target.pkl")

all_models = {
    "Decision Tree": joblib.load(MODEL_DIR / "model_decision_tree.pkl"),
    "Random Forest": joblib.load(MODEL_DIR / "model_random_forest.pkl"),
    "K-Nearest Neighbors": joblib.load(MODEL_DIR / "model_knn.pkl"),
    "Support Vector Machine": joblib.load(MODEL_DIR / "model_svm.pkl"),
}

metrics_path = MODEL_DIR / "metrics_summary.json"
metrics_alt_path = MODEL_DIR / "metrics_summary_2.json"
selected_metrics_path = metrics_path if metrics_path.exists() else metrics_alt_path

with open(selected_metrics_path, "r", encoding="utf-8") as f:
    metrics_summary = json.load(f)


class BalitaInput(BaseModel):
    umur_bulan: int = Field(..., ge=0, le=60)
    jenis_kelamin: str = Field(..., pattern="^(L|P|l|p)$")
    bb_kg: float = Field(..., gt=0, le=50)
    tb_cm: float = Field(..., gt=20, le=150)


def prepare_features(data: BalitaInput):
    # Urutan fitur harus sama dengan saat training: ['umur_bulan', 'bb', 'tb', 'jk_encoded']
    jk_encoded = 0 if data.jenis_kelamin.upper() == "L" else 1
    X_raw = np.array(
        [[data.umur_bulan, data.bb_kg, data.tb_cm, jk_encoded]], dtype=float
    )
    X_scaled = scaler.transform(X_raw)
    return X_raw, X_scaled


def hitung_zscore_permenkes(data: BalitaInput):
    usia = float(data.umur_bulan)
    bb = float(data.bb_kg)
    tb = float(data.tb_cm)
    jk = data.jenis_kelamin.upper()

    if jk == "L":
        tb_med = 49.9 + (usia * 1.85) - (0.014 * (usia**2))
        tb_sd = max(1.8, 1.9 + (usia * 0.022))

        bb_med = 3.3 + (usia * 0.42) - (0.0028 * (usia**2))
        bb_sd = max(0.45, 0.48 + (usia * 0.028))

        delta_tb = tb - 50.0
        bbtb_med = max(
            2.5, 3.3 + (delta_tb * 0.21) + (0.0012 * (delta_tb**2))
        )
        bbtb_sd = max(0.35, 0.42 + (delta_tb * 0.011))
    else:
        tb_med = 49.1 + (usia * 1.82) - (0.014 * (usia**2))
        tb_sd = max(1.75, 1.85 + (usia * 0.022))

        bb_med = 3.2 + (usia * 0.39) - (0.0026 * (usia**2))
        bb_sd = max(0.42, 0.45 + (usia * 0.027))

        delta_tb = tb - 49.0
        bbtb_med = max(
            2.4, 3.2 + (delta_tb * 0.205) + (0.0012 * (delta_tb**2))
        )
        bbtb_sd = max(0.34, 0.40 + (delta_tb * 0.011))

    z_tbu = round((tb - tb_med) / tb_sd, 2)
    z_bbu = round((bb - bb_med) / bb_sd, 2)
    z_bbtb = round((bb - bbtb_med) / bbtb_sd, 2)

    return {
        "zscore_tbu": z_tbu,
        "zscore_bbu": z_bbu,
        "zscore_bbtb": z_bbtb,
    }


@app.get("/health")
def health_check():
    return {"status": "ok", "models_loaded": list(all_models.keys())}


@app.get("/metrics")
def get_metrics():
    return {"status": "success", "metrics": metrics_summary}


@app.post("/predict")
def predict_best(data: BalitaInput):
    try:
        X_raw, _ = prepare_features(data)
        start = time.perf_counter()
        pred_idx = best_model.predict(X_raw)[0]
        inference_ms = round((time.perf_counter() - start) * 1000, 1)

        label = str(le_target.inverse_transform([pred_idx])[0])

        confidence = None
        if hasattr(best_model, "predict_proba"):
            proba = best_model.predict_proba(X_raw)[0]
            confidence = round(float(np.max(proba)) * 100, 1)

        zscores = hitung_zscore_permenkes(data)
        return {
            "status": "success",
            "status_gizi_ml": label,
            "confidence_percent": confidence,
            "inference_ms": inference_ms,
            "zscore_bbu": zscores["zscore_bbu"],
            "zscore_tbu": zscores["zscore_tbu"],
            "zscore_bbtb": zscores["zscore_bbtb"],
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/simulate")
def simulate_all_models(data: BalitaInput):
    try:
        X_raw, X_scaled = prepare_features(data)
        zscores = hitung_zscore_permenkes(data)
        predictions = []

        for name, model in all_models.items():
            X_in = (
                X_scaled
                if name in ["K-Nearest Neighbors", "Support Vector Machine"]
                else X_raw
            )

            start = time.perf_counter()
            pred_idx = model.predict(X_in)[0]
            inference_ms = round((time.perf_counter() - start) * 1000, 1)

            label = str(le_target.inverse_transform([pred_idx])[0])

            confidence = None
            probabilities = {}
            if hasattr(model, "predict_proba"):
                proba = model.predict_proba(X_in)[0]
                confidence = round(float(np.max(proba)) * 100, 1)
                probabilities = {
                    str(cls): round(float(p) * 100, 1)
                    for cls, p in zip(le_target.classes_, proba)
                }

            predictions.append(
                {
                    "model": name,
                    "prediksi_status_gizi": label,
                    "confidence_percent": confidence,
                    "inference_ms": inference_ms,
                    "probabilities": probabilities,
                }
            )

        return {
            "status": "success",
            "input": data.model_dump(),
            "zscores": zscores,
            "comparisons": predictions,
            "benchmark_metrics": metrics_summary,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))