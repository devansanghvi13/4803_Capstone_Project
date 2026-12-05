import math
import requests
from fastapi import HTTPException

def haversine_mile(lat1, lon1, lat2, lon2): # Will need to change for larger distances between one another
    """Calculating the distance between two points in lat/lon therefore spherical coord."""
    earth_radius_km = 6371.0

    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)

    a = (math.sin(delta_phi / 2) ** 2 + math.cos(phi1) *  math.cos(phi2) *  math.sin(delta_lambda / 2) ** 2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round((earth_radius_km * c) / 1.609344, 2)

def geocode(address):
    """Query is an address which then uses a HTTP request to get the lat/lon"""
    address = (address or "").strip()
    if not address:
        return None

    url = "https://nominatim.openstreetmap.org/search"
    params = {
        "q": address,
        "format": "jsonv2",
        "addressdetails": 1,
        "limit": 1
    }
    headers = {
        "User-Agent": "MyGeocodingScript/1.0 (moosenabs@gmail.com)" # I am adding my BS email here
    }

    response = requests.request("GET", url, params=params, headers=headers)
    try:
        response = response.json()[0]
        lat, lon = response.get("lat"), response.get("lon")
        return lat, lon
        
    except Exception as e:
        raise HTTPException(status_code=400, detail="Location lat/lon unable to be processed")
