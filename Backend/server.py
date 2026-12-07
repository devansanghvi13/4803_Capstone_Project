import logging
import os
from dotenv import load_dotenv

from urllib.parse import urlencode
from secrets import token_urlsafe

import requests
from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.responses import RedirectResponse
import uvicorn

from pydantic import BaseModel, Field
from supabase import create_client, AuthApiError

from weather.weather import get_weather
from webscraper.location import geocode, haversine_mile

from datetime import time, date, timedelta
from typing import Literal

from chatbot.chat import answer_question

from forecast.ml_helpers import (
    CATEGORIES,
    DEMO_STORE_ID,
    ForecastRequest,
    WeekForecastRequest,
    build_features,
    daily_weather,
    forecast_days,
    gbm,
    preprocessor,
)

load_dotenv()

# API Key secrets - Might want to move this lowkey to a different file for prod
SUPABASE_SECRET = os.environ.get("SUPABASE_SECRET")
SUPABASE_URL = os.environ.get("SUPABASE_URL")

app = FastAPI( # create application object
    openapi_url=None # Change this to "/openapi.json" if I want to get the /docs route, keep none for prod
)
SupabaseDB = create_client(SUPABASE_URL, SUPABASE_SECRET) # for read and writes to not have row level security errors

TRUSTED_ORIGINS = [os.environ.get("FRONTEND_URL")]

app.add_middleware(
    CORSMiddleware,
    allow_origins=TRUSTED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "X-Stocksavvy-Request"],
)

@app.middleware("http") # every time there is a call to the backend this gets run
async def protect_cookie_requests(request: Request, call_next):
    # request is the actual request that is gotten from post
    # call_next is a function that will receive request and send it to corresponding path like /login, etc

    origin = request.headers.get("origin") # get the origin 

    # check if we can trust this api request
    if request.method == "POST" and ((not origin) or (origin not in TRUSTED_ORIGINS) or (request.headers.get("X-Stocksavvy-Request") != "1")):
        return JSONResponse({"detail": "Untrusted request."}, status_code=403) # We cannot trust this post
    
    response = await call_next(request) # sends it to the path operater like /login, etc
    response.headers["Cache-Control"] = "no-store"
    return response

@app.get("/session")
async def session(request: Request):
    SupabaseClient = create_client(SUPABASE_URL, SUPABASE_SECRET)
    # This checks if the person's cookie has expired or exists
    access_token = request.cookies.get("session_id") # cookie does not exist
    if not access_token:
        raise HTTPException(status_code=401, detail="Please log in.")
    
    try:
        response = SupabaseClient.auth.get_user(access_token)

        email_verified = response.user.email_confirmed_at is not None

        return {"connected_pos": has_pos(response.user.id), "email_verified": email_verified}

    except AuthApiError:
        raise HTTPException(status_code=401, detail="Error")

class AccessToken(BaseModel):
    access_token: str

@app.post("/session")
# Creates cookie for an google sign in / up user, checks if they have connected their POS system.
async def create_cookie(cred: AccessToken, response: Response):
    SupabaseClient = create_client(SUPABASE_URL, SUPABASE_SECRET)
    try:
        result = SupabaseClient.auth.get_user(cred.access_token)

        if not result or not result.user or result.user.email_confirmed_at is None:
            raise HTTPException(status_code=401, detail="Error cannot access user.")

        response.set_cookie(key="session_id", value=cred.access_token, httponly=True, secure=True, samesite="lax", max_age=1800) # 30 minutes (1800 seconds)

        return {"connected_pos": has_pos(result.user.id), "email_verified": result.user.email_confirmed_at is not None}
    except AuthApiError:
        raise HTTPException(status_code=401, detail="Error cannot access user.")

class Credentials(BaseModel):
    email: str
    password: str

