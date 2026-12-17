
import re
from pathlib import Path
from typing import Literal

from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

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


def generate_demo_reply(user_text: str) -> str:
    text = user_text.lower().strip()
    text = re.sub(r"\s+", " ", text)

    if re.search(r"\b(hi|hello|hey|hii)\b", text):
        return (
            "Hello! Welcome to RoshFlow. "
            "How can I help you today?"
        )

    if "your name" in text or "who are you" in text:
        return (
            "I am RoshFlow, your demo assistant. "
            "I am here to help with basic questions."
        )

    if "how are you" in text:
        return "I'm doing great! Thanks for asking. How can I help?"

    if "what is ai" in text or "define ai" in text:
        return (
            "AI stands for Artificial Intelligence. "
            "It is technology that allows computers to perform "
            "tasks that normally require human intelligence."
        )

    if "what is python" in text:
        return (
            "Python is a popular programming language. "
            "It is used for websites, automation, data science, "
            "and artificial intelligence."
        )

    if "what is html" in text:
        return (
            "HTML stands for HyperText Markup Language. "
            "It is used to structure content on web pages."
        )

    if "what is css" in text:
        return (
            "CSS stands for Cascading Style Sheets. "
            "It controls the appearance and layout of websites."
        )

    if "what is javascript" in text:
        return (
            "JavaScript is a programming language used to make "
            "websites interactive."
        )

    if "thank" in text:
        return "You're welcome! I'm happy to help."

    if "bye" in text or "goodbye" in text:
        return "Goodbye! Thanks for using RoshFlow."

    if "help" in text:
        return (
            "I can answer a few basic questions about AI, "
            "Python, HTML, CSS, and JavaScript. "
            "This is currently RoshFlow demo mode."
        )

    return (
        "Thanks for your message! I'm currently running in "
        "RoshFlow demo mode, so I can only answer a limited "
        "set of predefined questions. "
        "A real AI connection is needed for more advanced answers."
    )


@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "configured": True,
        "mode": "demo"
    }


@app.post("/api/chat")
async def chat(payload: ChatRequest):
    latest_user_message = next(
        (
            message.content
            for message in reversed(payload.messages)
            if message.role == "user"
        ),
        None
    )

    if latest_user_message is None:
        return {
            "reply": "Please send a message to RoshFlow."
        }

    answer = generate_demo_reply(latest_user_message)

    return {
        "reply": answer
    }


app.mount(
    "/static",
    StaticFiles(directory=BASE_DIR / "static"),
    name="static"
)


@app.get("/")
async def home():
    return FileResponse(BASE_DIR / "static" / "index.html")
            
