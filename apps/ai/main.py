from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import chat, audio, risk
import os
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(
    title="WSN AI Service",
    description="AI components for the Women's Safety Network",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(chat.router, prefix="/ai/chat", tags=["chat"])
app.include_router(audio.router, prefix="/ai/audio", tags=["audio"])
app.include_router(risk.router, prefix="/ai/risk", tags=["risk"])

@app.get("/ai/health")
async def health():
    return {
        "status": "ok",
        "openai_configured": bool(os.getenv("OPENAI_API_KEY")),
    }
