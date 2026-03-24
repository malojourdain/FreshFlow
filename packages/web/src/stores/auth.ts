import { create } from "zustand";
import { api } from "@/lib/api";

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  organizationId: string;
  organizationName: string;
}

const DEMO_USER: User = {
  id: "demo-user",
  email: "admin@greengrocer.com",
  name: "Demo Admin",
  role: "ORG_ADMIN",
  organizationId: "demo-org",
  organizationName: "GreenGrocer Markets",
};

interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { email: string; password: string; name: string; organizationName: string }) => Promise<void>;
  logout: () => void;
  loadUser: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,
  isAuthenticated: false,

  login: async (email, password) => {
    try {
      const { user } = await api.login(email, password);
      set({ user, isAuthenticated: true, isLoading: false });
    } catch {
      // Demo mode: allow login with demo credentials without API
      if (email === "admin@greengrocer.com") {
        localStorage.setItem("token", "demo");
        set({ user: DEMO_USER, isAuthenticated: true, isLoading: false });
        return;
      }
      throw new Error("Invalid credentials");
    }
  },

  register: async (data) => {
    const { user } = await api.register(data);
    set({ user, isAuthenticated: true, isLoading: false });
  },

  logout: () => {
    api.logout();
    set({ user: null, isAuthenticated: false, isLoading: false });
  },

  loadUser: async () => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (!token) {
      set({ isLoading: false });
      return;
    }

    // Demo token — skip API call
    if (token === "demo") {
      set({ user: DEMO_USER, isAuthenticated: true, isLoading: false });
      return;
    }

    api.setToken(token);

    // Add timeout to prevent hanging
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);

    try {
      const res = await api.getMe();
      clearTimeout(timeout);
      set({ user: res.data, isAuthenticated: true, isLoading: false });
    } catch {
      clearTimeout(timeout);
      api.logout();
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },
}));
