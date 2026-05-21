from collections.abc import Callable

from fastapi import FastAPI, Request, Response


async def security_headers_middleware(request: Request, call_next: Callable) -> Response:
    response = await call_next(request)

    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


def setup_security_headers(app: FastAPI) -> None:
    app.middleware("http")(security_headers_middleware)

