from pydantic import BaseModel


class CoinSummary(BaseModel):
    symbol: str
    last_price: float
    price_change: float
    price_change_percent: float
    high_price: float
    low_price: float
    volume: float
    quote_volume: float
    trend: str
    status: str


class ChartPoint(BaseModel):
    open_time: int
    open: float
    high: float
    low: float
    close: float
    volume: float

