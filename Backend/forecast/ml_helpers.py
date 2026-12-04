from pathlib import Path

import joblib
import pandas as pd
from pydantic import BaseModel

# loading ML preporsser and model as well as dataset
FORECAST_DIR = Path(__file__).parent
WEATHER_COLUMNS = ["temperature_2m_max", "temperature_2m_min", "temperature_2m_mean", "snowfall_sum", "rain_sum"]

preprocessor = joblib.load(FORECAST_DIR / "models" / "preprocessor.joblib")
gbm = joblib.load(FORECAST_DIR / "models" / "gbm.joblib")

sales = pd.read_csv(FORECAST_DIR / "dataset.csv", index_col=0, parse_dates=True)
sales["revenue"] = sales["unit_price"] * sales["transaction_qty"]
daily = (
    sales.groupby(["store_id", "product_category", sales.index.normalize().rename("day")])
         .agg(qty=("transaction_qty", "sum"), n_txn=("transaction_qty", "size"), revenue=("revenue", "sum"))
)
daily["price"] = daily["revenue"] / daily["qty"]

#simple dataclass to keep clean
class ForecastRequest(BaseModel):
    store_id: int
    product_category: str
    temperature_2m_max: float
    temperature_2m_min: float
    temperature_2m_mean: float
    snowfall_sum: float
    rain_sum: float


def build_features(req: ForecastRequest) -> pd.DataFrame:
    hist = daily.loc[(req.store_id, req.product_category)]   # KeyError if no history
    day = hist.index.max() + pd.Timedelta(days=1)             # predict the day after the last sale

    # last 7 calendar days, missing days = 0 sales (same as training)
    last7 = hist.reindex(pd.date_range(day - pd.Timedelta(days=7), periods=7, freq="D")).fillna(0)
    qty = last7["qty"]

    row = {
        "store_id": req.store_id,
        "product_category": req.product_category,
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
        **{c: getattr(req, c) for c in WEATHER_COLUMNS},
    }
    return pd.DataFrame([row]).reindex(columns=preprocessor.feature_names_in_)
