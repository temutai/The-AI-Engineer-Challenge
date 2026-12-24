from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Literal
import os
from dotenv import load_dotenv
from openai import APIConnectionError, APIError, AuthenticationError, BadRequestError, RateLimitError

load_dotenv()

from api.provider import ProviderConfigError, get_client

app = FastAPI()

# CORS so the frontend can talk to backend
# noinspection PyTypeChecker
app.add_middleware(
    CORSMiddleware, # type: ignore[arg-type]
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"]
)


# The coach's persona is injected by the backend and never trusted from clients.
SYSTEM_PROMPT = "You are a supportive mental coach."

# Bound the history window so long chats stay within provider token limits and
# costs stay predictable.
MAX_HISTORY_MESSAGES = 30


class ChatMessage(BaseModel):
    """A single turn in the conversation history."""

    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    """
    Request body for the chat endpoint.

    `messages` is the full conversation history (oldest first, ending with the
    newest user message). `message` is kept as a single-message fallback for
    backward compatibility.
    """

    messages: list[ChatMessage] | None = None
    message: str | None = None


def get_provider_name() -> str:
    """Return the configured LLM provider, defaulting to OpenAI."""
    return os.getenv("LLM_PROVIDER", "openai").lower().strip()


def raise_llm_http_error(error: Exception, provider: str) -> None:
    """Convert provider/client errors into safe HTTP responses."""

    if isinstance(error, AuthenticationError):
        raise HTTPException(
            status_code=401,
            detail=f"Invalid API key for provider '{provider}'"
        )

    if isinstance(error, RateLimitError):
        raise HTTPException(
            status_code=429,
            detail=f"Rate limit exceeded for provider '{provider}'. Please try again later."
        )

    if isinstance(error, BadRequestError):
        raise HTTPException(
            status_code=400,
            detail=f"Invalid request sent to provider '{provider}'"
        )

    if isinstance(error, APIConnectionError):
        raise HTTPException(
            status_code=502,
            detail=f"Could not connect to provider '{provider}'. Please try again later."
        )

    if isinstance(error, APIError):
        raise HTTPException(
            status_code=502,
            detail=f"Provider '{provider}' returned an API error. Please try again later."
        )

    raise HTTPException(
        status_code=500,
        detail="An unexpected server error occurred"
    )


@app.get("/")
def root():
    return {"status": "ok"}


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.post("/api/chat")
def chat(request: ChatRequest):
    provider = get_provider_name()

    # Normalize the incoming request into a list of user/assistant turns.
    if request.messages:
        history = request.messages
    elif request.message:
        history = [ChatMessage(role="user", content=request.message)]
    else:
        raise HTTPException(
            status_code=400,
            detail="No message provided. Send `messages` (conversation history) "
            "or a single `message`.",
        )

    # Keep only the most recent turns to bound token usage.
    history = history[-MAX_HISTORY_MESSAGES:]
    messages = [{"role": "system", "content": SYSTEM_PROMPT}] + [
        {"role": turn.role, "content": turn.content} for turn in history
    ]

    try:
        client, model = get_client(provider)

        response = client.chat.completions.create(model=model, messages=messages)

        return {"reply": response.choices[0].message.content}

    except ProviderConfigError as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )

    except Exception as error:
        raise_llm_http_error(error, provider)