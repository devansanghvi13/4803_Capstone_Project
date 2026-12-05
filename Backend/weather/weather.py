import json

import openmeteo_requests

import pandas as pd

async def get_weather(lat, lon):
    openmeteo = openmeteo_requests.Client()

    # Make sure all required weather variables are listed here
    # The order of variables in hourly or daily is important to assign them correctly below
    url = "https://api.open-meteo.com/v1/forecast"
    params = {
        "latitude": lat,
        "longitude": lon,
        "hourly": ["temperature_2m", "precipitation", "precipitation_probability", "weather_code"],
        "forecast_days": 14,
        "temperature_unit": "fahrenheit",
        "timezone": "auto",
    }
    responses = openmeteo.weather_api(url, params = params)

    # Process first location. Add a for-loop for multiple locations or weather models
    response = responses[0]

    # Process hourly data. The order of variables needs to be the same as requested.
    hourly = response.Hourly()

    forecast = pd.DataFrame({
        "time": pd.to_datetime(
            range(hourly.Time(), hourly.TimeEnd(), hourly.Interval()),
            unit="s",
            utc=True,
        ),
        "temperature_f": hourly.Variables(0).ValuesAsNumpy(),
        "precipitation_mm": hourly.Variables(1).ValuesAsNumpy(),
        "precipitation_probability_pct": hourly.Variables(2).ValuesAsNumpy(),
        "weather_code": hourly.Variables(3).ValuesAsNumpy(),
    })
    return {
        "timezone": response.Timezone().decode(),
        "hours": json.loads(forecast.to_json(orient="records", date_format="iso")),
    }
