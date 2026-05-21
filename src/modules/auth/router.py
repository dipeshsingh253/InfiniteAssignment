from datetime import datetime, timezone
from typing import Annotated
from urllib.parse import urlencode

from authlib.integrations.starlette_client import OAuth
from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import RedirectResponse
from sqlalchemy.ext.asyncio import AsyncSession

from src.core.config import get_settings
from src.core.security import create_access_token, decode_access_token
from src.core.utils import success_response
from src.db.session import get_db
from src.modules.auth import service as auth_service
from src.modules.auth.dependencies import get_current_token, get_current_user
from src.modules.auth.schemas import LoginRequest, RegisterRequest, TokenResponse
from src.modules.users.model import User
from src.modules.users.schemas import UserResponse

router = APIRouter(prefix="/auth", tags=["auth"])
oauth = OAuth()


def _token_response(user: User) -> dict:
    access_token, _ = create_access_token(user.id)
    return TokenResponse(
        access_token=access_token,
        user=UserResponse.model_validate(user),
    ).model_dump(mode="json")


def _oauth_config_error(provider: str) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail=f"{provider.title()} OAuth is not configured. Add client id and secret in .env.",
    )


def _get_google_client():
    settings = get_settings()
    if not settings.google_client_id or not settings.google_client_secret:
        raise _oauth_config_error("google")

    client = oauth.create_client("google")
    if client is None:
        oauth.register(
            name="google",
            client_id=settings.google_client_id,
            client_secret=settings.google_client_secret,
            server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
            client_kwargs={"scope": "openid email profile"},
        )
        client = oauth.create_client("google")
    return client


@router.post("/register")
async def register(
    request: Request,
    user_data: RegisterRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    try:
        user = await auth_service.register_user(
            db=db,
            name=user_data.name,
            email=user_data.email,
            password=user_data.password,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc))

    return success_response(
        data=_token_response(user),
        message="Account registered successfully",
        request=request,
    )


@router.post("/login")
async def login(
    request: Request,
    login_data: LoginRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    user = await auth_service.authenticate_user(
        db=db,
        email=login_data.email,
        password=login_data.password,
    )
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )

    return success_response(
        data=_token_response(user),
        message="Logged in successfully",
        request=request,
    )


@router.post("/logout")
async def logout(
    request: Request,
    token: Annotated[str, Depends(get_current_token)],
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    payload = decode_access_token(token)
    expires_at = datetime.fromtimestamp(payload["exp"], tz=timezone.utc)
    await auth_service.revoke_token(db, token, expires_at)

    return success_response(
        data={"user_id": current_user.id},
        message="Signed out successfully",
        request=request,
    )


@router.get("/google/login")
async def google_login(request: Request):
    client = _get_google_client()
    redirect_uri = request.url_for("google_callback")
    return await client.authorize_redirect(request, redirect_uri)


@router.get("/google/callback", name="google_callback")
async def google_callback(
    request: Request,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    settings = get_settings()
    client = _get_google_client()
    token = await client.authorize_access_token(request)
    user_info = token.get("userinfo")
    if not user_info:
        user_info = await client.parse_id_token(request, token)

    user = await auth_service.get_or_create_oauth_user(
        db=db,
        provider="google",
        provider_user_id=str(user_info["sub"]),
        email=user_info.get("email"),
        name=user_info.get("name"),
        photo_url=user_info.get("picture"),
    )
    access_token = _token_response(user)["access_token"]
    fragment = urlencode({"access_token": access_token})
    frontend_url = settings.frontend_app_url.rstrip("/")
    return RedirectResponse(url=f"{frontend_url}/auth/callback#{fragment}")
