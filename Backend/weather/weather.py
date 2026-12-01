import openmeteo_requests

import pandas as pd

from webscraper.location import geocode

def get_weather(address):
    openmeteo = openmeteo_requests.Client()

    lat, lon = geocode(address)

    # Make sure all required weather variables are listed here
    # The order of variables in hourly or daily is important to assign them correctly below
    url = "https://api.open-meteo.com/v1/forecast"
    params = {
        "latitude": lat,
        "longitude": lon,
        "current": ["temperature_2m", "rain", "apparent_temperature"],
        "temperature_unit": "fahrenheit"
    }
    responses = openmeteo.weather_api(url, params = params)

    # Process first location. Add a for-loop for multiple locations or weather models
    response = responses[0]

    # Process hourly data. The order of variables needs to be the same as requested.
    current = response.Current()

    temp = current.Variables(0).Value()
    rain = current.Variables(1).Value()

    return temp, rain
