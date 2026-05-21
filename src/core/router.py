from fastapi import APIRouter

from src.core.config import get_settings
from src.modules.auth.router import router as auth_router
from src.modules.coins.router import router as coins_router
from src.modules.users.router import router as users_router
from src.modules.weather.router import router as weather_router


def setup_routers() -> APIRouter:
    settings = get_settings()
    main_router = APIRouter()
    api_router = APIRouter()

    api_router.include_router(auth_router)
    api_router.include_router(users_router)
    api_router.include_router(coins_router)
    api_router.include_router(weather_router)

    main_router.include_router(api_router, prefix=settings.api_prefix)

    @main_router.get("/", tags=["root"])
    async def root() -> dict:
        return {
            "message": f"Welcome to {settings.app_name}",
            "docs_url": "/docs",
            "health_url": "/health",
        }

    @main_router.get("/health", tags=["health"])
    async def health_check() -> dict:
        return {
            "status": "healthy",
            "app_name": settings.app_name,
            "app_version": settings.app_version,
        }

    return main_router

