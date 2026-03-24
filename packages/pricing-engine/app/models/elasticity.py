"""
Price Elasticity Estimation

Estimates how sensitive demand is to price changes using log-log regression.
ln(quantity) = alpha + beta * ln(price) + controls

beta = price elasticity of demand (typically -1.5 to -3.0 for fresh food)
"""

import numpy as np
from typing import Optional

from ..config import DEFAULT_ELASTICITY


def estimate_elasticity(
    prices: list[float],
    quantities: list[float],
    category: str = "OTHER",
) -> dict:
    """
    Estimate price elasticity from historical price-quantity pairs.

    Uses log-log OLS regression when sufficient data points exist.
    Falls back to category defaults otherwise.
    """
    if len(prices) < 20 or len(prices) != len(quantities):
        return {
            "elasticity": DEFAULT_ELASTICITY.get(category, -2.0),
            "confidence": "low",
            "method": "category_default",
            "sample_size": len(prices),
        }

    # Filter out zero/negative values
    valid = [
        (p, q) for p, q in zip(prices, quantities)
        if p > 0 and q > 0
    ]

    if len(valid) < 15:
        return {
            "elasticity": DEFAULT_ELASTICITY.get(category, -2.0),
            "confidence": "low",
            "method": "category_default",
            "sample_size": len(valid),
        }

    log_prices = np.log([v[0] for v in valid])
    log_quantities = np.log([v[1] for v in valid])

    # OLS: ln(Q) = a + b * ln(P)
    n = len(valid)
    mean_lp = np.mean(log_prices)
    mean_lq = np.mean(log_quantities)

    cov = np.sum((log_prices - mean_lp) * (log_quantities - mean_lq))
    var = np.sum((log_prices - mean_lp) ** 2)

    if var == 0:
        return {
            "elasticity": DEFAULT_ELASTICITY.get(category, -2.0),
            "confidence": "low",
            "method": "category_default",
            "sample_size": n,
        }

    beta = float(cov / var)
    alpha = float(mean_lq - beta * mean_lp)

    # R-squared
    predicted = alpha + beta * log_prices
    ss_res = np.sum((log_quantities - predicted) ** 2)
    ss_tot = np.sum((log_quantities - mean_lq) ** 2)
    r_squared = 1 - (ss_res / ss_tot) if ss_tot > 0 else 0

    # Clamp elasticity to reasonable range
    beta = max(-5.0, min(-0.1, beta))

    confidence = "high" if r_squared > 0.5 and n > 50 else "medium" if r_squared > 0.3 else "low"

    return {
        "elasticity": round(beta, 3),
        "intercept": round(alpha, 3),
        "r_squared": round(float(r_squared), 3),
        "confidence": confidence,
        "method": "log_log_ols",
        "sample_size": n,
    }
