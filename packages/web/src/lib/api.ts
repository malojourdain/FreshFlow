const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";

interface FetchOptions extends RequestInit {
  token?: string;
}

class ApiClient {
  private token: string | null = null;

  setToken(token: string | null) {
    this.token = token;
    if (token) {
      if (typeof window !== "undefined") localStorage.setItem("token", token);
    } else {
      if (typeof window !== "undefined") localStorage.removeItem("token");
    }
  }

  getToken(): string | null {
    if (this.token) return this.token;
    if (typeof window !== "undefined") {
      this.token = localStorage.getItem("token");
    }
    return this.token;
  }

  async fetch<T>(endpoint: string, options: FetchOptions = {}): Promise<T> {
    const { token, ...fetchOptions } = options;
    const authToken = token || this.getToken();

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(fetchOptions.headers as Record<string, string>),
    };

    if (authToken) {
      headers["Authorization"] = `Bearer ${authToken}`;
    }

    const res = await fetch(`${API_URL}${endpoint}`, {
      ...fetchOptions,
      headers,
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || `API Error: ${res.status}`);
    }

    return data;
  }

  // Auth
  async login(email: string, password: string) {
    const res = await this.fetch<{ data: { token: string; user: any } }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    this.setToken(res.data.token);
    return res.data;
  }

  async register(data: { email: string; password: string; name: string; organizationName: string }) {
    const res = await this.fetch<{ data: { token: string; user: any } }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    });
    this.setToken(res.data.token);
    return res.data;
  }

  async getMe() {
    return this.fetch<{ data: any }>("/auth/me");
  }

  // Dashboard
  async getDashboardKPIs(orgId: string) {
    return this.fetch<{ data: any }>(`/organizations/${orgId}/stats`);
  }

  // Stores
  async getStores(page = 1, limit = 25) {
    return this.fetch<{ data: any[]; pagination: any }>(`/stores?page=${page}&limit=${limit}`);
  }

  async getStore(id: string) {
    return this.fetch<{ data: any }>(`/stores/${id}`);
  }

  async getStoreDashboard(id: string) {
    return this.fetch<{ data: any }>(`/stores/${id}/dashboard`);
  }

  async getStoreInventory(id: string, page = 1, limit = 25) {
    return this.fetch<{ data: any[]; pagination: any }>(`/stores/${id}/inventory?page=${page}&limit=${limit}`);
  }

  // Products
  async getProducts(params: { page?: number; limit?: number; search?: string; category?: string } = {}) {
    const query = new URLSearchParams();
    if (params.page) query.set("page", String(params.page));
    if (params.limit) query.set("limit", String(params.limit));
    if (params.search) query.set("search", params.search);
    if (params.category) query.set("category", params.category);
    return this.fetch<{ data: any[]; pagination: any }>(`/products?${query}`);
  }

  async getProduct(id: string) {
    return this.fetch<{ data: any }>(`/products/${id}`);
  }

  async getProductPriceHistory(id: string) {
    return this.fetch<{ data: any[] }>(`/products/${id}/price-history`);
  }

  async getProductSalesHistory(id: string) {
    return this.fetch<{ data: any[] }>(`/products/${id}/sales-history`);
  }

  async getProductForecast(id: string) {
    return this.fetch<{ data: any[] }>(`/products/${id}/forecast`);
  }

  // Inventory
  async getExpiringInventory(hours = 24) {
    return this.fetch<{ data: any[] }>(`/inventory/expiring?hours=${hours}`);
  }

  // Pricing
  async getPricingRules() {
    return this.fetch<{ data: any[] }>("/pricing/rules");
  }

  async getPricingCurves(productId?: string) {
    const query = productId ? `?productId=${productId}` : "";
    return this.fetch<{ data: any[] }>(`/pricing/curves${query}`);
  }

  async simulatePricing(data: any) {
    return this.fetch<{ data: any }>("/pricing/simulate", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  // Analytics
  async getWasteAnalytics(params: { startDate?: string; endDate?: string; storeId?: string } = {}) {
    const query = new URLSearchParams();
    if (params.startDate) query.set("startDate", params.startDate);
    if (params.endDate) query.set("endDate", params.endDate);
    if (params.storeId) query.set("storeId", params.storeId);
    return this.fetch<{ data: any }>(`/analytics/waste?${query}`);
  }

  async getRevenueAnalytics(params: { startDate?: string; endDate?: string } = {}) {
    const query = new URLSearchParams();
    if (params.startDate) query.set("startDate", params.startDate);
    if (params.endDate) query.set("endDate", params.endDate);
    return this.fetch<{ data: any }>(`/analytics/revenue?${query}`);
  }

  async getSellThroughAnalytics() {
    return this.fetch<{ data: any[] }>("/analytics/sell-through");
  }

  async getImpactAnalytics(params: { startDate?: string; endDate?: string } = {}) {
    const query = new URLSearchParams();
    if (params.startDate) query.set("startDate", params.startDate);
    if (params.endDate) query.set("endDate", params.endDate);
    return this.fetch<{ data: any }>(`/analytics/impact?${query}`);
  }

  logout() {
    this.setToken(null);
  }
}

export const api = new ApiClient();