@app.post("/signup")
async def signup(cred: Credentials, response: Response):
    SupabaseClient = create_client(SUPABASE_URL, SUPABASE_SECRET)
    # This is the sign up form backend api
    email = cred.email
    password = cred.password

    try:
        credential_response = SupabaseClient.auth.sign_up(
            {
                "email": email,
                "password": password,
            }
        )
        email_verified = credential_response.user.email_confirmed_at is not None
        return {"email_verified": email_verified, "connected_pos": False}

    except AuthApiError:
        raise HTTPException(status_code=401, detail="Account already exists.")

@app.post("/login")
async def login(cred: Credentials , response: Response):
    SupabaseClient = create_client(SUPABASE_URL, SUPABASE_SECRET)
    # This is the login form backend api. Also creates a cookie for the frontend
    email = cred.email
    password = cred.password

    try:
        credential_response = SupabaseClient.auth.sign_in_with_password(
            {
                "email": email,
                "password": password,
            }
        )   

        # next get the session_token
        access_token = credential_response.session.access_token

        # secure means https only, samesite means cors is used
        response.set_cookie(key="session_id", value=access_token, httponly=True, secure=True, samesite="lax", max_age=1800) # 30 minutes (1800 seconds)

        return {"email_verified": credential_response.user.email_confirmed_at is not None, "connected_pos": has_pos(credential_response.user.id)}

    except AuthApiError:
        raise HTTPException(status_code=401, detail="Incorrect email or password.")

@app.get("/auth/google/start")
async def begin_auth_google():
    params = {
        "client_id": os.environ["GOOGLE_CLIENT_ID"],
        "response_type": "code",
        "redirect_uri": f"{os.environ.get("BACKEND_URL")}/auth/google/callback", # redirect back here
        "scope": "openid email profile",
        # Add your per-request state, PKCE challenge, and nonce here.
    }

    state = token_urlsafe(32)
    params["state"] = state  # for safety so we know that the person that started the oauth is the one signing in

    google_url = f"https://accounts.google.com/o/oauth2/v2/auth?{urlencode(params)}"
    response = RedirectResponse(google_url)
    response.set_cookie("google_oauth_state", state, httponly=True, samesite="lax",
                        max_age=300, secure=False)  # Use secure=True in production.
    
    return response # Redirect to OUR google sign in application

@app.get("/auth/google/callback")
async def callback_auth_google(
    request: Request,
    code: str | None = None,
    state: str | None = None,
    error: str | None = None,
):
    SupabaseClient = create_client(SUPABASE_URL, SUPABASE_SECRET)

    expected_state = request.cookies.get("google_oauth_state")
    if not expected_state or state != expected_state:
        raise HTTPException(status_code=400, detail="Invalid or expired Google sign-in.")

    if error:
        reason = "google_cancelled" if error == "access_denied" else "google_failed"
        redirect = RedirectResponse(f"{os.environ['FRONTEND_URL']}/login?reason={reason}", status_code=303)
        redirect.delete_cookie("google_oauth_state")
        return redirect

    if not code:
        raise HTTPException(status_code=400, detail="Google did not return an authorization code.")

    data = { # request parameters to get the google token back
        "code": code,
        "client_id": os.environ["GOOGLE_CLIENT_ID"],
        "client_secret": os.environ["GOOGLE_CLIENT_SECRET"],
        "redirect_uri": f"{os.environ.get("BACKEND_URL")}/auth/google/callback",
        "grant_type": "authorization_code",
    }

    try:
        google_response = requests.post(
            "https://oauth2.googleapis.com/token",
            data=data,
            timeout=10,
        )
        google_response.raise_for_status()

    except requests.RequestException as exc:
        raise HTTPException(
            status_code=502,
            detail="Could not complete Google sign-in. Please try again.",
        ) from exc

    google_id_token = google_response.json().get("id_token") # this is the id_token is temporary
    if not google_id_token:
        raise HTTPException(status_code=502, detail="Google did not return an ID token.")

    # Pass google_id_token to Supabase next.
    google_tokens = google_response.json()

    credentials = {
        "provider": "google",
        "token": google_tokens["id_token"],
    }

    if google_tokens.get("access_token"):
        credentials["access_token"] = google_tokens["access_token"]

    auth_response = SupabaseClient.auth.sign_in_with_id_token(credentials)
    session_token = auth_response.session.access_token

    destination = "/home" if has_pos(auth_response.user.id) else "/connectPOS"
    redirect = RedirectResponse(f"{os.environ['FRONTEND_URL']}{destination}")

    redirect.set_cookie( # create the session_id cookie
        "session_id",
        session_token,
        httponly=True,
        secure=True,
        samesite="lax",
        max_age=1800,
    )

    redirect.delete_cookie("google_oauth_state")

    return redirect 


class EmailVerify(BaseModel):
    email: str
    code: str

@app.post("/email/verify")
async def verify_email(verify: EmailVerify, response: Response):
    # This backend api verifies a user's email with an OTP code (6 digits in supabase)
    SupabaseClient = create_client(SUPABASE_URL, SUPABASE_SECRET)
    try:
        emailResponse = SupabaseClient.auth.verify_otp({
            'email': verify.email,
            'token': verify.code,
            'type': 'email',
        })
        access_token = emailResponse.session.access_token
        response.set_cookie(key="session_id", value=access_token, httponly=True, secure=True, samesite="lax", max_age=1800) # 30 minutes (1800 seconds)
        return {"email_verified": True}
    
    except AuthApiError:
        raise HTTPException(status_code=401, detail="Incorrect code, try again.")

class Email(BaseModel):
    email: str

@app.post("/email/resend")
async def resend_email(body: Email):
    SupabaseClient = create_client(SUPABASE_URL, SUPABASE_SECRET)
    email = body.email
    try:
        SupabaseClient.auth.resend({
            "type": "signup",
            "email": email
        })
    except:
        raise HTTPException(status_code=401, detail="Could not resend code at this time.")


@app.post("/logout", status_code=204)
def logout(request: Request, response: Response):
    # When a user logs out it deletes their cookie from the frontend
    if request.cookies.get("session_id"):
        response.delete_cookie(
            key="session_id",
            secure=True, 
            samesite="lax"
        )
    return

@app.post("/clover/start") # Step 1
async def clover_begin(request: Request):
    SupabaseClient = create_client(SUPABASE_URL, SUPABASE_SECRET)
    # Check the login first, so an expired session is caught before the person leaves for Clover
    try:
        user_response = SupabaseClient.auth.get_user(request.cookies.get("session_id") or "")
    except AuthApiError:
        user_response = None
    if not user_response or not user_response.user:
        raise HTTPException(status_code=401, detail="Your session expired. Please log in again.")

    # This is where the merchant ID will be received
    CLOVER_APP_ID = os.environ.get("CLOVER_APP_ID")
    BACKEND_URL = os.environ.get("BACKEND_URL")

    # Change this url from sandbox later
    redirect = f"https://sandbox.dev.clover.com/oauth/v2/authorize?client_id={CLOVER_APP_ID}&redirect_uri={BACKEND_URL}/clover/callback"
    return {"authorization_url" : redirect}


@app.get("/clover/launch") # Step 2
async def clover_launch(merchant_id: str):
    # Change this url from sandbox later
    return RedirectResponse(f"https://sandbox.dev.clover.com/oauth/v2/authorize?client_id={os.environ["CLOVER_APP_ID"]}&merchant_id={merchant_id}&redirect_uri={f"{os.environ["BACKEND_URL"]}/clover/callback"}")

