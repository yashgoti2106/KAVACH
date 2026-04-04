"""
KAVACH — ML Service (FastAPI)
AI-powered microservice for dynamic premium pricing, fraud detection,
disruption forecasting, NLP classification, and parametric trigger evaluation.

Endpoints:
  POST /predict/premium          → Dynamic weekly premium calculation (XGBoost)
  POST /predict/fraud-score      → 3-layer fraud probability scoring
  POST /predict/trigger-check    → Parametric trigger evaluation
  POST /predict/disruption       → 7-day zone disruption forecast (LSTM)
  POST /predict/news-classify    → NLP social disruption classifier (DistilBERT)
  GET  /health                   → Service health check
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .routers import premium, fraud, triggers, disruption, nlp
from .models import premium_model, fraud_model, disruption_model, nlp_model

app = FastAPI(
    title="KAVACH ML Service",
    description=(
        "AI-powered microservice for India's first parametric income insurance platform for gig workers. "
        "Provides dynamic premium pricing (XGBoost), 3-layer fraud detection (Isolation Forest + "
        "Zone Stats + LSTM Autoencoder), disruption forecasting (LSTM), NLP social disruption "
        "classification (DistilBERT), and parametric trigger evaluation for 6 automated events."
    ),
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS — allow the Node.js backend and frontend to call this service
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def load_models():
    """Pre-load all ML models into memory on startup for fast inference."""
    try:
        premium_model.load_model()
    except Exception as e:
        print(f"⚠️ Premium model not loaded: {e}")

    try:
        fraud_model.load_model()
    except Exception as e:
        print(f"⚠️ Fraud model not loaded: {e}")

    try:
        disruption_model.load_model()
    except Exception as e:
        print(f"⚠️ Disruption model not loaded: {e}")

    try:
        nlp_model.load_model()
    except Exception as e:
        print(f"⚠️ NLP model not loaded: {e}")


# Register routers
app.include_router(premium.router)
app.include_router(fraud.router)
app.include_router(triggers.router)
app.include_router(disruption.router)
app.include_router(nlp.router)


@app.get("/health")
async def health_check():
    """Service health check with model load status."""
    return {
        "status": "healthy",
        "models_loaded": {
            "premium_xgboost": premium_model._model is not None,
            "fraud_isolation_forest": fraud_model._model is not None,
            "fraud_lstm_autoencoder": fraud_model._autoencoder is not None,
            "disruption_lstm": disruption_model.model is not None,
            "nlp_distilbert": nlp_model.classifier is not None,
        },
        "version": "2.0.0",
        "service": "KAVACH ML Service",
    }


@app.get("/")
async def root():
    """Root endpoint — redirects to docs."""
    return {
        "message": "🛡️ KAVACH ML Service v2.0",
        "docs": "/docs",
        "health": "/health",
        "models": [
            "XGBoost Premium Engine",
            "3-Layer Fraud Detection (Isolation Forest + Zone Stats + LSTM Autoencoder)",
            "LSTM Disruption Predictor",
            "DistilBERT NLP Social Disruption Classifier",
        ],
        "endpoints": [
            "POST /predict/premium",
            "POST /predict/fraud-score",
            "POST /predict/trigger-check",
            "POST /predict/disruption",
            "POST /predict/news-classify",
        ],
    }
