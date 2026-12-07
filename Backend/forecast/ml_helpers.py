from pathlib import Path

import joblib
import openmeteo_requests
import pandas as pd
from pydantic import BaseModel

# loading ML preporsser and model as well as dataset
FORECAST_DIR = Path(__file__).parent
WEATHER_COLUMNS = ["temperature_2m_max", "temperature_2m_min", "temperature_2m_mean", "snowfall_sum", "rain_sum"]

preprocessor = joblib.load(FORECAST_DIR / "models" / "preprocessor.joblib")
gbm = joblib.load(FORECAST_DIR / "models" / "gbm.joblib")
# quantile models (10th / 90th percentile) for a likely range, trained at the end of ml_pipeline.ipynb
gbm_q10 = joblib.load(FORECAST_DIR / "models" / "gbm_q10.joblib")
gbm_q90 = joblib.load(FORECAST_DIR / "models" / "gbm_q90.joblib")

sales = pd.read_csv(FORECAST_DIR / "dataset.csv", index_col=0, parse_dates=True)
sales["revenue"] = sales["unit_price"] * sales["transaction_qty"]
daily = (
    sales.groupby(["store_id", "product_category", sales.index.normalize().rename("day")])
         .agg(qty=("transaction_qty", "sum"), n_txn=("transaction_qty", "size"), revenue=("revenue", "sum"))
)
daily["price"] = daily["revenue"] / daily["qty"]

# Real stores have no sales history yet, so every store is forecast from this one (Lower Manhattan)
DEMO_STORE_ID = 5
CATEGORIES = sorted(daily.loc[DEMO_STORE_ID].index.get_level_values("product_category").unique())

#simple dataclass to keep clean
class ForecastRequest(BaseModel):
    store_id: int
    product_category: str
    temperature_2m_max: float
    temperature_2m_min: float
    temperature_2m_mean: float
    snowfall_sum: float
    rain_sum: float


class WeekForecastRequest(BaseModel):
    lat: float
    lon: float
    categories: list[str] | None = None  # None = every category
    days: int = 14                       # today plus 13 days: covers this week and next on Predictions


def features_row(store_id: int, category: str, hist: pd.DataFrame, day: pd.Timestamp, weather) -> dict:
    # last 7 calendar days, missing days = 0 sales (same as training)
    last7 = hist.reindex(pd.date_range(day - pd.Timedelta(days=7), periods=7, freq="D")).fillna(0)
    qty = last7["qty"]
    return {
        "store_id": store_id,
        "product_category": category,
        "day": day,
        "prev_qty_1d": qty.iloc[-1],
        "prev_txn_1d": last7["n_txn"].iloc[-1],
        "qty_avg_3d": qty.iloc[-3:].mean(),
        "qty_avg_5d": qty.iloc[-5:].mean(),
        "qty_min_7d": qty.min(),
        "qty_max_7d": qty.max(),
        "qty_lag_7d": qty.iloc[0],
        "qty_std_7d": qty.std(),
        "dow": day.dayofweek,
        "price": hist["price"].iloc[-1],
        **{c: weather[c] for c in WEATHER_COLUMNS},
    }


def to_model_input(rows: list[dict]) -> pd.DataFrame:
    return preprocessor.transform(pd.DataFrame(rows).reindex(columns=preprocessor.feature_names_in_)).fillna(0)


def build_features(req: ForecastRequest) -> pd.DataFrame:
    hist = daily.loc[(req.store_id, req.product_category)]   # KeyError if no history
    day = hist.index.max() + pd.Timedelta(days=1)             # predict the day after the last sale
    weather = {c: getattr(req, c) for c in WEATHER_COLUMNS}
    return pd.DataFrame([features_row(req.store_id, req.product_category, hist, day, weather)]).reindex(columns=preprocessor.feature_names_in_)


def daily_weather(lat: float, lon: float, days: int) -> list[dict]:
    # Same daily variables and units as pull_weather_data.ipynb used for the training data
    response = openmeteo_requests.Client().weather_api("https://api.open-meteo.com/v1/forecast", params={
        "latitude": lat,
        "longitude": lon,
        "daily": WEATHER_COLUMNS,
        "temperature_unit": "fahrenheit",
        "precipitation_unit": "inch",
        "timezone": "auto",
        "forecast_days": days,
    })[0]
    data = response.Daily()
    first = pd.to_datetime(data.Time() + response.UtcOffsetSeconds(), unit="s").normalize()  # the store's local today
    values = {c: data.Variables(i).ValuesAsNumpy() for i, c in enumerate(WEATHER_COLUMNS)}
    return [
        {"date": first + pd.Timedelta(days=d), **{c: float(values[c][d]) for c in WEATHER_COLUMNS}}
        for d in range(days)
    ]


def confidence(qty: float, low: float, high: float) -> str:
    width = (high - low) / max(qty, 1.0)  # likely range as a share of the prediction
    return "High" if width < 0.4 else "Medium" if width < 0.8 else "Low"


def forecast_days(store_id: int, categories: list[str], weather_days: list[dict]) -> dict[str, list[dict]]:
    # Recursive forecast: each day's prediction is written into the history as that day's sales,
    # so it feeds the lag features of the days after it.
    histories, per_txn = {}, {}
    shift = weather_days[0]["date"] - pd.Timedelta(days=1)
    for category in categories:
        if (store_id, category) not in daily.index.droplevel("day"):
            continue
        hist = daily.loc[(store_id, category)].copy()
        # Slide the 2023 history so it ends yesterday; the day of week then matches the real dates
        hist.index = hist.index + (shift - hist.index.max())
        histories[category] = hist
        per_txn[category] = hist["qty"].sum() / max(hist["n_txn"].sum(), 1)  # to estimate n_txn for predicted days

    if not histories:
        return {}

    results = {category: [] for category in histories}
    for weather in weather_days:
        day = weather["date"]
        names = list(histories)
        X = to_model_input([features_row(store_id, c, histories[c], day, weather) for c in names])
        for category, qty, low, high in zip(names, gbm.predict(X), gbm_q10.predict(X), gbm_q90.predict(X)):
            qty = max(float(qty), 0.0)
            low, high = min(max(float(low), 0.0), qty), max(float(high), qty)  # keep the range around the prediction
            hist = histories[category]
            hist.loc[day, ["qty", "n_txn", "price"]] = [qty, qty / per_txn[category], hist["price"].iloc[-1]]
            results[category].append({
                "date": str(day.date()),
                "qty": round(qty, 1),
                "low": round(low, 1),
                "high": round(high, 1),
                "confidence": confidence(qty, low, high),
            })
    return results
