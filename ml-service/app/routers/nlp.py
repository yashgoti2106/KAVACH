"""
KAVACH — NLP Social Disruption Classifier Router
POST /predict/news-classify → Classify news headlines as disruption/normal
"""

from fastapi import APIRouter
from pydantic import BaseModel
from typing import List
from ..models import nlp_model

router = APIRouter(prefix="/predict", tags=["NLP Classification"])


class HeadlineRequest(BaseModel):
    headline: str


class BatchHeadlineRequest(BaseModel):
    headlines: List[str]


@router.post("/news-classify")
async def classify_headline(request: HeadlineRequest):
    """
    Classify a single news headline as disruption event or normal news.
    Uses DistilBERT-based NLP classifier fine-tuned on Indian news data.
    """
    result = nlp_model.classify_headline(request.headline)
    return {"result": result, "model": "DistilBERT NLP Classifier"}


@router.post("/news-classify/batch")
async def classify_batch(request: BatchHeadlineRequest):
    """Classify multiple headlines at once."""
    results = nlp_model.classify_batch(request.headlines)
    return {
        "results": results,
        "total": len(results),
        "disruptions": sum(1 for r in results if r["is_disruption"]),
        "model": "DistilBERT NLP Classifier",
    }
