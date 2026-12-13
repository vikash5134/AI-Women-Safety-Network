from fastapi import APIRouter
from pydantic import BaseModel
from typing import List, Optional
import os
import re

router = APIRouter()

# ─── Intent Patterns (rule-based fallback) ───────────────────
INTENT_PATTERNS = {
    "distress": re.compile(
        r"help|scared|fear|danger|following|attack|hurt|unsafe|threat|stalking|emergency|please help",
        re.IGNORECASE
    ),
    "sos_confirm": re.compile(
        r"yes.*sos|trigger.*sos|send.*alert|yes.*alert|call.*help|yes.*please",
        re.IGNORECASE
    ),
    "navigation": re.compile(
        r"route|safe.*way|direction|navigate|how.*get|path|walk",
        re.IGNORECASE
    ),
    "nearby_safe": re.compile(
        r"police|hospital|station|safe place|shelter|help.*near|nearest",
        re.IGNORECASE
    ),
    "info": re.compile(
        r"tip|advice|what.*do|how.*stay safe|guide|resource|suggest",
        re.IGNORECASE
    ),
}

TEMPLATES = {
    "distress": "I can hear that you're scared. You're not alone. Do you want me to trigger an SOS alert right now? Your emergency contacts will be notified immediately with your location.",
    "sos_confirm": "Triggering SOS now. Your emergency contacts are being notified with your location.",
    "navigation": "Use the Map tab to get routes ranked by safety score. The safest route is shown in green.",
    "nearby_safe": "I can find the nearest police stations, hospitals, and safe places near you. Please allow location access in the app.",
    "info": "Trust your instincts — if something feels wrong, move toward crowded, well-lit areas. You can also use the Fake Call feature to exit uncomfortable situations.",
    "general": "I'm here to help with your safety. Ask me for safe routes, nearby safe locations, safety tips, or to trigger an emergency alert.",
}

SYSTEM_PROMPT = """You are a compassionate AI safety assistant for the Women's Safety Network app.
Your role is to help users stay safe. Keep responses brief, calm, and actionable.
ALWAYS prioritize immediate safety over lengthy explanations.
If the user seems to be in danger, immediately offer to trigger SOS.
Never dismiss a safety concern.
End every response related to immediate danger with: "Emergency services: 100 (Police) or 112"""


def classify_intent(message: str) -> str:
    for intent, pattern in INTENT_PATTERNS.items():
        if pattern.search(message):
            return intent
    return "general"


class Message(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    message: str
    history: Optional[List[Message]] = []


class ChatResponse(BaseModel):
    intent: str
    confidence: float
    reply: str
    offer_sos: bool


@router.post("/intent", response_model=ChatResponse)
async def classify_chat_intent(req: ChatRequest):
    intent = classify_intent(req.message)
    is_distress = intent in ("distress", "sos_confirm")

    reply = None

    # Try Groq first (free tier, fast llama models)
    if os.getenv("GROQ_API_KEY"):
        try:
            from groq import AsyncGroq
            client = AsyncGroq(api_key=os.getenv("GROQ_API_KEY"))
            messages = [{"role": "system", "content": SYSTEM_PROMPT}]
            for h in (req.history or [])[-6:]:
                messages.append({"role": h.role, "content": h.content})
            messages.append({"role": "user", "content": req.message})

            response = await client.chat.completions.create(
                model="llama3-8b-8192",
                messages=messages,
                max_tokens=200,
                temperature=0.7,
            )
            reply = response.choices[0].message.content
        except Exception as e:
            print(f"Groq error, falling back to rule-based: {e}")

    # Fallback to OpenAI if Groq fails
    if not reply and os.getenv("OPENAI_API_KEY"):
        try:
            from openai import AsyncOpenAI
            client = AsyncOpenAI()
            messages = [{"role": "system", "content": SYSTEM_PROMPT}]
            for h in (req.history or [])[-6:]:
                messages.append({"role": h.role, "content": h.content})
            messages.append({"role": "user", "content": req.message})

            response = await client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=messages,
                max_tokens=150,
                temperature=0.7,
            )
            reply = response.choices[0].message.content
        except Exception as e:
            print(f"OpenAI fallback error: {e}")

    # Rule-based fallback
    if not reply:
        reply = TEMPLATES.get(intent, TEMPLATES["general"])

    return ChatResponse(
        intent=intent,
        confidence=0.90 if intent != "general" else 0.60,
        reply=reply,
        offer_sos=is_distress,
    )
