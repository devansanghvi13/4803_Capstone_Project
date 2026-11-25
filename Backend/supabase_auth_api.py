"""HTTP requests to the Supabase Auth API."""
import os

import httpx
from dotenv import load_dotenv
from fastapi import HTTPException

load_dotenv()
BASE_URL = os.environ["SUPABASE_URL"].rstrip("/") + "/auth/v1"
API_KEY = os.getenv("SUPABASE_PUBLISHABLE_KEY") or os.environ["SUPABASE_SECRET"]
SESSION_EXPIRED = "Your session expired. Please log in again."

ERROR_MESSAGES = {
    ("POST", "token?grant_type=password"): "Could not log in. Check your email and password.",
    ("POST", "signup"): "Could not create your account. Try logging in if you already have one.",
    ("POST", "verify"): "Could not verify that code. Check it or request another.",
    ("GET", "user"): "Please log in again.",
    ("PUT", "user"): "Could not update your phone.",
}


def auth_request(method, path, *, body=None, token=None):
    headers = {"apikey": API_KEY}
    if token:
        headers["Authorization"] = f"Bearer {token}"

    try:
        result = httpx.request(method, f"{BASE_URL}/{path}", json=body, headers=headers, timeout=12)
    except httpx.RequestError as exc:
        raise HTTPException(503, "Authentication is temporarily unavailable.") from exc

    if result.is_success:
        return result.json()
    if token and path == "user" and result.status_code == 401:
        raise HTTPException(401, SESSION_EXPIRED)
    detail = ERROR_MESSAGES.get((method, path), "Authentication request failed.")
    raise HTTPException(result.status_code, detail)
