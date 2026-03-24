"""
FreshFlow Pricing Engine — Core Optimization

The optimizer finds the price that maximizes a multi-objective function:
  Objective = w1 * SellThroughProbability + w2 * GrossMarginPreserved - w3 * WasteRisk

Subject to constraints:
  - price >= cost_price (or configurable floor)
  - price <= base_price
  - price changes are monotonically decreasing (enforced at the API layer)
"""

import numpy as np
from scipy.optimize import minimize_scalar
from dataclasses import dataclass
from typing import Optional

from ..config import DEFAULT_ELASTICITY


@dataclass
class PricingContext:
    base_price: float
    cost_price: float
    life_fraction: float        # 0.0 (expired) to 1.0 (just stocked)
    quantity_remaining: int
    daily_demand_forecast: float
    price_elasticity: float
    days_remaining: float
    current_velocity: float
    expected_velocity: float
    margin_weight: float = 0.4
    waste_weight: float = 0.4
    throughput_weight: float = 0.2


def get_elasticity(category: str, override: Optional[float] = None) -> float:
    if override is not None:
        return override
    return DEFAULT_ELASTICITY.get(category, -2.0)


def compute_optimal_price(ctx: PricingContext) -> dict:
    """
    Compute the optimal price for a single product batch.

    Uses scipy scalar minimization for a 1D bounded optimization.
    Returns optimal price and supporting metrics.
    """
    if ctx.days_remaining <= 0 or ctx.quantity_remaining <= 0:
        return {
            "optimal_price": ctx.cost_price,
            "discount_pct": round((1 - ctx.cost_price / ctx.base_price) * 100, 2),
            "sell_through_prob": 0.0,
            "margin_preserved_pct": 0.0,
            "waste_risk_pct": 100.0,
            "projected_daily_demand": 0.0,
            "days_to_clear": float("inf"),
            "confidence": "low",
        }

    def demand_at_price(price: float) -> float:
        """Estimate demand using constant elasticity model."""
        if ctx.base_price <= 0:
            return ctx.daily_demand_forecast
        pct_change = (price - ctx.base_price) / ctx.base_price
        return max(0, ctx.daily_demand_forecast * (1 + ctx.price_elasticity * pct_change))

    def sell_through_probability(price: float) -> float:
        projected_daily = demand_at_price(price)
        if projected_daily <= 0:
            return 0.0
        days_to_clear = ctx.quantity_remaining / projected_daily
        if days_to_clear <= ctx.days_remaining:
            return 1.0
        return min(1.0, ctx.days_remaining / days_to_clear)

    def margin_score(price: float) -> float:
        price_range = ctx.base_price - ctx.cost_price
        if price_range <= 0:
            return 0.0
        return max(0.0, min(1.0, (price - ctx.cost_price) / price_range))

    def waste_risk(price: float) -> float:
        projected = demand_at_price(price) * ctx.days_remaining
        unsold = max(0, ctx.quantity_remaining - projected)
        return unsold / max(ctx.quantity_remaining, 1)

    def negative_objective(price: float) -> float:
        score = (
            ctx.throughput_weight * sell_through_probability(price)
            + ctx.margin_weight * margin_score(price)
            - ctx.waste_weight * waste_risk(price)
        )
        return -score

    # Bounded scalar optimization is faster than L-BFGS-B for 1D
    result = minimize_scalar(
        negative_objective,
        bounds=(ctx.cost_price, ctx.base_price),
        method="bounded",
    )

    optimal_price = round(result.x, 2)
    discount_pct = round((1 - optimal_price / ctx.base_price) * 100, 2)
    demand = demand_at_price(optimal_price)

    return {
        "optimal_price": optimal_price,
        "discount_pct": max(0, discount_pct),
        "sell_through_prob": round(sell_through_probability(optimal_price), 3),
        "margin_preserved_pct": round(margin_score(optimal_price) * 100, 1),
        "waste_risk_pct": round(waste_risk(optimal_price) * 100, 1),
        "projected_daily_demand": round(demand, 1),
        "days_to_clear": round(ctx.quantity_remaining / max(demand, 0.01), 1),
        "confidence": "high" if ctx.daily_demand_forecast > 0.5 else "low",
    }


def simulate_price_curve(
    base_price: float,
    cost_price: float,
    shelf_life_days: int,
    quantity: int,
    category: str = "OTHER",
    margin_weight: float = 0.4,
    waste_weight: float = 0.4,
    throughput_weight: float = 0.2,
) -> dict:
    """Generate a full price curve simulation over the product's shelf life."""
    elasticity = get_elasticity(category)
    daily_demand = quantity / max(shelf_life_days, 1)
    curve = []
    remaining = quantity
    total_revenue = 0.0

    for day in range(shelf_life_days + 1):
        days_remaining = shelf_life_days - day
        life_fraction = days_remaining / shelf_life_days if shelf_life_days > 0 else 0

        ctx = PricingContext(
            base_price=base_price,
            cost_price=cost_price,
            life_fraction=life_fraction,
            quantity_remaining=remaining,
            daily_demand_forecast=daily_demand,
            price_elasticity=elasticity,
            days_remaining=days_remaining,
            current_velocity=daily_demand,
            expected_velocity=daily_demand,
            margin_weight=margin_weight,
            waste_weight=waste_weight,
            throughput_weight=throughput_weight,
        )

        result = compute_optimal_price(ctx)
        price = result["optimal_price"]

        # Simulate sales for the day
        daily_sold = min(remaining, round(result["projected_daily_demand"]))
        total_revenue += price * daily_sold
        remaining = max(0, remaining - daily_sold)

        curve.append({
            "day": day,
            "price": price,
            "discount_pct": result["discount_pct"],
            "projected_remaining": remaining,
            "sell_through_prob": result["sell_through_prob"],
        })

    max_revenue = base_price * quantity
    actual_cost = cost_price * quantity
    waste_pct = (remaining / max(quantity, 1)) * 100

    return {
        "price_curve": curve,
        "expected_revenue": round(total_revenue, 2),
        "expected_waste_pct": round(waste_pct, 1),
        "expected_margin_pct": round(
            ((total_revenue - actual_cost) / max(total_revenue, 0.01)) * 100, 1
        ),
    }
