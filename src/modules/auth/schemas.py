from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from src.core.validators import validate_password_strength
from src.modules.users.schemas import UserResponse


class RegisterRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(..., min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(
        ...,
        min_length=8,
        max_length=128,
        description=(
            "At least 8 characters with one uppercase, one lowercase, "
            "one number, and one symbol."
        ),
    )

    @field_validator("password")
    @classmethod
    def check_password_strength(cls, value: str) -> str:
        return validate_password_strength(value)


class LoginRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse
