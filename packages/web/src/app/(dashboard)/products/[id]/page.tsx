"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { ArrowLeft, Pause, Edit } from "lucide-react";
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

const demoProduct = {
  id: "1", sku: "PRD-001", name: "Organic Strawberries 1lb", category: "PRODUCE",
  basePrice: 4.99, costPrice: 2.10, typicalShelfLifeDays: 5, unit: "each",
  isActive: true, barcode: "0012345678905",
};

const demoPriceCurve = Array.from({ length: 6 }, (_, i) => ({
  day: i, price: +(4.99 * Math.pow((5 - i) / 5, 1.3)).toFixed(2),
  discount: +((1 - Math.pow((5 - i) / 5, 1.3)) * 100).toFixed(1),
}));

const demoSalesHistory = Array.from({ length: 30 }, (_, i) => ({
  day: `Day ${i + 1}`,
  units: Math.floor(Math.random() * 20 + 5),
  revenue: +(Math.random() * 60 + 15).toFixed(2),
}));

const demoForecast = Array.from({ length: 14 }, (_, i) => ({
  day: `+${i + 1}d`,
  expected: +(Math.random() * 8 + 4).toFixed(1),
  low: +(Math.random() * 4 + 2).toFixed(1),
  high: +(Math.random() * 6 + 8).toFixed(1),
}));

const demoBatches = [
  { id: "b1", store: "Downtown", batchId: "BATCH-4521", qty: 12, expiry: "2026-03-25", price: 2.49, discount: 50.1, status: "CRITICAL" },
  { id: "b2", store: "Suburban", batchId: "BATCH-4530", qty: 24, expiry: "2026-03-27", price: 3.99, discount: 20.0, status: "ACTIVE" },
  { id: "b3", store: "Airport Express", batchId: "BATCH-4535", qty: 8, expiry: "2026-03-26", price: 3.49, discount: 30.1, status: "LOW_STOCK" },
];

function statusBadge(status: string) {
  switch (status) {
    case "CRITICAL": return <Badge variant="destructive">Critical</Badge>;
    case "LOW_STOCK": return <Badge variant="warning">Low Stock</Badge>;
    case "ACTIVE": return <Badge variant="success">Active</Badge>;
    default: return <Badge variant="secondary">{status}</Badge>;
  }
}

export default function ProductDetailPage() {
  const { id } = useParams();
  const product = demoProduct;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/products">
          <Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900">{product.name}</h1>
          <p className="text-sm text-gray-500">SKU: {product.sku} | Barcode: {product.barcode}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm"><Pause className="h-4 w-4 mr-1" /> Pause Pricing</Button>
          <Button size="sm"><Edit className="h-4 w-4 mr-1" /> Edit</Button>
        </div>
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-5 gap-4">
        {[
          { label: "Base Price", value: `$${product.basePrice}` },
          { label: "Cost Price", value: `$${product.costPrice}` },
          { label: "Margin", value: `${((1 - product.costPrice / product.basePrice) * 100).toFixed(1)}%` },
          { label: "Shelf Life", value: `${product.typicalShelfLifeDays} days` },
          { label: "Category", value: product.category },
        ].map((item) => (
          <Card key={item.label}>
            <CardContent className="p-4">
              <p className="text-xs text-gray-500">{item.label}</p>
              <p className="text-lg font-bold text-gray-900 mt-1">{item.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Pricing Curve */}
        <Card>
          <CardHeader><CardTitle className="text-base">Price Decay Curve</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={demoPriceCurve}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" label={{ value: "Day", position: "bottom" }} tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} domain={[0, "auto"]} />
                <Tooltip formatter={(v: number) => `$${v.toFixed(2)}`} />
                <Line type="monotone" dataKey="price" stroke="#166534" strokeWidth={2} dot={{ fill: "#166534" }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Sales History */}
        <Card>
          <CardHeader><CardTitle className="text-base">Sales History (30d)</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={demoSalesHistory}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" tick={{ fontSize: 10 }} interval={4} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="units" stroke="#EA580C" fill="#ffedd5" name="Units Sold" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Demand Forecast */}
      <Card>
        <CardHeader><CardTitle className="text-base">Demand Forecast (14 days)</CardTitle></CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={demoForecast}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="expected" fill="#166534" name="Expected Units" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Active Batches */}
      <Card>
        <CardHeader><CardTitle className="text-base">Active Batches</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Store</TableHead>
                <TableHead>Batch</TableHead>
                <TableHead className="text-center">Remaining</TableHead>
                <TableHead>Expires</TableHead>
                <TableHead className="text-right">Current Price</TableHead>
                <TableHead className="text-right">Discount</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {demoBatches.map((b) => (
                <TableRow key={b.id}>
                  <TableCell className="font-medium">{b.store}</TableCell>
                  <TableCell className="font-mono text-xs">{b.batchId}</TableCell>
                  <TableCell className="text-center">{b.qty}</TableCell>
                  <TableCell>{b.expiry}</TableCell>
                  <TableCell className="text-right font-medium">${b.price.toFixed(2)}</TableCell>
                  <TableCell className="text-right text-accent-600">{b.discount}%</TableCell>
                  <TableCell>{statusBadge(b.status)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
