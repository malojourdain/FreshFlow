"""
Waste Prediction Module

Predicts the probability that a product batch will result in waste
based on current sales velocity, remaining shelf life, and historical patterns.
"""

import numpy as np
from dataclasses import dataclass


@dataclass
class WastePredictionInput:
    quantity_remaining: int
    days_remaining: float
    current_velocity: float      # units/day actual
    expected_velocity: float     # units/day forecast
    historical_waste_rate: float  # category historical waste rate (0-1)
    current_discount_pct: float


def predict_waste_probability(input_data: WastePredictionInput) -> dict:
    """
    Predict the probability of waste for a product batch.

    Uses a simple logistic model combining:
    - Inventory coverage ratio (stock / projected sales)
    - Velocity ratio (actual vs expected)
    - Historical waste rate for the category
    """
    if input_data.quantity_remaining <= 0:
        return {
            "waste_probability": 0.0,
            "expected_waste_units": 0,
            "risk_level": "none",
            "recommendation": "Fully sold",
        }

    if input_data.days_remaining <= 0:
        return {
            "waste_probability": 1.0,
            "expected_waste_units": input_data.quantity_remaining,
            "risk_level": "critical",
            "recommendation": "Product expired — log as waste",
        }

    # Projected sales at current velocity
    projected_sales = input_data.current_velocity * input_data.days_remaining
    coverage_ratio = input_data.quantity_remaining / max(projected_sales, 0.01)

    # Velocity ratio: how actual compares to expected
    velocity_ratio = (
        input_data.current_velocity / max(input_data.expected_velocity, 0.01)
    )

    # Logistic function for waste probability
    # Higher coverage ratio = more waste risk
    # Lower velocity ratio = more waste risk
    z = (
        2.0 * (coverage_ratio - 1.0)   # centered at 1.0 (balanced)
        - 1.5 * (velocity_ratio - 1.0)  # penalty for underperformance
        + 0.5 * input_data.historical_waste_rate
        - 0.02 * input_data.current_discount_pct  # discounts help
    )

    waste_prob = 1.0 / (1.0 + np.exp(-z))
    waste_prob = float(np.clip(waste_prob, 0, 1))

    expected_waste = round(input_data.quantity_remaining * waste_prob)

    if waste_prob < 0.15:
        risk_level = "low"
        recommendation = "On track — maintain current pricing"
    elif waste_prob < 0.35:
        risk_level = "moderate"
        recommendation = "Consider increasing discount by 10-15%"
    elif waste_prob < 0.6:
        risk_level = "high"
        recommendation = "Aggressive markdown recommended (25%+ discount)"
    else:
        risk_level = "critical"
        recommendation = "Emergency pricing — maximize sell-through immediately"

    return {
        "waste_probability": round(waste_prob, 3),
        "expected_waste_units": expected_waste,
        "risk_level": risk_level,
        "recommendation": recommendation,
        "factors": {
            "coverage_ratio": round(coverage_ratio, 2),
            "velocity_ratio": round(velocity_ratio, 2),
            "days_remaining": round(input_data.days_remaining, 1),
        },
    }
