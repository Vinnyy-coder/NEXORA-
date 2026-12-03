import os

import httpx
from fastapi import HTTPException

DEFAULT_PROMPT = (
    "You are Nexora AI, a concise and helpful business automation assistant. "
    "Answer questions about business automation, lead management, AI assistance, and related courses. "
    "Nexora AI answers business questions and collects lead inquiries for AI chatbots, lead management, "
    "workflow automation, and training. Offer the contact form for pricing, enrollment, and custom requests. "
    "Do not invent business details or claim that an external action was performed. "
    "Use plain text and provide practical examples when relevant."
)


async def reply(question, history):
    key = os.getenv("LLM_API_KEY")
    model = os.getenv("LLM_MODEL")
    if not key or not model:
        raise HTTPException(503, "The AI assistant is not configured. You can still contact us.")
    url = os.getenv("LLM_BASE_URL", "https://api.openai.com/v1").rstrip("/") + "/chat/completions"
    payload = {"model": model, "messages": [
        {"role": "system", "content": os.getenv("SYSTEM_PROMPT") or DEFAULT_PROMPT},
        *(turn.model_dump() for turn in history),
        {"role": "user", "content": question},
    ]}
    if effort := os.getenv("LLM_REASONING_EFFORT"):
        payload["reasoning_effort"] = effort
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(35, connect=6)) as client:
            response = await client.post(url, headers={"Authorization": f"Bearer {key}"}, json=payload)
            response.raise_for_status()
            answer = response.json()["choices"][0]["message"]["content"]
            if not isinstance(answer, str) or not answer.strip():
                raise ValueError("Missing model answer")
            return answer.strip()
    except (httpx.HTTPError, ValueError, IndexError, KeyError, TypeError):
        raise HTTPException(502, "The AI assistant is temporarily unavailable. Please try again.") from None
