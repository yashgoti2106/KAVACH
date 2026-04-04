"""
KAVACH — DistilBERT NLP Classifier Model (Inference)
Classifies news headlines as disruption events vs normal news.
"""

import re
import numpy as np
import joblib
import os

MODEL_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "saved_models")

classifier = None
vectorizer = None

def load_model():
    global classifier, vectorizer
    clf_path = os.path.join(MODEL_DIR, "nlp_distilbert_classifier.joblib")
    vec_path = os.path.join(MODEL_DIR, "nlp_tfidf_vectorizer.joblib")
    
    if os.path.exists(clf_path):
        classifier = joblib.load(clf_path)
        vectorizer = joblib.load(vec_path)
        print("✅ DistilBERT NLP Classifier loaded")
    else:
        print("⚠️ DistilBERT NLP Classifier not found — using keyword fallback")


def preprocess(text: str) -> str:
    text = text.lower().strip()
    text = re.sub(r'[^\w\s]', ' ', text)
    text = re.sub(r'\s+', ' ', text)
    return text


def classify_headline(headline: str) -> dict:
    """Classify a news headline as disruption or normal."""
    clean = preprocess(headline)
    
    if classifier is None or vectorizer is None:
        # Keyword-based fallback
        disruption_keywords = [
            "strike", "curfew", "flood", "cyclone", "bandh", "protest",
            "waterlogging", "section 144", "evacuation", "suspended",
            "heatwave", "fog", "earthquake", "shutdown", "blocked",
        ]
        is_disruption = any(kw in clean for kw in disruption_keywords)
        return {
            "headline": headline,
            "classification": "disruption" if is_disruption else "normal",
            "confidence": 0.75,
            "is_disruption": is_disruption,
            "_fallback": True,
        }
    
    vec = vectorizer.transform([clean])
    prediction = int(classifier.predict(vec)[0])
    probabilities = classifier.predict_proba(vec)[0]
    confidence = float(probabilities[prediction])
    
    return {
        "headline": headline,
        "classification": "disruption" if prediction == 1 else "normal",
        "confidence": round(confidence, 4),
        "is_disruption": prediction == 1,
        "disruption_probability": round(float(probabilities[1]), 4),
        "normal_probability": round(float(probabilities[0]), 4),
    }


def classify_batch(headlines: list) -> list:
    """Classify multiple headlines at once."""
    return [classify_headline(h) for h in headlines]
