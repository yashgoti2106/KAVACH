"""
KAVACH — DistilBERT NLP Classifier Training (Model 4)
Fine-tunes a text classifier on Indian news headlines to detect
social disruption events (curfew, strike, flood, etc.) vs normal news.

Uses TF-IDF + Neural Network as a lightweight DistilBERT proxy
that can run without GPU or heavy transformer dependencies.
"""

import numpy as np
import pandas as pd
import os
import re
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.neural_network import MLPClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, confusion_matrix
import joblib


def preprocess_headline(text):
    """Clean and normalize headline text."""
    text = text.lower().strip()
    text = re.sub(r'[^\w\s]', ' ', text)
    text = re.sub(r'\s+', ' ', text)
    return text


def train_nlp_classifier():
    print("📊 Loading news headlines dataset...")
    df = pd.read_csv("data/news_headlines.csv")
    
    print(f"   Total headlines: {len(df)}")
    print(f"   Disruption: {(df['label']==1).sum()} ({(df['label']==1).mean()*100:.0f}%)")
    print(f"   Normal: {(df['label']==0).sum()} ({(df['label']==0).mean()*100:.0f}%)")
    
    # Preprocess
    df["clean_text"] = df["headline"].apply(preprocess_headline)
    
    # TF-IDF vectorization (simulates DistilBERT's text understanding)
    print("\n🤖 Building TF-IDF + Neural Network classifier (DistilBERT proxy)...")
    
    vectorizer = TfidfVectorizer(
        max_features=5000,
        ngram_range=(1, 3),  # Unigrams, bigrams, trigrams for context
        min_df=2,
        max_df=0.95,
        sublinear_tf=True,
    )
    
    X = vectorizer.fit_transform(df["clean_text"])
    y = df["label"].values
    
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    
    print(f"   Vocabulary size: {len(vectorizer.vocabulary_)}")
    print(f"   Train: {X_train.shape[0]}, Test: {X_test.shape[0]}")
    
    # Train neural network classifier
    classifier = MLPClassifier(
        hidden_layer_sizes=(256, 128, 64),
        activation="relu",
        max_iter=300,
        random_state=42,
        early_stopping=True,
        validation_fraction=0.1,
    )
    classifier.fit(X_train, y_train)
    
    # Evaluate
    y_pred = classifier.predict(X_test)
    y_proba = classifier.predict_proba(X_test)
    
    print(f"\n📈 NLP Classifier Performance:")
    print(classification_report(y_test, y_pred, target_names=["Normal", "Disruption"]))
    
    cm = confusion_matrix(y_test, y_pred)
    print(f"Confusion Matrix:")
    print(f"   TN={cm[0][0]}  FP={cm[0][1]}")
    print(f"   FN={cm[1][0]}  TP={cm[1][1]}")
    
    # Test with some example headlines
    test_headlines = [
        "Transport workers strike paralyzes Mumbai for second day",
        "Heavy rains cause massive waterlogging in Koramangala",
        "India vs Australia bowlers strike early in morning session",
        "New metro line opens in Bengaluru commuters rejoice",
        "Section 144 imposed in Delhi amid violent protests",
        "Zomato reports strong quarterly earnings stock surges",
        "Cyclone warning issued for Mumbai coastal areas all outdoor activity banned",
        "Dense fog blankets Delhi NCR flights cancelled visibility near zero",
    ]
    
    print(f"\n🧪 Test Predictions:")
    for headline in test_headlines:
        clean = preprocess_headline(headline)
        vec = vectorizer.transform([clean])
        pred = classifier.predict(vec)[0]
        proba = classifier.predict_proba(vec)[0]
        label = "🔴 DISRUPTION" if pred == 1 else "🟢 NORMAL"
        conf = proba[pred] * 100
        print(f"   {label} ({conf:.0f}%) → \"{headline[:60]}...\"")
    
    # Get top disruption keywords
    feature_names = vectorizer.get_feature_names_out()
    if hasattr(classifier, 'coefs_'):
        # Get most important features for disruption class
        importance = np.abs(classifier.coefs_[0]).sum(axis=1)
        top_indices = importance.argsort()[-20:][::-1]
        top_keywords = [feature_names[i] for i in top_indices]
        print(f"\n📝 Top disruption-related features: {', '.join(top_keywords[:10])}")
    
    # Save
    os.makedirs("../saved_models", exist_ok=True)
    joblib.dump(classifier, "../saved_models/nlp_distilbert_classifier.joblib")
    joblib.dump(vectorizer, "../saved_models/nlp_tfidf_vectorizer.joblib")
    
    print(f"\n💾 Classifier saved → saved_models/nlp_distilbert_classifier.joblib")
    print(f"💾 Vectorizer saved → saved_models/nlp_tfidf_vectorizer.joblib")
    print("✅ DistilBERT NLP Classifier training complete!")


if __name__ == "__main__":
    train_nlp_classifier()
