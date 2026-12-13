from fastapi import APIRouter
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

router = APIRouter()

# TODO: Replace with XGBoost model trained on real incident + infrastructure data

class ZoneScoreRequest(BaseModel):
    lat: float
    lng: float
    incident_count_30d: int
    incident_count_7d: int
    hour_of_day: Optional[int] = None


class ZoneScoreResponse(BaseModel):
    score: int          # 0-100 (100 = safest)
    risk_level: str     # 'low' | 'medium' | 'high'
    rule_based: bool


@router.post("/score", response_model=ZoneScoreResponse)
async def score_zone(req: ZoneScoreRequest):
    """
    Rule-based safety score formula.
    Score = 100
          - (incidents_30d * 5)     [max -50]
          - (incidents_7d * 3)      [max -30]
          - night_penalty           [-10 if 20:00-05:00]
    
    Production: XGBoost model with features including OSM street lamps,
    pedestrian traffic, incident density, time of day, and recency.
    """
    hour = req.hour_of_day if req.hour_of_day is not None else datetime.now().hour
    is_night = hour >= 20 or hour < 5

    score = 100
    score -= min(req.incident_count_30d * 5, 50)
    score -= min(req.incident_count_7d * 3, 30)
    if is_night:
        score -= 10

    score = max(0, min(100, score))

    if score >= 70:
        risk_level = "low"
    elif score >= 40:
        risk_level = "medium"
    else:
        risk_level = "high"

    return ZoneScoreResponse(score=score, risk_level=risk_level, rule_based=True)
