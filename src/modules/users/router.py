import uuid
from json import JSONDecodeError
from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile, status
from fastapi.exceptions import RequestValidationError
from pydantic import EmailStr, ValidationError
from sqlalchemy.ext.asyncio import AsyncSession

from src.core.config import get_settings
from src.core.security import hash_password
from src.core.utils import success_response
from src.db.session import get_db
from src.modules.auth.dependencies import get_current_user
from src.modules.users import service as user_service
from src.modules.users.model import User
from src.modules.users.schemas import UserResponse, UserUpdate

router = APIRouter(prefix="/users", tags=["users"])


def _raise_model_validation_error(exc: ValidationError) -> None:
    errors = []
    for error in exc.errors():
        errors.append(
            {
                **error,
                "loc": ("body", *error["loc"]),
            }
        )
    raise RequestValidationError(errors)


async def _save_uploaded_photo(user_id: str, photo: UploadFile) -> str:
    settings = get_settings()

    if not photo.content_type or not photo.content_type.startswith("image/"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please upload an image file",
        )

    file_bytes = await photo.read()
    max_size = settings.max_upload_size_mb * 1024 * 1024
    if len(file_bytes) > max_size:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Image must be smaller than {settings.max_upload_size_mb}MB",
        )

    extension = Path(photo.filename or "").suffix.lower()
    if extension not in {".jpg", ".jpeg", ".png", ".gif", ".webp"}:
        extension = ".jpg"

    upload_dir = Path(settings.upload_dir)
    upload_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{user_id}-{uuid.uuid4().hex}{extension}"
    file_path = upload_dir / filename
    file_path.write_bytes(file_bytes)

    return f"{settings.public_base_url.rstrip('/')}/uploads/{filename}"


@router.get("/me")
async def get_my_profile(
    request: Request,
    current_user: Annotated[User, Depends(get_current_user)],
):
    return success_response(
        data=UserResponse.model_validate(current_user).model_dump(mode="json"),
        message="Profile retrieved successfully",
        request=request,
    )


@router.patch("/me")
async def update_my_profile(
    request: Request,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    name: Annotated[str | None, Form(min_length=1, max_length=100)] = None,
    email: Annotated[EmailStr | None, Form()] = None,
    bio: Annotated[str | None, Form(max_length=800)] = None,
    phone: Annotated[str | None, Form(max_length=15, pattern=r"^\d+$")] = None,
    password: Annotated[str | None, Form(min_length=8, max_length=128)] = None,
    photo: Annotated[UploadFile | None, File()] = None,
):
    content_type = request.headers.get("content-type", "")
    incoming_data: dict[str, object]

    if "application/json" in content_type:
        try:
            incoming_data = await request.json()
        except JSONDecodeError:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Request body must contain valid JSON",
            )
        if not isinstance(incoming_data, dict):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Request body must be a JSON object",
            )
    else:
        form = await request.form()
        allowed_fields = {"name", "email", "bio", "phone", "password", "photo"}
        unexpected_fields = [key for key in form.keys() if key not in allowed_fields]
        if unexpected_fields:
            raise RequestValidationError(
                [
                    {
                        "type": "extra_forbidden",
                        "loc": ("body", field_name),
                        "msg": "Extra inputs are not permitted",
                        "input": form.get(field_name),
                    }
                    for field_name in unexpected_fields
                ]
            )

        incoming_data = {}
        for field_name in {"name", "email", "bio", "phone", "password"}:
            if field_name in form:
                incoming_data[field_name] = form.get(field_name)

    try:
        profile_data = UserUpdate(**incoming_data)
    except ValidationError as exc:
        _raise_model_validation_error(exc)

    values = profile_data.model_dump(exclude_unset=True, mode="json")

    if "email" in values and values["email"]:
        normalized_email = values["email"].lower()
        existing_user = await user_service.get_user_by_email(db, normalized_email)
        if existing_user and existing_user.id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A user with this email already exists",
            )
        values["email"] = normalized_email

    if "password" in values:
        values["hashed_password"] = hash_password(values.pop("password"))

    if photo is not None:
        values["photo_url"] = await _save_uploaded_photo(current_user.id, photo)

    if not values:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide at least one field to update",
        )

    updated_user = await user_service.update_user(db, current_user, values)
    return success_response(
        data=UserResponse.model_validate(updated_user).model_dump(mode="json"),
        message="Profile updated successfully",
        request=request,
    )
