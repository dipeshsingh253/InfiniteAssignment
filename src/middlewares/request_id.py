import uuid
from collections.abc import Callable

from fastapi import FastAPI, Request, Response


async def request_id_middleware(request: Request, call_next: Callable) -> Response:
    request_id = request.headers.get("X-Request-ID", str(uuid.uuid4()))
    request.state.request_id = request_id

    response = await call_next(request)
    response.headers["X-Request-ID"] = request_id
    return response


def setup_request_id_middleware(app: FastAPI) -> None:
    app.middleware("http")(request_id_middleware)

