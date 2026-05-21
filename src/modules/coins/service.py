import httpx
from fastapi import HTTPException, status

from src.core.config import get_settings
from src.modules.coins.schemas import ChartPoint, CoinSummary


def _to_float(value: str | int | float) -> float:
    return float(value)


def _trend(change_percent: float) -> str:
    if change_percent > 0:
        return "up"
    if change_percent < 0:
        return "down"
    return "flat"


def _status(change_percent: float) -> str:
    if change_percent >= 2:
        return "strong gain"
    if change_percent > 0:
        return "gaining"
    if change_percent <= -2:
        return "strong loss"
    if change_percent < 0:
        return "losing"
    return "stable"


def format_ticker(ticker: dict) -> dict:
    change_percent = _to_float(ticker["priceChangePercent"])
    summary = CoinSummary(
        symbol=ticker["symbol"],
        last_price=_to_float(ticker["lastPrice"]),
        price_change=_to_float(ticker["priceChange"]),
        price_change_percent=change_percent,
        high_price=_to_float(ticker["highPrice"]),
        low_price=_to_float(ticker["lowPrice"]),
        volume=_to_float(ticker["volume"]),
        quote_volume=_to_float(ticker["quoteVolume"]),
        trend=_trend(change_percent),
        status=_status(change_percent),
    )
    return summary.model_dump()


async def fetch_binance(path: str, params: dict | None = None):
    settings = get_settings()
    url = f"{settings.binance_base_url.rstrip('/')}{path}"

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.get(url, params=params)
            response.raise_for_status()
            return response.json()
    except httpx.HTTPStatusError as exc:
        if exc.response.status_code == 400:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Coin symbol was not found on Binance",
            )
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Binance API returned an error",
        )
    except httpx.HTTPError:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Could not reach Binance API",
        )


async def get_coin_list(
    limit: int,
    search: str | None = None,
    quote: str | None = None,
) -> list[dict]:
    tickers = await fetch_binance("/api/v3/ticker/24hr")
    search_text = search.upper() if search else None
    quote_text = quote.upper() if quote else None

    if search_text:
        tickers = [item for item in tickers if search_text in item["symbol"]]
    if quote_text:
        tickers = [item for item in tickers if item["symbol"].endswith(quote_text)]

    tickers = sorted(tickers, key=lambda item: float(item["quoteVolume"]), reverse=True)
    return [format_ticker(item) for item in tickers[:limit]]


async def get_coin(symbol: str) -> dict:
    ticker = await fetch_binance(
        "/api/v3/ticker/24hr",
        params={"symbol": symbol.upper()},
    )
    return format_ticker(ticker)


async def get_coin_chart(symbol: str, interval: str, limit: int) -> list[dict]:
    rows = await fetch_binance(
        "/api/v3/klines",
        params={"symbol": symbol.upper(), "interval": interval, "limit": limit},
    )
    points = [
        ChartPoint(
            open_time=row[0],
            open=_to_float(row[1]),
            high=_to_float(row[2]),
            low=_to_float(row[3]),
            close=_to_float(row[4]),
            volume=_to_float(row[5]),
        ).model_dump()
        for row in rows
    ]
    return points

