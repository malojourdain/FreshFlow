"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { ArrowLeft, Package, DollarSign, AlertTriangle, Trash2 } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

const demoVelocity = Array.from({ length: 12 }, (_, i) => ({
  hour: `${i * 2}:00`,
  actual: Math.floor(Math.random() * 30 + 10),
  expected: Math.floor(Math.random() * 20 + 15),
}));

const demoInventory = [
  { id: "1", product: "Organic Strawberries", sku: "PRD-001", qty: 12, price: 2.49, discount: 50, expires: "18h", status: "CRITICAL" },
  { id: "2", product: "Whole Milk 1gal", sku: "PRD-002", qty: 45, price: 3.19, discount: 20, expires: "3d", status: "ACTIVE" },
  { id: "3", product: "Sourdough Loaf", sku: "PRD-003", qty: 6, price: 3.29, discount: 40, expires: "12h", status: "CRITICAL" },
  { id: "4", product: "Chicken Breast 2lb", sku: "PRD-006", qty: 28, price: 7.99, discount: 20, expires: "2d", status: "ACTIVE" },
  { id: "5", product: "Greek Yogurt 12pk", sku: "PRD-005", qty: 52, price: 7.99, discount: 11, expires: "8d", status: "ACTIVE" },
  { id: "6", product: "Atlantic Salmon", sku: "PRD-004", qty: 3, price: 6.99, discount: 53, expires: "6h", status: "CRITICAL" },
];

export default function StoreDetailPage() {
  const { id } = useParams();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/stores"><Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button></Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Downtown Store</h1>
          <p className="text-sm text-gray-500">Code: DT-001 | 123 Main St</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: "Total Items", value: "342", icon: Package, color: "text-fresh-700" },
          { label: "Today's Revenue", value: "$2,847", icon: DollarSign, color: "text-fresh-700" },
          { label: "Expiring Soon", value: "8", icon: AlertTriangle, color: "text-amber-500" },
          { label: "Today's Waste", value: "$45", icon: Trash2, color: "text-red-500" },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-50">
                <s.icon className={`h-5 w-5 ${s.color}`} />
              </div>
              <div>
                <p className="text-xs text-gray-500">{s.label}</p>
                <p className="text-xl font-bold text-gray-900">{s.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Sales Velocity */}
      <Card>
        <CardHeader><CardTitle className="text-base">Sales Velocity: Actual vs Expected</CardTitle></CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={demoVelocity}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="hour" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="actual" name="Actual" fill="#166534" radius={[3, 3, 0, 0]} />
              <Bar dataKey="expected" name="Expected" fill="#d1d5db" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Live Price Board */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Live Price Board</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead className="text-center">Qty</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Discount</TableHead>
                <TableHead>Expires In</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {demoInventory.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.product}</TableCell>
                  <TableCell className="font-mono text-xs text-gray-500">{item.sku}</TableCell>
                  <TableCell className="text-center">{item.qty}</TableCell>
                  <TableCell className="text-right font-medium">${item.price.toFixed(2)}</TableCell>
                  <TableCell className="text-right text-accent-600 font-medium">{item.discount}%</TableCell>
                  <TableCell>
                    <span className={item.status === "CRITICAL" ? "text-red-600 font-medium" : "text-gray-700"}>
                      {item.expires}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={item.status === "CRITICAL" ? "destructive" : "success"}>
                      {item.status === "CRITICAL" ? "Critical" : "Active"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
