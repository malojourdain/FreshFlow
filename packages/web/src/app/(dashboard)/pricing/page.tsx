"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Play } from "lucide-react";

const tabs = ["Rules", "Curves", "Simulation"] as const;

const demoRules = [
  { id: "1", name: "Expiry Emergency", description: "Aggressive markdown near expiry", conditions: "daysUntilExpiry <= 1 → setDiscount(50%)", priority: 10, isActive: true },
  { id: "2", name: "Bakery Weekend Push", description: "Higher discounts for bakery on Sunday", conditions: "dayOfWeek = Sunday AND category = BAKERY → maxDiscount(60%)", priority: 8, isActive: true },
  { id: "3", name: "Slow Mover Boost", description: "Increase discount when sales underperform", conditions: "actualSales < expectedSales * 0.7 → increaseDiscount(10%)", priority: 5, isActive: true },
  { id: "4", name: "Seafood Quick Clear", description: "Fast decay for seafood", conditions: "category = SEAFOOD AND daysUntilExpiry <= 2 → setDiscount(40%)", priority: 7, isActive: false },
];

const demoCurves = [
  { id: "1", product: "Organic Strawberries", curveType: "EXPONENTIAL_DECAY", minPrice: 2.10, maxDiscount: 60, isActive: true },
  { id: "2", product: "Whole Milk 1gal", curveType: "LINEAR_DECAY", minPrice: 1.80, maxDiscount: 50, isActive: true },
  { id: "3", product: "Sourdough Loaf", curveType: "STEPPED", minPrice: 1.90, maxDiscount: 65, isActive: true },
  { id: "4", product: "Atlantic Salmon", curveType: "DEMAND_RESPONSIVE", minPrice: 8.50, maxDiscount: 55, isActive: true },
];

export default function PricingPage() {
  const [activeTab, setActiveTab] = useState<typeof tabs[number]>("Rules");
  const [simForm, setSimForm] = useState({ basePrice: 4.99, costPrice: 2.10, quantity: 50, shelfLife: 5 });
  const [simResult, setSimResult] = useState<any>(null);

  function runSimulation() {
    const curve = Array.from({ length: simForm.shelfLife + 1 }, (_, i) => {
      const frac = (simForm.shelfLife - i) / simForm.shelfLife;
      const price = Math.max(simForm.costPrice, simForm.costPrice + (simForm.basePrice - simForm.costPrice) * Math.pow(frac, 1.5));
      return { day: i, price: +price.toFixed(2), discount: +((1 - price / simForm.basePrice) * 100).toFixed(1) };
    });
    const totalRev = curve.reduce((s, p) => s + p.price * (simForm.quantity / simForm.shelfLife), 0);
    setSimResult({
      priceCurve: curve,
      expectedRevenue: +totalRev.toFixed(2),
      expectedWastePct: 3.2,
      expectedMarginPct: +((totalRev - simForm.costPrice * simForm.quantity) / totalRev * 100).toFixed(1),
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Pricing Control Center</h1>
        <p className="text-sm text-gray-500">Configure rules, curves, and run simulations</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === tab
                ? "border-fresh-700 text-fresh-700"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Rules Tab */}
      {activeTab === "Rules" && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Pricing Rules</CardTitle>
            <Button size="sm">Add Rule</Button>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Conditions</TableHead>
                  <TableHead className="text-center">Priority</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {demoRules.map((rule) => (
                  <TableRow key={rule.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{rule.name}</p>
                        <p className="text-xs text-gray-500">{rule.description}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <code className="text-xs bg-gray-100 rounded px-2 py-1">{rule.conditions}</code>
                    </TableCell>
                    <TableCell className="text-center font-mono">{rule.priority}</TableCell>
                    <TableCell>
                      <Badge variant={rule.isActive ? "success" : "secondary"}>
                        {rule.isActive ? "Active" : "Disabled"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Curves Tab */}
      {activeTab === "Curves" && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Pricing Curves</CardTitle>
            <Button size="sm">Create Curve</Button>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Curve Type</TableHead>
                  <TableHead className="text-right">Min Price</TableHead>
                  <TableHead className="text-right">Max Discount</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {demoCurves.map((curve) => (
                  <TableRow key={curve.id}>
                    <TableCell className="font-medium">{curve.product}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{curve.curveType.replace(/_/g, " ")}</Badge>
                    </TableCell>
                    <TableCell className="text-right">${curve.minPrice.toFixed(2)}</TableCell>
                    <TableCell className="text-right">{curve.maxDiscount}%</TableCell>
                    <TableCell>
                      <Badge variant={curve.isActive ? "success" : "secondary"}>
                        {curve.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Simulation Tab */}
      {activeTab === "Simulation" && (
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-base">Price Simulation</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-5 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Base Price ($)</label>
                  <Input type="number" step="0.01" value={simForm.basePrice} onChange={(e) => setSimForm({ ...simForm, basePrice: +e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Cost Price ($)</label>
                  <Input type="number" step="0.01" value={simForm.costPrice} onChange={(e) => setSimForm({ ...simForm, costPrice: +e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Quantity</label>
                  <Input type="number" value={simForm.quantity} onChange={(e) => setSimForm({ ...simForm, quantity: +e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Shelf Life (days)</label>
                  <Input type="number" value={simForm.shelfLife} onChange={(e) => setSimForm({ ...simForm, shelfLife: +e.target.value })} />
                </div>
                <div className="flex items-end">
                  <Button onClick={runSimulation} className="w-full">
                    <Play className="h-4 w-4 mr-2" />Run
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {simResult && (
            <>
              <div className="grid grid-cols-3 gap-4">
                <Card>
                  <CardContent className="p-4 text-center">
                    <p className="text-xs text-gray-500">Expected Revenue</p>
                    <p className="text-2xl font-bold text-fresh-700">${simResult.expectedRevenue.toLocaleString()}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4 text-center">
                    <p className="text-xs text-gray-500">Expected Waste</p>
                    <p className="text-2xl font-bold text-amber-600">{simResult.expectedWastePct}%</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4 text-center">
                    <p className="text-xs text-gray-500">Expected Margin</p>
                    <p className="text-2xl font-bold text-fresh-700">{simResult.expectedMarginPct}%</p>
                  </CardContent>
                </Card>
              </div>
              <Card>
                <CardHeader><CardTitle className="text-base">Simulated Price Curve</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <LineChart data={simResult.priceCurve}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="day" label={{ value: "Day", position: "bottom" }} />
                      <YAxis domain={[0, "auto"]} />
                      <Tooltip formatter={(v: number) => `$${v.toFixed(2)}`} />
                      <Line type="monotone" dataKey="price" stroke="#166534" strokeWidth={2} dot={{ fill: "#166534" }} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      )}
    </div>
  );
}
