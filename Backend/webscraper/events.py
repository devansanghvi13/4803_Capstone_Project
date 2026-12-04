"""This file will look at events nearby based on event calendars"""
import requests
from dotenv import load_dotenv
import os
from datetime import date
import location
from HtmlFetcher import HtmlFetcher
from EventExtractor import EventExtractor

async def events(address): # Async with (await) when called since it takes a long time
    load_dotenv()
    google_scrape_api_key = os.getenv("ScrapeAPI")
    llm_api_key = os.getenv("AnthropicAPI")

    # Get Site URLs -> Scape Each Sites Code -> LLM For Formatting Important Information

    lat, lon = location.geocode(address)
    city_zip = address.split(",")[1:] 

    # Notice the impersonate parameter
    response = requests.get(
        url='https://app.scrapingbee.com/api/v1/google',
        params={
            'search': f'Events or festivals near {city_zip} the week of {date.today()}',
            'date_range': 'past_month',
            'latitude': lat,
            'longitude': lon,
            'radius': 10000, # this is searching 10000 meters (10km) around the latitude and longitude
            'light_request': False
        },
        headers={
            'authorization': f'Bearer {google_scrape_api_key}'
        }
    )

    if (response.status_code != 200):
        raise Exception("There is an issue with scraping.")

    content = response.json()
    organic_res = content["organic_results"]

    urls = []
    for res in organic_res:
        urls.append(res['url'])

    print(urls)
    print()

    # Now we are going to get the HTML/Frontend code for scraping

    for url in urls: # This function can be integrated in the other function TBH 
        html = HtmlFetcher().fetch(url)

        # Parse the HTML with claude Hiaku to extract import information like venue, address, etc

        print(html)
        print()
        events = EventExtractor(api_key=llm_api_key).extract(html, url=url)
        print(events)
        break

if __name__ == "__main__":
    pass
    # events('535 10th St NW, Atlanta, GA 30318')