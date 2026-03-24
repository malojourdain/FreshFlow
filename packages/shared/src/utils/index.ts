/** Round price to retailer-friendly price point */
export function roundPrice(
  price: number,
  mode: "99" | "49" | "29" | "25" | "none" = "99"
): number {
  if (mode === "none") return Math.round(price * 100) / 100;

  const floor = Math.floor(price);
  switch (mode) {
    case "99":
      return floor + 0.99;
    case "49":
      return price - floor >= 0.5 ? floor + 0.99 : floor + 0.49;
    case "29": {
      const cents = price - floor;
      if (cents <= 0.29) return floor + 0.29;
      if (cents <= 0.59) return floor + 0.59;
      return floor + 0.99;
    }
    case "25":
      return Math.round(price * 4) / 4;
    default:
      return Math.round(price * 100) / 100;
  }
}

/** Calculate days remaining until a date */
export function daysUntil(date: Date | string): number {
  const target = typeof date === "string" ? new Date(date) : date;
  const now = new Date();
  const diff = target.getTime() - now.getTime();
  return Math.max(0, diff / (1000 * 60 * 60 * 24));
}

/** Calculate life fraction (1.0 = just stocked, 0.0 = expired) */
export function lifeFraction(stockedAt: Date, expirationDate: Date): number {
  const total = expirationDate.getTime() - stockedAt.getTime();
  const remaining = expirationDate.getTime() - Date.now();
  if (total <= 0) return 0;
  return Math.max(0, Math.min(1, remaining / total));
}

/** Format currency */
export function formatCurrency(
  amount: number,
  currency = "USD",
  locale = "en-US"
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
  }).format(amount);
}

/** Format percentage */
export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

/** Generate a slug from a string */
export function slugify(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/** Calculate waste CO2 impact in kg */
export function wasteToCarbon(wasteKg: number): number {
  return wasteKg * 2.5;
}

/** Calculate equivalent meals from saved food */
export function foodToMeals(savedKg: number): number {
  return Math.floor(savedKg / 0.4);
}
