"""
Predictive Resource Allocation Model
Uses Facebook Prophet to forecast future resource needs based on historical data.
"""
from typing import List, Dict
from datetime import date, timedelta

def run_forecast(data: List[Dict], periods: int = 30) -> List[Dict]:
    """
    Run Prophet time-series forecast.
    
    data: [{"ds": "2024-01-01", "y": 100.0}, ...]
    returns: [{"ds": "2024-02-01", "yhat": 120.0, "yhat_lower": 100, "yhat_upper": 140}, ...]
    """
    try:
        from prophet import Prophet
        import pandas as pd
        
        df = pd.DataFrame(data)
        df["ds"] = pd.to_datetime(df["ds"])
        df["y"] = pd.to_numeric(df["y"])
        
        model = Prophet(yearly_seasonality=True, weekly_seasonality=False, daily_seasonality=False)
        model.fit(df)
        
        future = model.make_future_dataframe(periods=periods, freq="D")
        forecast = model.predict(future)
        
        result = forecast[["ds", "yhat", "yhat_lower", "yhat_upper"]].tail(periods)
        return [
            {
                "ds": str(row["ds"].date()),
                "yhat": round(float(row["yhat"]), 2),
                "yhat_lower": round(float(row["yhat_lower"]), 2),
                "yhat_upper": round(float(row["yhat_upper"]), 2),
            }
            for _, row in result.iterrows()
        ]
    except ImportError:
        # Fallback: simple linear trend if Prophet not installed
        return _linear_forecast(data, periods)

def _linear_forecast(data: List[Dict], periods: int) -> List[Dict]:
    """Simple linear extrapolation fallback."""
    if not data:
        return []
    values = [d["y"] for d in data]
    if len(values) >= 2:
        trend = (values[-1] - values[0]) / max(1, len(values) - 1)
    else:
        trend = 0
    last_val = values[-1] if values else 0
    last_date = date.fromisoformat(data[-1]["ds"]) if data else date.today()
    results = []
    for i in range(1, periods + 1):
        projected = last_val + trend * i
        forecast_date = last_date + timedelta(days=i)
        results.append({
            "ds": str(forecast_date),
            "yhat": round(projected, 2),
            "yhat_lower": round(projected * 0.85, 2),
            "yhat_upper": round(projected * 1.15, 2),
        })
    return results
