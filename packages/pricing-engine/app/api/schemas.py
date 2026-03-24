from pydantic import BaseModel, Field
from typing import Optional


class PricingRequest(BaseModel):
    """Single product batch pricing request."""
    inventory_id: str
    product_id: str
    base_price: float = Field(gt=0)
    cost_price: float = Field(gt=0)
    days_total: float = Field(gt=0)
    days_remaining: float = Field(ge=0)
    quantity_remaining: int = Field(ge=0)
    daily_demand_forecast: float = Field(ge=0, default=1.0)
    current_velocity: float = Field(ge=0, default=0.0)
    expected_velocity: float = Field(ge=0, default=1.0)
    category: str = "OTHER"
    price_elasticity: Optional[float] = None
    margin_weight: float = Field(ge=0, le=1, default=0.4)
    waste_weight: float = Field(ge=0, le=1, default=0.4)
    throughput_weight: float = Field(ge=0, le=1, default=0.2)


class PricingResponse(BaseModel):
    """Pricing result for a single product batch."""
    inventory_id: str
    product_id: str
    optimal_price: float
    discount_pct: float
    sell_through_prob: float
    margin_preserved_pct: float
    waste_risk_pct: float
    projected_daily_demand: float
    days_to_clear: float
    confidence: str


class BatchPricingRequest(BaseModel):
    """Batch pricing request for multiple items."""
    items: list[PricingRequest]


class BatchPricingResponse(BaseModel):
    """Batch pricing results."""
    results: list[PricingResponse]
    processing_time_ms: float


class SimulationRequest(BaseModel):
    """Price curve simulation for a hypothetical product."""
    base_price: float = Field(gt=0)
    cost_price: float = Field(gt=0)
    shelf_life_days: int = Field(gt=0)
    quantity: int = Field(gt=0)
    category: str = "OTHER"
    margin_weight: float = 0.4
    waste_weight: float = 0.4
    throughput_weight: float = 0.2


class SimulationPoint(BaseModel):
    day: int
    price: float
    discount_pct: float
    projected_remaining: int
    sell_through_prob: float


class SimulationResponse(BaseModel):
    price_curve: list[SimulationPoint]
    expected_revenue: float
    expected_waste_pct: float
    expected_margin_pct: float


class HealthResponse(BaseModel):
    status: str
    version: str
