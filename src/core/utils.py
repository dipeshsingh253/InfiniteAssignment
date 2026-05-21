from typing import Any

from fastapi import Request

from src.core.schemas import Meta, SuccessResponse


def success_response(
    data: Any,
    message: str = "Request successful",
    request: Request | None = None,
) -> SuccessResponse:
    request_id = None
    if request is not None:
        request_id = getattr(request.state, "request_id", None)

    return SuccessResponse(
        data=data,
        message=message,
        meta=Meta(request_id=request_id),
    )

