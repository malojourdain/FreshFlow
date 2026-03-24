"""
Demand Forecasting Module

Uses seasonal decomposition and simple time-series forecasting.
In production, this would use Facebook Prophet or statsmodels ARIMA.
For the initial build, we use a simpler approach with seasonal factors.
"""

import numpy as np
from dataclasses import dataclass
from typing import Optional


@dataclass
class ForecastInput:
    product_id: str
    store_id: str
    historical_daily_sales: list[float]  # past 90+ days
    day_of_week: int  # 0=Monday
    week_of_year: int
    is_holiday: bool = False
    has_promotion: bool = False
    current_discount_pct: float = 0.0


# Day-of-week seasonal factors (indexed 0=Mon through 6=Sun)
DOW_FACTORS = {
    "PRODUCE": [0.85, 0.90, 0.95, 1.00, 1.15, 1.20, 0.95],
    "DAIRY": [0.90, 0.90, 0.95, 1.00, 1.10, 1.15, 1.00],
    "MEAT": [0.80, 0.85, 0.90, 1.00, 1.15, 1.25, 1.05],
    "BAKERY": [0.90, 0.95, 0.95, 1.00, 1.10, 1.15, 0.95],
    "DELI": [0.85, 0.90, 0.90, 1.00, 1.15, 1.20, 1.00],
    "SEAFOOD": [0.75, 0.80, 0.85, 1.00, 1.20, 1.30, 1.10],
    "READY_MEALS": [1.10, 1.00, 1.00, 1.00, 1.05, 0.95, 0.90],
    "DEFAULT": [0.90, 0.90, 0.95, 1.00, 1.10, 1.15, 1.00],
}


def forecast_demand(input_data: ForecastInput, category: str = "DEFAULT") -> dict:
    """
    Generate a 14-day demand forecast.

    Uses exponentially weighted moving average of historical sales,
    adjusted for day-of-week seasonality.
    """
    history = input_data.historical_daily_sales

    if len(history) < 7:
        # Insufficient data — return naive estimate
        avg = np.mean(history) if history else 1.0
        return {
            "product_id": input_data.product_id,
            "store_id": input_data.store_id,
            "forecasts": [
                {
                    "day_offset": i,
                    "expected_units": round(float(avg), 2),
                    "confidence_low": round(float(avg * 0.5), 2),
                    "confidence_high": round(float(avg * 1.5), 2),
                }
                for i in range(14)
            ],
            "model_version": "naive-v1",
            "confidence": "low",
        }

    # Exponentially weighted moving average (alpha = 0.3)
    weights = np.exp(-0.3 * np.arange(len(history)))[::-1]
    weights /= weights.sum()
    base_forecast = float(np.dot(history, weights))

    # Day-of-week adjustment
    dow_factors = DOW_FACTORS.get(category, DOW_FACTORS["DEFAULT"])

    # Standard deviation for confidence intervals
    std = float(np.std(history[-30:])) if len(history) >= 30 else float(np.std(history))

    forecasts = []
    for i in range(14):
        dow = (input_data.day_of_week + i) % 7
        seasonal_factor = dow_factors[dow]

        expected = base_forecast * seasonal_factor

        # Promotion boost
        if input_data.has_promotion:
            expected *= 1.3

        # Holiday effect
        if input_data.is_holiday:
            expected *= 0.7  # Most fresh food categories dip on holidays

        forecasts.append({
            "day_offset": i,
            "expected_units": round(expected, 2),
            "confidence_low": round(max(0, expected - 1.96 * std * seasonal_factor), 2),
            "confidence_high": round(expected + 1.96 * std * seasonal_factor, 2),
        })

    return {
        "product_id": input_data.product_id,
        "store_id": input_data.store_id,
        "forecasts": forecasts,
        "model_version": "ewma-seasonal-v1",
        "confidence": "high" if len(history) >= 60 else "medium",
    }
