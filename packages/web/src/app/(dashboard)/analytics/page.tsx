"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, PieChart, Pie, Cell,
} from "recharts";
import { Leaf, Droplets, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";

const tabs = ["Waste", "Revenue", "Impact"] as const;

const wasteByCategory = [
  { category: "Produce", value: 340, cost: 680 },
  { category: "Bakery", value: 280, cost: 420 },
  { category: "Dairy", value: 190, cost: 380 },
  { category: "Meat", value: 150, cost: 750 },
  { category: "Seafood", value: 120, cost: 960 },
  { category: "Deli", value: 95, cost: 285 },
];

const wasteTrend = Array.from({ length: 30 }, (_, i) => ({
  day: `Mar ${i + 1}`,
  waste: Math.max(5, 40 - i * 0.8 + Math.random() * 10),
  baseline: 40,
}));

const wasteReasons = [
  { name: "Expired", value: 45, color: "#ef4444" },
  { name: "Quality Decline", value: 25, color: "#f59e0b" },
  { name: "Damaged", value: 15, color: "#6366f1" },
  { name: "Overstock", value: 10, color: "#8b5cf6" },
  { name: "Other", value: 5, color: "#94a3b8" },
];

const revenueData = Array.from({ length: 30 }, (_, i) => ({
  day: `Mar ${i + 1}`,
  revenue: Math.floor(Math.random() * 3000 + 8000),
  discounted: Math.floor(Math.random() * 1500 + 2000),
}));

export default function AnalyticsPage() {
  const [activeTab, setActiveTab] = useState<typeof tabs[number]>("Waste");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
        <p className="text-sm text-gray-500">Track waste reduction, revenue, and social impact</p>
      </div>

      <div className="flex gap-1 border-b">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === tab ? "border-fresh-700 text-fresh-700" : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "Waste" && (
        <div className="space-y-6">
          <div className="grid grid-cols-3 gap-4">
            <Card><CardContent className="p-4 text-center"><p className="text-xs text-gray-500">Total Waste (30d)</p><p className="text-2xl font-bold text-red-600">1,175 units</p></CardContent></Card>
            <Card><CardContent className="p-4 text-center"><p className="text-xs text-gray-500">Waste Cost</p><p className="text-2xl font-bold text-red-600">$3,475</p></CardContent></Card>
            <Card><CardContent className="p-4 text-center"><p className="text-xs text-gray-500">Waste Rate</p><p className="text-2xl font-bold text-amber-600">2.3%</p><p className="text-xs text-emerald-600">Down from 4.1%</p></CardContent></Card>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <Card>
              <CardHeader><CardTitle className="text-base">Waste by Category</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={wasteByCategory} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis dataKey="category" type="category" tick={{ fontSize: 11 }} width={70} />
                    <Tooltip />
                    <Bar dataKey="value" name="Units Wasted" fill="#ef4444" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base">Waste Cause Breakdown</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={wasteReasons} cx="50%" cy="50%" innerRadius={60} outerRadius={100} dataKey="value" label={({ name, value }) => `${name} ${value}%`}>
                      {wasteReasons.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader><CardTitle className="text-base">Waste Trend (30 days)</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={wasteTrend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" tick={{ fontSize: 10 }} interval={4} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="waste" name="With FreshFlow" stroke="#166534" strokeWidth={2} />
                  <Line type="monotone" dataKey="baseline" name="Baseline" stroke="#d1d5db" strokeDasharray="5 5" />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === "Revenue" && (
        <div className="space-y-6">
          <div className="grid grid-cols-4 gap-4">
            <Card><CardContent className="p-4 text-center"><p className="text-xs text-gray-500">Total Revenue</p><p className="text-2xl font-bold text-fresh-700">$312,450</p></CardContent></Card>
            <Card><CardContent className="p-4 text-center"><p className="text-xs text-gray-500">Discount Given</p><p className="text-2xl font-bold text-accent-600">$48,230</p></CardContent></Card>
            <Card><CardContent className="p-4 text-center"><p className="text-xs text-gray-500">Revenue Protected</p><p className="text-2xl font-bold text-fresh-700">$28,450</p><p className="text-xs text-gray-500">From items that would have been wasted</p></CardContent></Card>
            <Card><CardContent className="p-4 text-center"><p className="text-xs text-gray-500">Margin Preserved</p><p className="text-2xl font-bold text-fresh-700">84.6%</p></CardContent></Card>
          </div>

          <Card>
            <CardHeader><CardTitle className="text-base">Daily Revenue (30 days)</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={revenueData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" tick={{ fontSize: 10 }} interval={4} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: number) => `$${v.toLocaleString()}`} />
                  <Legend />
                  <Bar dataKey="revenue" name="Full Price Revenue" fill="#166534" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="discounted" name="Discounted Revenue" fill="#EA580C" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === "Impact" && (
        <div className="space-y-6">
          <div className="grid grid-cols-3 gap-6">
            <Card className="border-emerald-200 bg-emerald-50">
              <CardContent className="p-8 text-center">
                <Leaf className="h-10 w-10 mx-auto text-emerald-600 mb-3" />
                <p className="text-4xl font-bold text-emerald-700">4,230 kg</p>
                <p className="text-sm text-emerald-600 mt-1">Food Saved from Waste</p>
                <p className="text-xs text-emerald-500 mt-2">Equivalent to 2 full trucks of groceries</p>
              </CardContent>
            </Card>
            <Card className="border-blue-200 bg-blue-50">
              <CardContent className="p-8 text-center">
                <Droplets className="h-10 w-10 mx-auto text-blue-600 mb-3" />
                <p className="text-4xl font-bold text-blue-700">10,575 kg</p>
                <p className="text-sm text-blue-600 mt-1">CO2 Emissions Avoided</p>
                <p className="text-xs text-blue-500 mt-2">Like planting 480 trees</p>
              </CardContent>
            </Card>
            <Card className="border-amber-200 bg-amber-50">
              <CardContent className="p-8 text-center">
                <Utensils className="h-10 w-10 mx-auto text-amber-600 mb-3" />
                <p className="text-4xl font-bold text-amber-700">10,575</p>
                <p className="text-sm text-amber-600 mt-1">Meals Made Accessible</p>
                <p className="text-xs text-amber-500 mt-2">At reduced prices for families in need</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardContent className="p-6 text-center">
              <p className="text-sm text-gray-500 mb-2">Ready for your ESG report?</p>
              <Button variant="outline">Download Impact Report (PDF)</Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
