"""Request helpers — reusable functions for HTTP request handling."""

from fastapi import Request


def get_bearer_token(request: Request) -> str | None:
    header = request.headers.get("authorization")
    if header and header.startswith("Bearer "):
        return header[7:]
    return None


def get_client_ip(request: Request) -> str | None:
    if request.client:
        return request.client.host
    return None


def get_user_agent(request: Request) -> str | None:
    ua = request.headers.get("user-agent") or ""
    return ua[:255] or None
