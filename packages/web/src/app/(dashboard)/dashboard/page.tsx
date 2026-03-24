"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Package, TrendingDown, DollarSign, AlertTriangle, Percent, ShieldCheck, Leaf,
} from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Legend,
} from "recharts";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth";

const demoKPIs = {
  totalActiveSKUs: 847,
  wasteReductionPct: 34.2,
  revenueProtected: 28450,
  productsExpiringToday: 23,
  averageDiscountPct: 18.7,
  totalItemsSavedToday: 156,
  totalValueSavedToday: 2340,
};

const demoPricingActivity = Array.from({ length: 24 }, (_, i) => ({
  hour: `${i}:00`,
  priceChanges: Math.floor(Math.random() * 40 + 10),
  unitsSold: Math.floor(Math.random() * 120 + 30),
}));

const demoSellThrough = [
  { category: "Produce", "1d": 92, "2d": 85, "3d": 76, "5d": 62, "7d+": 45 },
  { category: "Dairy", "1d": 88, "2d": 82, "3d": 74, "5d": 68, "7d+": 55 },
  { category: "Meat", "1d": 95, "2d": 89, "3d": 80, "5d": 65, "7d+": 40 },
  { category: "Bakery", "1d": 97, "2d": 90, "3d": 72, "5d": 50, "7d+": 30 },
  { category: "Deli", "1d": 90, "2d": 84, "3d": 75, "5d": 60, "7d+": 42 },
  { category: "Seafood", "1d": 94, "2d": 87, "3d": 78, "5d": 58, "7d+": 35 },
];

const demoAlerts = [
  { id: 1, text: 'Organic Strawberries (Batch #4521) at Store Downtown — 12 units remaining, 18h to expiry, price reduced to $2.49 (was $4.99)', time: '2 min ago', severity: 'critical' },
  { id: 2, text: 'Sourdough Loaf at Airport Express — sell-through rate 94%, all batches on track', time: '15 min ago', severity: 'success' },
  { id: 3, text: 'Whole Milk 1gal at Suburban — demand 30% below forecast, discount increased to 25%', time: '32 min ago', severity: 'warning' },
  { id: 4, text: 'Atlantic Salmon at Downtown — 8 units, 6h to expiry, emergency pricing activated at $6.99 (was $14.99)', time: '45 min ago', severity: 'critical' },
  { id: 5, text: 'Greek Yogurt variety pack — weekly forecast updated, +12% demand expected this weekend', time: '1h ago', severity: 'info' },
];

function heatColor(value: number) {
  if (value >= 85) return "bg-emerald-100 text-emerald-800";
  if (value >= 70) return "bg-emerald-50 text-emerald-700";
  if (value >= 55) return "bg-amber-50 text-amber-700";
  if (value >= 40) return "bg-orange-50 text-orange-700";
  return "bg-red-50 text-red-700";
}

function severityColor(severity: string) {
  switch (severity) {
    case "critical": return "destructive";
    case "warning": return "warning";
    case "success": return "success";
    default: return "secondary";
  }
}

export default function DashboardPage() {
  const [kpis, setKpis] = useState(demoKPIs);
  const { user } = useAuthStore();

  useEffect(() => {
    if (user?.organizationId) {
      api.getDashboardKPIs(user.organizationId).then((res) => {
        // Map API data to KPIs if available
      }).catch(() => {});
    }
  }, [user]);

  const kpiCards = [
    { label: "Active SKUs", value: kpis.totalActiveSKUs.toLocaleString(), icon: Package, color: "text-fresh-700" },
    { label: "Waste Reduction", value: `${kpis.wasteReductionPct}%`, icon: TrendingDown, color: "text-emerald-600" },
    { label: "Revenue Protected", value: `$${kpis.revenueProtected.toLocaleString()}`, icon: DollarSign, color: "text-fresh-700" },
    { label: "Expiring Today", value: kpis.productsExpiringToday.toString(), icon: AlertTriangle, color: kpis.productsExpiringToday > 20 ? "text-accent-600" : "text-amber-500" },
    { label: "Avg Discount", value: `${kpis.averageDiscountPct}%`, icon: Percent, color: "text-blue-600" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500">Real-time overview of your dynamic pricing operations</p>
        </div>
        <div className="flex items-center gap-2 rounded-lg bg-emerald-50 px-4 py-2 text-emerald-700">
          <Leaf className="h-4 w-4" />
          <span className="text-sm font-medium">{kpis.totalItemsSavedToday} items saved today</span>
          <span className="text-sm font-bold">(${kpis.totalValueSavedToday.toLocaleString()})</span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-5 gap-4">
        {kpiCards.map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-500">{kpi.label}</p>
                <kpi.icon className={`h-5 w-5 ${kpi.color}`} />
              </div>
              <p className={`mt-2 text-2xl font-bold ${kpi.color}`}>{kpi.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Pricing Activity Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pricing Activity (Today)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={demoPricingActivity}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="hour" tick={{ fontSize: 11 }} interval={3} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="priceChanges" name="Price Changes" stroke="#166534" fill="#dcfce7" />
                <Area type="monotone" dataKey="unitsSold" name="Units Sold (discounted)" stroke="#EA580C" fill="#ffedd5" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Sell-Through Heatmap */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Sell-Through Rate by Category & Expiry Window</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className="text-left py-2 pr-3 font-medium text-gray-500">Category</th>
                    <th className="px-2 py-2 font-medium text-gray-500">1 day</th>
                    <th className="px-2 py-2 font-medium text-gray-500">2 days</th>
                    <th className="px-2 py-2 font-medium text-gray-500">3 days</th>
                    <th className="px-2 py-2 font-medium text-gray-500">5 days</th>
                    <th className="px-2 py-2 font-medium text-gray-500">7+ days</th>
                  </tr>
                </thead>
                <tbody>
                  {demoSellThrough.map((row) => (
                    <tr key={row.category}>
                      <td className="py-1.5 pr-3 font-medium text-gray-900">{row.category}</td>
                      {(["1d", "2d", "3d", "5d", "7d+"] as const).map((col) => (
                        <td key={col} className="px-2 py-1.5">
                          <span className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ${heatColor(row[col])}`}>
                            {row[col]}%
                          </span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alert Feed */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Alerts</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {demoAlerts.map((alert) => (
              <div key={alert.id} className="flex items-start gap-3 rounded-lg border p-3">
                <Badge variant={severityColor(alert.severity) as any} className="mt-0.5 shrink-0">
                  {alert.severity}
                </Badge>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-700">{alert.text}</p>
                </div>
                <span className="shrink-0 text-xs text-gray-400">{alert.time}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