@app.get("/clover/callback") # Step 3
async def clover_connected(merchant_id: str, employee_id: str, client_id: str, code: str, request: Request):
    SupabaseClient = create_client(SUPABASE_URL, SUPABASE_SECRET)
    expired = RedirectResponse(f"{os.environ.get("FRONTEND_URL")}/login?reason=session_expired", status_code=303)
    token = request.cookies.get("session_id")
    if not token:
        return expired

    try:
        user_response = SupabaseClient.auth.get_user(token)
    except AuthApiError:
        return expired
    if not user_response or not user_response.user:
        return expired

    try:
        data = requests.post(
            "https://apisandbox.dev.clover.com/oauth/v2/token",
            json={
                "client_id": os.environ["CLOVER_APP_ID"],
                "client_secret": os.environ["CLOVER_APP_SECRET"],
                "code": code,
            }
        )

        token = data.json()["access_token"] # This + merchant_id is how I will get the data

        SupabaseDB.table("pos_information").upsert({
            "UUID": user_response.user.id,
            "merchant_id": merchant_id, # needed also called mId
            "pos_type": "Clover",
            "token": token # needed also called bearer
        }).execute()

        await dummy_create_store(request) # TODO: CHANGE THIS FUNCTION FROM DUMMPY DATA 

    except:
        raise HTTPException(status_code=502, detail="Backend error occured.")

    return RedirectResponse(f"{os.environ.get('FRONTEND_URL')}/home")


@app.get("/weather")
async def weather(lat: float, lon: float):
    try:
        return await get_weather(lat, lon) # this returns a pandas dataframe, look at weather.py for more details
    except Exception as error:
        raise HTTPException(status_code=502, detail="Could not load the weather forecast.") from error

@app.get("/store/details")
async def store_details(requests: Request): # get the store details from backend
    SupabaseClient = create_client(SUPABASE_URL, SUPABASE_SECRET)
    session_id = requests.cookies.get("session_id")
    try:
        db_response = SupabaseClient.auth.get_user(session_id)
        UUID = db_response.user.id

        columns = [
            "store_name",
            "store_address",
            "store_lat",
            "store_lon",
            "monday_open",
            "monday_close",
            "tuesday_open",
            "tuesday_close",
            "wednesday_open",
            "wednesday_close",
            "thursday_open",
            "thursday_close",
            "friday_open",
            "friday_close",
            "saturday_open",
            "saturday_close",
            "sunday_open",
            "sunday_close",
        ]
        store_data = SupabaseDB.table("store_data").select(*columns).eq("UUID", UUID).execute().data[0]
        return store_data
    except:
        raise HTTPException(status_code=502, detail="Error: Store does not exist.")

@app.get("/events")
async def get_events(lat: float, long: float, start_date: date, end_date: date):
    if end_date <= start_date:
        raise HTTPException(status_code=400, detail="end_date must be after start_date.")

    return events_near(lat, long, start_date, end_date)

@app.post("/forecast") # this is the predictive model post request
async def forecast_demand(req: ForecastRequest):
    try:
        X = build_features(req)
    except KeyError:
        raise HTTPException(status_code=404, detail="No sales history for that store and product.")

    day = X["day"].iloc[0]
    X = preprocessor.transform(X).fillna(0)
    prediction = max(float(gbm.predict(X)[0]), 0.0)

    return {
        "store_id": req.store_id,
        "product_category": req.product_category,
        "date": str(day.date()),
        "predicted_qty": round(prediction, 2),
    }


@app.post("/forecast/week") # predictions per category for the next `days` days at the store's location
def forecast_week(req: WeekForecastRequest): # plain def: the weather call blocks, so FastAPI runs this in a thread
    if not 1 <= req.days <= 16: # Open-Meteo forecasts at most 16 days ahead
        raise HTTPException(status_code=400, detail="days must be between 1 and 16.")
    try:
        weather = daily_weather(req.lat, req.lon, req.days)
    except Exception as error:
        raise HTTPException(status_code=502, detail="Could not load the weather forecast.") from error

    forecasts = forecast_days(DEMO_STORE_ID, req.categories or CATEGORIES, weather)
    if not forecasts:
        raise HTTPException(status_code=404, detail="No sales history for those categories.")
    return {"store_id": DEMO_STORE_ID, "forecasts": forecasts}

class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=2000)

class ChatRequest(BaseModel):
    messages: list[ChatMessage] = Field(min_length=1, max_length=20) # the whole conversation so far, oldest first

