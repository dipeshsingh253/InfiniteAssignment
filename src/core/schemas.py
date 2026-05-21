from datetime import datetime, timezone
from typing import Any

from pydantic import BaseModel, Field


class Meta(BaseModel):
    timestamp: str = Field(
        default_factory=lambda: datetime.now(timezone.utc).isoformat()
    )
    request_id: str | None = None


class SuccessResponse(BaseModel):
    success: bool = True
    message: str = "Request successful"
    data: Any
    meta: Meta = Field(default_factory=Meta)


class ErrorDetails(BaseModel):
    code: str
    message: str
    details: Any | None = None


class ErrorResponse(BaseModel):
    success: bool = False
    error: ErrorDetails
    meta: Meta = Field(default_factory=Meta)

