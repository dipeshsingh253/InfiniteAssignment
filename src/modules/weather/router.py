from typing import Annotated

from fastapi import APIRouter, Depends, Request

from src.core.utils import success_response
from src.modules.auth.dependencies import get_current_user
from src.modules.users.model import User
from src.modules.weather.service import get_air_temperature_places

router = APIRouter(prefix="/weather", tags=["weather"])


@router.get("/places")
async def get_places_weather(
    request: Request,
    current_user: Annotated[User, Depends(get_current_user)],
):
    weather_data = await get_air_temperature_places()
    return success_response(
        data=weather_data,
        message="Weather places retrieved successfully",
        request=request,
    )
