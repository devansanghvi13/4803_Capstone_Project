"""This file will look at events nearby based on event calendars"""
import requests
from dotenv import load_dotenv
import os
from datetime import datetime
import location

def events(address):
    load_dotenv()
    api_key = os.getenv("ScrapeAPI")

    now = datetime.now()
    lat, lon = location.geocode(address)

    city_zip = address.split(",")[1:] 

    # Notice the impersonate parameter
    response = requests.get(
        url='https://app.scrapingbee.com/api/v1/google',
        params={
            'search': f'Events or festivals near {city_zip} this week',
            'date_range': 'past_month',
            'latitude': lat,
            'longitude': lon,
            'radius': 10000, # this is searching 10000 meters (10km) around the latitude and longitude
            'light_request': False
        },
        headers={
            'authorization': f'Bearer {api_key}'
        }
    )

    if (response.status_code != 200):
        raise Exception("There is an issue with scraping.")

    content = response.json()

    organic_res = content["organic_results"]
    urls = []
    for res in organic_res:
        urls.append(res['url'])

    return urls

if __name__ == "__main__":
    print(events('535 10th St NW, Atlanta, GA 30318'))