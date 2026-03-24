import os
from dotenv import load_dotenv

load_dotenv()

API_KEY = os.getenv("PRICING_ENGINE_API_KEY", "internal-dev-key")
HOST = os.getenv("PRICING_ENGINE_HOST", "0.0.0.0")
PORT = int(os.getenv("PRICING_ENGINE_PORT", "8000"))
DEBUG = os.getenv("NODE_ENV", "development") == "development"

DEFAULT_ELASTICITY = {
    "PRODUCE": -2.0,
    "DAIRY": -1.8,
    "MEAT": -1.5,
    "BAKERY": -2.5,
    "DELI": -2.2,
    "SEAFOOD": -1.3,
    "FROZEN": -1.5,
    "BEVERAGES": -2.0,
    "READY_MEALS": -2.8,
    "OTHER": -2.0,
}
