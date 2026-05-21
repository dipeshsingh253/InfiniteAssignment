import httpx
from fastapi import HTTPException, status

from src.core.config import get_settings


async def get_air_temperature_places() -> dict:
    settings = get_settings()

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.get(settings.weather_api_url)
            response.raise_for_status()
            payload = response.json()
    except httpx.HTTPError:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Could not reach data.gov.sg weather API",
        )

    stations = payload.get("metadata", {}).get("stations", [])
    readings = payload.get("items", [{}])[0].get("readings", [])
    reading_by_station = {item["station_id"]: item["value"] for item in readings}
    unit = payload.get("metadata", {}).get("reading_unit", "deg C")

    places = []
    for station in stations:
        location = station.get("location", {})
        places.append(
            {
                "station_id": station["id"],
                "name": station["name"],
                "latitude": location.get("latitude"),
                "longitude": location.get("longitude"),
                "temperature": reading_by_station.get(station["id"]),
                "unit": unit,
            }
        )

    return {
        "timestamp": payload.get("items", [{}])[0].get("timestamp"),
        "reading_unit": unit,
        "count": len(places),
        "places": places,
    }

