from supabase import create_client, Client
import os
from dotenv import load_dotenv
import openmeteo_requests

load_dotenv()

import pandas as pd
import requests_cache
from retry_requests import retry


