import time
from fastapi import APIRouter, Header, HTTPException

from .schemas import (
    BatchPricingRequest,
    BatchPricingResponse,
    PricingRequest,
    PricingResponse,
    SimulationRequest,
    SimulationResponse,
    HealthResponse,
)
from ..models.optimizer import PricingContext, compute_optimal_price, simulate_price_curve, get_elasticity
from ..config import API_KEY

router = APIRouter()


def verify_api_key(x_api_key: str = Header(None)):
    if x_api_key != API_KEY:
        raise HTTPException(status_code=401, detail="Invalid API key")


@router.get("/health", response_model=HealthResponse)
async def health():
    return HealthResponse(status="ok", version="1.0.0")


@router.post("/price", response_model=PricingResponse)
async def compute_price(req: PricingRequest, x_api_key: str = Header(None)):
    verify_api_key(x_api_key)

    days_total = req.days_total
    life_fraction = req.days_remaining / days_total if days_total > 0 else 0
    elasticity = get_elasticity(req.category, req.price_elasticity)

    ctx = PricingContext(
        base_price=req.base_price,
        cost_price=req.cost_price,
        life_fraction=life_fraction,
        quantity_remaining=req.quantity_remaining,
        daily_demand_forecast=req.daily_demand_forecast,
        price_elasticity=elasticity,
        days_remaining=req.days_remaining,
        current_velocity=req.current_velocity,
        expected_velocity=req.expected_velocity,
        margin_weight=req.margin_weight,
        waste_weight=req.waste_weight,
        throughput_weight=req.throughput_weight,
    )

    result = compute_optimal_price(ctx)

    return PricingResponse(
        inventory_id=req.inventory_id,
        product_id=req.product_id,
        **result,
    )


@router.post("/price/batch", response_model=BatchPricingResponse)
async def compute_prices_batch(req: BatchPricingRequest, x_api_key: str = Header(None)):
    verify_api_key(x_api_key)

    start = time.time()
    results = []

    for item in req.items:
        days_total = item.days_total
        life_fraction = item.days_remaining / days_total if days_total > 0 else 0
        elasticity = get_elasticity(item.category, item.price_elasticity)

        ctx = PricingContext(
            base_price=item.base_price,
            cost_price=item.cost_price,
            life_fraction=life_fraction,
            quantity_remaining=item.quantity_remaining,
            daily_demand_forecast=item.daily_demand_forecast,
            price_elasticity=elasticity,
            days_remaining=item.days_remaining,
            current_velocity=item.current_velocity,
            expected_velocity=item.expected_velocity,
            margin_weight=item.margin_weight,
            waste_weight=item.waste_weight,
            throughput_weight=item.throughput_weight,
        )

        result = compute_optimal_price(ctx)
        results.append(PricingResponse(
            inventory_id=item.inventory_id,
            product_id=item.product_id,
            **result,
        ))

    elapsed_ms = (time.time() - start) * 1000

    return BatchPricingResponse(results=results, processing_time_ms=round(elapsed_ms, 2))


@router.post("/simulate", response_model=SimulationResponse)
async def simulate(req: SimulationRequest, x_api_key: str = Header(None)):
    verify_api_key(x_api_key)

    result = simulate_price_curve(
        base_price=req.base_price,
        cost_price=req.cost_price,
        shelf_life_days=req.shelf_life_days,
        quantity=req.quantity,
        category=req.category,
        margin_weight=req.margin_weight,
        waste_weight=req.waste_weight,
        throughput_weight=req.throughput_weight,
    )

    return SimulationResponse(**result)
