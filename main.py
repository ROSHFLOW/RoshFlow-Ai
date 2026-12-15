
import os
from pathlib import Path
from typing import Literal

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from openai import OpenAI, OpenAIError
from pydantic import BaseModel, Field

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent

app = FastAPI(
    title="RoshFlow AI Assistant",
    version="1.0.0"
)


class Message(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=20000)


class ChatRequest(BaseModel):
    messages: list[Message] = Field(min_length=1, max_length=40)


@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "configured": bool(os.getenv("OPENAI_API_KEY"))
    }


@app.post("/api/chat")
async def chat(payload: ChatRequest):

    api_key = os.getenv("OPENAI_API_KEY")

    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="AI is not configured. Check OPENAI_API_KEY."
        )

    conversation = [
        {
            "role": "system",
            "content": (
                "You are RoshFlow, a helpful, accurate, friendly AI assistant. "
                "Explain clearly, admit uncertainty, and use concise formatting when useful. "
                "Do not claim to have capabilities or access you do not have."
            )
        }
    ]

    conversation.extend(
        message.model_dump()
        for message in payload.messages
    )

    try:
        client = OpenAI(api_key=api_key)

        result = client.chat.completions.create(
            model=os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
            messages=conversation,
            temperature=0.7,
        )

        answer = result.choices[0].message.content

        return {
            "reply": answer or "I couldn't generate a response. Please try again."
        }

    except OpenAIError as exc:

        print(
            "OPENAI ERROR:",
            type(exc).__name__,
            "STATUS:",
            getattr(exc, "status_code", None),
            "CODE:",
            getattr(exc, "code", None),
            "MESSAGE:",
            str(exc)[:1000],
            flush=True
        )

        raise HTTPException(
            status_code=502,
            detail="The AI provider request failed. Check Render logs."
        ) from exc


app.mount(
    "/static",
    StaticFiles(directory=BASE_DIR / "static"),
    name="static"
)


@app.get("/")
async def home():
    return FileResponse(BASE_DIR / "static" / "index.html")
