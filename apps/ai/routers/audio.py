from fastapi import APIRouter
from pydantic import BaseModel
from typing import List
import numpy as np

router = APIRouter()

# ─── Rule-based audio classifier (fallback) ──────────────────
# TODO: Replace with TensorFlow.js YAMNet model loaded via ONNX/TFLite
# The client should extract MFCC features locally and POST them here.
# This avoids transmitting raw audio to the server.

class AudioClassifyRequest(BaseModel):
    mfcc_features: List[List[float]]  # [frames x 13 MFCC coefficients]
    duration_ms: int
    rms_amplitude: float    # Root Mean Square amplitude (0.0 - 1.0)
    zero_crossing_rate: float  # ZCR (0.0 - 1.0)


class AudioClassifyResponse(BaseModel):
    label: str          # 'distress' | 'normal'
    confidence: float
    rule_based: bool    # indicates this is fallback, not a trained model


@router.post("/classify", response_model=AudioClassifyResponse)
async def classify_audio(req: AudioClassifyRequest):
    """
    Rule-based distress audio detection.
    
    Heuristic: High RMS amplitude (loud sound) + High ZCR (screaming/shouting
    characteristic) over multiple frames = potential distress.
    
    Production replacement: Load YAMNet or custom-trained ONNX model,
    run inference on MFCC features, return 'screaming'/'shouting' class label.
    """
    rms = req.rms_amplitude
    zcr = req.zero_crossing_rate

    # Distress heuristic thresholds
    DISTRESS_RMS_THRESHOLD = 0.15
    DISTRESS_ZCR_THRESHOLD = 0.20

    is_loud = rms > DISTRESS_RMS_THRESHOLD
    is_high_zcr = zcr > DISTRESS_ZCR_THRESHOLD

    if is_loud and is_high_zcr:
        # Confidence scales with how far above threshold
        confidence = min(0.95, 0.7 + (rms - DISTRESS_RMS_THRESHOLD) * 2)
        return AudioClassifyResponse(
            label="distress",
            confidence=round(confidence, 2),
            rule_based=True
        )

    return AudioClassifyResponse(
        label="normal",
        confidence=round(1.0 - (rms * 0.5), 2),
        rule_based=True
    )
