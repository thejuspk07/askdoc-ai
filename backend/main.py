"""AskDoc AI backend (Render). Keys come from environment variables only."""
import json
import os
from typing import List, Optional

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:streamGenerateContent?alt=sse"
DEFAULT_GROQ = "llama-3.3-70b-versatile"
DEFAULT_GEMINI = "gemini-2.5-flash"

# Comma-separated list, e.g. "https://askdoc-ai.vercel.app,http://localhost:3000"
origins = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://localhost:5500").split(",") if o.strip()]
origin_regex = os.getenv("ALLOWED_ORIGIN_REGEX")  # optional, e.g. https://askdoc-ai-.*\.vercel\.app

app = FastAPI(title="AskDoc AI API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_origin_regex=origin_regex,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


class Msg(BaseModel):
    role: str
    content: str


class ChatReq(BaseModel):
    provider: str = "groq"
    model: Optional[str] = None
    messages: List[Msg]
    temperature: float = Field(0.1, ge=0, le=1)
    max_tokens: int = Field(500, ge=16, le=4096)


@app.get("/health")
def health():
    return {"status": "ok", "groq": bool(os.getenv("GROQ_API_KEY")), "gemini": bool(os.getenv("GEMINI_API_KEY"))}


def _sse(delta: str) -> str:
    return "data: " + json.dumps({"choices": [{"delta": {"content": delta}}]}) + "\n\n"


async def _groq(req: ChatReq):
    key = os.getenv("GROQ_API_KEY")
    body = {"model": req.model or DEFAULT_GROQ, "messages": [m.model_dump() for m in req.messages],
            "temperature": req.temperature, "max_tokens": req.max_tokens, "stream": True}
    async with httpx.AsyncClient(timeout=90) as c:
        async with c.stream("POST", GROQ_URL, json=body, headers={"Authorization": f"Bearer {key}"}) as r:
            if r.status_code != 200:
                return
            async for line in r.aiter_lines():
                if line:
                    yield line + "\n\n"


async def _gemini(req: ChatReq):
    key = os.getenv("GEMINI_API_KEY")
    system = next((m.content for m in req.messages if m.role == "system"), "")
    contents = [{"role": "model" if m.role == "assistant" else "user", "parts": [{"text": m.content}]}
                for m in req.messages if m.role != "system"]
    body = {"system_instruction": {"parts": [{"text": system}]}, "contents": contents,
            "generationConfig": {"temperature": req.temperature, "maxOutputTokens": req.max_tokens}}
    url = GEMINI_URL.format(model=req.model or DEFAULT_GEMINI)
    async with httpx.AsyncClient(timeout=90) as c:
        async with c.stream("POST", url, json=body, headers={"x-goog-api-key": key}) as r:
            if r.status_code != 200:
                return
            async for line in r.aiter_lines():
                if not line.startswith("data:"):
                    continue
                try:
                    parts = json.loads(line[5:])["candidates"][0]["content"]["parts"]
                    text = "".join(p.get("text", "") for p in parts)
                except (KeyError, IndexError, ValueError):
                    continue
                if text:
                    yield _sse(text)


@app.post("/api/chat")
async def chat(req: ChatReq):
    if req.provider == "groq":
        if not os.getenv("GROQ_API_KEY"):
            raise HTTPException(503, "Groq not configured")
        gen = _groq(req)
    elif req.provider == "gemini":
        if not os.getenv("GEMINI_API_KEY"):
            raise HTTPException(503, "Gemini not configured")
        gen = _gemini(req)
    else:
        raise HTTPException(400, "Unsupported provider")
    return StreamingResponse(gen, media_type="text/event-stream", headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})
