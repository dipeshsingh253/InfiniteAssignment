from typing import Annotated

from fastapi import APIRouter, Depends, Query, Request

from src.core.utils import success_response
from src.modules.auth.dependencies import get_current_user
from src.modules.coins import service as coin_service
from src.modules.users.model import User

router = APIRouter(prefix="/coins", tags=["coins"])


@router.get("")
async def get_coins(
    request: Request,
    current_user: Annotated[User, Depends(get_current_user)],
    limit: Annotated[int, Query(ge=1, le=1000)] = 100,
    search: str | None = None,
    quote: str | None = None,
):
    coins = await coin_service.get_coin_list(limit=limit, search=search, quote=quote)
    return success_response(
        data={"count": len(coins), "coins": coins},
        message="Coins retrieved successfully",
        request=request,
    )


@router.get("/{symbol}")
async def get_coin(
    request: Request,
    symbol: str,
    current_user: Annotated[User, Depends(get_current_user)],
):
    coin = await coin_service.get_coin(symbol)
    return success_response(
        data=coin,
        message="Coin details retrieved successfully",
        request=request,
    )


@router.get("/{symbol}/chart")
async def get_coin_chart(
    request: Request,
    symbol: str,
    current_user: Annotated[User, Depends(get_current_user)],
    interval: str = "1h",
    limit: Annotated[int, Query(ge=1, le=500)] = 48,
):
    points = await coin_service.get_coin_chart(
        symbol=symbol,
        interval=interval,
        limit=limit,
    )
    return success_response(
        data={"symbol": symbol.upper(), "interval": interval, "points": points},
        message="Coin chart data retrieved successfully",
        request=request,
    )
