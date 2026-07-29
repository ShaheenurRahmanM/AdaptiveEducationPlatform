"""
Groq Agent: Multi-key round-robin rotation with model fallback.
Supports up to 10 Groq API keys loaded from environment.
"""
import os
import json
import asyncio
import httpx
from typing import Optional
from dotenv import load_dotenv

load_dotenv()

GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"

# Priority model order: best quality first → fallback to faster smaller models
GROQ_MODELS = [
    "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant",
    "gemma2-9b-it",
    "llama3-8b-8192",
]

_key_index = 0


def _get_all_keys() -> list[str]:
    """Collect all available Groq API keys from environment."""
    keys = []
    # Check numbered keys GROQ_KEY_1 through GROQ_KEY_10
    for i in range(1, 11):
        k = os.getenv(f"GROQ_KEY_{i}", "").strip().strip('"\'')
        if k and k.startswith("gsk_"):
            keys.append(k)
    # Also check legacy names
    for legacy in ["GROQ_API_KEY", "GROQ_API_KEY_1", "GROQ_API_KEY_2", "GROQ_API_KEY_3"]:
        k = os.getenv(legacy, "").strip().strip('"\'')
        if k and k.startswith("gsk_") and k not in keys:
            keys.append(k)
    return keys


async def call_groq(
    prompt: str,
    system_prompt: Optional[str] = None,
    max_tokens: int = 8000,
    temperature: float = 0.7,
    json_mode: bool = False
) -> str:
    """
    Call Groq API with round-robin key rotation and model fallback.
    Returns the text content of the response.
    """
    global _key_index
    all_keys = _get_all_keys()
    if not all_keys:
        raise RuntimeError("No Groq API keys configured. Add GROQ_KEY_1, GROQ_KEY_2, etc. to .env")

    default_sys = (
        "You are Elevare AI, the world's most advanced adaptive learning tutor. "
        "You deliver precise, personalized, and engaging educational content. "
        "Always follow the output format exactly as instructed."
    )
    sys_msg = system_prompt or default_sys

    # Round-robin: rotate starting key
    start = _key_index % len(all_keys)
    _key_index += 1
    rotated_keys = all_keys[start:] + all_keys[:start]

    timeout = httpx.Timeout(60.0, connect=10.0)

    async with httpx.AsyncClient(timeout=timeout) as client:
        for key in rotated_keys:
            for model in GROQ_MODELS:
                try:
                    body: dict = {
                        "model": model,
                        "messages": [
                            {"role": "system", "content": sys_msg},
                            {"role": "user", "content": prompt}
                        ],
                        "max_tokens": max_tokens,
                        "temperature": temperature,
                    }
                    if json_mode:
                        body["response_format"] = {"type": "json_object"}

                    resp = await client.post(
                        GROQ_API_URL,
                        headers={
                            "Authorization": f"Bearer {key}",
                            "Content-Type": "application/json"
                        },
                        json=body
                    )

                    if resp.status_code == 429:
                        # Rate limited — try next key/model
                        print(f"[Groq] Rate limited on {model}/{key[:10]}..., rotating...")
                        continue
                    if not resp.is_success:
                        print(f"[Groq] {model} returned {resp.status_code}, trying next...")
                        continue

                    data = resp.json()
                    content = data.get("choices", [{}])[0].get("message", {}).get("content", "")
                    if content:
                        print(f"[Groq] ✓ {model} success (len={len(content)})")
                        return content

                except httpx.TimeoutException:
                    print(f"[Groq] Timeout on {model}/{key[:10]}, trying next...")
                    continue
                except Exception as e:
                    print(f"[Groq] Error {model}: {e}")
                    continue

    raise RuntimeError("[Groq] All keys and models exhausted. Please add more GROQ_KEY_N entries to .env")


def extract_json(text: str, fallback: dict = None) -> dict:
    """
    Robust JSON extraction from LLM output.
    Tries multiple strategies to parse even malformed JSON.
    """
    if not text:
        return fallback or {}

    cleaned = text.strip()

    # 1. Remove markdown code fences
    import re
    cleaned = re.sub(r'^```(?:json)?\n?', '', cleaned, flags=re.MULTILINE)
    cleaned = re.sub(r'\n?```$', '', cleaned, flags=re.MULTILINE)
    cleaned = cleaned.strip()

    # 2. Find first { and try to parse
    start = cleaned.find('{')
    if start == -1:
        return fallback or {}
    cleaned = cleaned[start:]

    # 3. Standard parse
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        pass

    # 4. Try progressively shorter substrings from last }
    last = cleaned.rfind('}')
    while last > 10:
        try:
            return json.loads(cleaned[:last + 1])
        except json.JSONDecodeError:
            last = cleaned.rfind('}', 0, last)

    return fallback or {}


def extract_json_array(text: str) -> list:
    """Extract a JSON array from LLM output."""
    if not text:
        return []

    import re
    cleaned = text.strip()
    cleaned = re.sub(r'^```(?:json)?\n?', '', cleaned, flags=re.MULTILINE)
    cleaned = re.sub(r'\n?```$', '', cleaned, flags=re.MULTILINE)
    cleaned = cleaned.strip()

    try:
        result = json.loads(cleaned)
        if isinstance(result, list):
            return result
    except Exception:
        pass

    # Try to find [...] block
    m = re.search(r'\[[\s\S]*\]', cleaned)
    if m:
        try:
            result = json.loads(m.group(0))
            if isinstance(result, list):
                return result
        except Exception:
            pass

    return []