@app.post("/chat")
def chatbot(req: ChatRequest, request: Request): # plain def: the model and data calls block, so FastAPI runs this in a thread
    if req.messages[-1].role != "user":
        raise HTTPException(status_code=400, detail="The last message must be from the user.")

    store = current_store(request) # the logged-in user's own store, so the tools below can only see that store

    # Each tool the model may call. The names match TOOLS in chat.py.
    tools = {
        "get_store": lambda: store,
        "get_forecast": lambda days=7: forecast_days(DEMO_STORE_ID, CATEGORIES, daily_weather(store["store_lat"], store["store_lon"], clamp_days(days))),
        "get_weather": lambda days=7: daily_weather(store["store_lat"], store["store_lon"], clamp_days(days)),
        "get_events": lambda days=7: events_near(store["store_lat"], store["store_lon"], date.today(), date.today() + timedelta(days=clamp_days(days))),
    }

    try:
        reply = answer_question([message.model_dump() for message in req.messages], tools)
    except Exception as error:
        logging.exception("Assistant request failed") # the browser only sees a 502, so the cause goes in the server log
        raise HTTPException(status_code=502, detail="The assistant is unavailable right now.") from error
    return {"reply": reply}

# HELPER FUNCTIONS TODO: Move to different files eventually

def current_store(request: Request) -> dict:
    # The store row of whoever is logged in (401 if the session is missing or expired)
    try:
        user = create_client(SUPABASE_URL, SUPABASE_SECRET).auth.get_user(request.cookies.get("session_id") or "").user
        store = SupabaseDB.table("store_data").select("*").eq("UUID", user.id).execute().data[0]
    except Exception:
        raise HTTPException(status_code=401, detail="Please log in.")
    store.pop("UUID") # the model has no use for the account id
    return store

def clamp_days(days) -> int:
    return min(max(int(days), 1), 14) # Open-Meteo forecasts at most 16 days ahead, the app shows 14

def events_near(lat: float | str, long: float | str, start_date: date, end_date: date) -> list[dict]:
    # Store profiles may contain decimal strings; both the RPC and distance math need numbers.
    lat, long = float(lat), float(long)
    response = SupabaseDB.rpc("nearby_events",
                   {
                    "lat": lat,
                    "long": long,
                   }
                ).gte("local_date", start_date.isoformat()).lt("local_date", end_date.isoformat()).execute()

    events = []
    for row in response.data:
        event_long, event_lat = row["long"], row["lat"]
        row["distance_apart"] = haversine_mile(event_lat, event_long, lat, long)
        events.append(row)
    return events

async def dummy_create_store(request: Request):
    # This is for the demo
    # If we go further with the project we can pull the data from POS
    SupabaseClient = create_client(SUPABASE_URL, SUPABASE_SECRET)

    access_token = request.cookies.get("session_id")
    response = SupabaseClient.auth.get_user(access_token)

    UUID = response.user.id

    # DUMMY DATA
    open = time(8, 0, 0) # open at 8am
    close = time(18, 0, 0) # close at 6pm
    name = "Sublime Café"
    address = "535 10th St NW, Atlanta, GA 30318"
    lat, lon = geocode(address)

    try:
        SupabaseDB.table("store_data").upsert({
            # Necessary information
            "UUID" : UUID,
            "store_name" : name,
            "store_address": address,
            "store_lat": lat,
            "store_lon": lon,

            # Times the store opens/closes every week
            "monday_open" : open,
            "monday_close" : close,

            "tuesday_open" : open,
            "tuesday_close" : close,

            "wednesday_open" : open,
            "wednesday_close" : close,

            "thursday_open" : open,
            "thursday_close" : close,

            "friday_open" : open,
            "friday_close" : close,

            "saturday_open" : open,
            "saturday_close" : close,

            "sunday_open" : open,
            "sunday_close" : close,


        }).execute()
    except:
        raise HTTPException(status_code=502, detail="Failed to add dummy store into the database.")
    
def has_pos(user_id: str) -> bool:
    return bool(SupabaseDB.table("pos_information").select("UUID").eq("UUID", user_id).execute().data)

if __name__ == "__main__":
    uvicorn.run("server:app", host="0.0.0.0", port=8000, reload=True)
