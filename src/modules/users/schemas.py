from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from src.core.validators import validate_password_strength


class UserResponse(BaseModel):
    id: str
    name: str
    email: EmailStr
    bio: str | None = None
    phone: str | None = None
    photo_url: str | None = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class UserUpdate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    name: str | None = Field(default=None, min_length=1, max_length=100)
    email: EmailStr | None = None
    bio: str | None = Field(default=None, max_length=800)
    phone: str | None = Field(default=None, max_length=30)
    password: str | None = Field(
        default=None,
        min_length=8,
        max_length=128,
        description=(
            "At least 8 characters with one uppercase, one lowercase, "
            "one number, and one symbol."
        ),
    )

    @field_validator("password")
    @classmethod
    def check_password_strength(cls, value: str | None) -> str | None:
        if value is None:
            return value
        return validate_password_strength(value)
