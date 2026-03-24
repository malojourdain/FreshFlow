"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Search, Upload, ChevronLeft, ChevronRight } from "lucide-react";
import { CATEGORY_LABELS } from "@freshflow/shared";
import { api } from "@/lib/api";

const demoProducts = [
  { id: "1", sku: "PRD-001", name: "Organic Strawberries 1lb", category: "PRODUCE", basePrice: 4.99, costPrice: 2.10, typicalShelfLifeDays: 5, _count: { inventory: 8, salesTransactions: 234 }, avgDiscount: 15.2, isActive: true },
  { id: "2", sku: "PRD-002", name: "Whole Milk 1gal", category: "DAIRY", basePrice: 3.99, costPrice: 1.80, typicalShelfLifeDays: 10, _count: { inventory: 12, salesTransactions: 567 }, avgDiscount: 8.5, isActive: true },
  { id: "3", sku: "PRD-003", name: "Sourdough Loaf", category: "BAKERY", basePrice: 5.49, costPrice: 1.90, typicalShelfLifeDays: 3, _count: { inventory: 6, salesTransactions: 189 }, avgDiscount: 22.1, isActive: true },
  { id: "4", sku: "PRD-004", name: "Atlantic Salmon Fillet 8oz", category: "SEAFOOD", basePrice: 14.99, costPrice: 8.50, typicalShelfLifeDays: 3, _count: { inventory: 4, salesTransactions: 98 }, avgDiscount: 18.7, isActive: true },
  { id: "5", sku: "PRD-005", name: "Greek Yogurt Variety 12pk", category: "DAIRY", basePrice: 8.99, costPrice: 4.20, typicalShelfLifeDays: 14, _count: { inventory: 10, salesTransactions: 345 }, avgDiscount: 5.3, isActive: true },
  { id: "6", sku: "PRD-006", name: "Chicken Breast 2lb", category: "MEAT", basePrice: 9.99, costPrice: 5.50, typicalShelfLifeDays: 5, _count: { inventory: 7, salesTransactions: 412 }, avgDiscount: 12.8, isActive: true },
  { id: "7", sku: "PRD-007", name: "Fresh Basil Bunch", category: "PRODUCE", basePrice: 2.49, costPrice: 0.80, typicalShelfLifeDays: 4, _count: { inventory: 5, salesTransactions: 156 }, avgDiscount: 20.5, isActive: true },
  { id: "8", sku: "PRD-008", name: "Croissants 4pk", category: "BAKERY", basePrice: 6.99, costPrice: 2.40, typicalShelfLifeDays: 2, _count: { inventory: 3, salesTransactions: 267 }, avgDiscount: 28.3, isActive: true },
  { id: "9", sku: "PRD-009", name: "Sushi Platter 12pc", category: "READY_MEALS", basePrice: 12.99, costPrice: 6.80, typicalShelfLifeDays: 1, _count: { inventory: 2, salesTransactions: 78 }, avgDiscount: 35.0, isActive: true },
  { id: "10", sku: "PRD-010", name: "Aged Cheddar Block 8oz", category: "DAIRY", basePrice: 6.49, costPrice: 3.10, typicalShelfLifeDays: 30, _count: { inventory: 15, salesTransactions: 201 }, avgDiscount: 3.2, isActive: true },
];

export default function ProductsPage() {
  const [products, setProducts] = useState(demoProducts);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    api.getProducts({ page, search, category: category || undefined }).then((res) => {
      if (res.data?.length > 0) setProducts(res.data);
    }).catch(() => {});
  }, [page, search, category]);

  const filtered = products.filter((p) => {
    if (search && !p.name.toLowerCase().includes(search.toLowerCase()) && !p.sku.toLowerCase().includes(search.toLowerCase())) return false;
    if (category && p.category !== category) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Products</h1>
          <p className="text-sm text-gray-500">{products.length} products in catalog</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <Upload className="h-4 w-4 mr-2" />
            Import CSV
          </Button>
          <Button size="sm">Add Product</Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex gap-3 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input
                placeholder="Search by name, SKU, or barcode..."
                className="pl-10"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className="rounded-md border border-gray-300 px-3 py-2 text-sm"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">All Categories</option>
              {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Base Price</TableHead>
                <TableHead className="text-right">Cost</TableHead>
                <TableHead className="text-center">Shelf Life</TableHead>
                <TableHead className="text-center">Batches</TableHead>
                <TableHead className="text-right">Avg Discount</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((product) => (
                <TableRow key={product.id}>
                  <TableCell className="font-mono text-xs text-gray-500">{product.sku}</TableCell>
                  <TableCell>
                    <Link href={`/products/${product.id}`} className="font-medium text-fresh-700 hover:underline">
                      {product.name}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{CATEGORY_LABELS[product.category] || product.category}</Badge>
                  </TableCell>
                  <TableCell className="text-right">${Number(product.basePrice).toFixed(2)}</TableCell>
                  <TableCell className="text-right text-gray-500">${Number(product.costPrice).toFixed(2)}</TableCell>
                  <TableCell className="text-center">{product.typicalShelfLifeDays}d</TableCell>
                  <TableCell className="text-center">{product._count.inventory}</TableCell>
                  <TableCell className="text-right">
                    <span className={product.avgDiscount > 20 ? "text-accent-600 font-medium" : "text-gray-700"}>
                      {product.avgDiscount}%
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={product.isActive ? "success" : "secondary"}>
                      {product.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="flex items-center justify-between mt-4">
            <p className="text-sm text-gray-500">Showing {filtered.length} products</p>
            <div className="flex gap-1">
              <Button variant="outline" size="icon" onClick={() => setPage(Math.max(1, page - 1))} disabled={page === 1}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" disabled>Page {page}</Button>
              <Button variant="outline" size="icon" onClick={() => setPage(page + 1)}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
