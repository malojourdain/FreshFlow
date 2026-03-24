"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Store, Package, AlertTriangle, Trash2, Plus } from "lucide-react";
import { api } from "@/lib/api";

const demoStores = [
  {
    id: "s1", name: "Downtown", code: "DT-001", address: "123 Main St, Downtown",
    _count: { inventory: 342, salesTransactions: 1245, wasteLogs: 23 },
    expiringToday: 8, wasteRate: 2.1,
  },
  {
    id: "s2", name: "Suburban", code: "SB-002", address: "456 Oak Ave, Suburbia",
    _count: { inventory: 518, salesTransactions: 2103, wasteLogs: 15 },
    expiringToday: 12, wasteRate: 1.4,
  },
  {
    id: "s3", name: "Airport Express", code: "AP-003", address: "789 Terminal Blvd, Airport",
    _count: { inventory: 187, salesTransactions: 876, wasteLogs: 31 },
    expiringToday: 5, wasteRate: 3.8,
  },
];

function healthColor(wasteRate: number) {
  if (wasteRate <= 2) return "text-emerald-600";
  if (wasteRate <= 3.5) return "text-amber-600";
  return "text-red-600";
}

export default function StoresPage() {
  const [stores, setStores] = useState(demoStores);

  useEffect(() => {
    api.getStores().then((res) => {
      if (res.data?.length > 0) setStores(res.data as any);
    }).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Stores</h1>
          <p className="text-sm text-gray-500">{stores.length} locations</p>
        </div>
        <Button size="sm"><Plus className="h-4 w-4 mr-2" />Add Store</Button>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {stores.map((store) => (
          <Link key={store.id} href={`/stores/${store.id}`}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-fresh-50">
                      <Store className="h-5 w-5 text-fresh-700" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{store.name}</h3>
                      <p className="text-xs text-gray-500">{store.code}</p>
                    </div>
                  </div>
                  <Badge variant={store.wasteRate <= 2 ? "success" : store.wasteRate <= 3.5 ? "warning" : "destructive"}>
                    {store.wasteRate}% waste
                  </Badge>
                </div>

                <p className="text-xs text-gray-400 mb-4">{store.address}</p>

                <div className="grid grid-cols-3 gap-3">
                  <div className="text-center">
                    <Package className="h-4 w-4 mx-auto text-gray-400 mb-1" />
                    <p className="text-lg font-bold text-gray-900">{store._count.inventory}</p>
                    <p className="text-xs text-gray-500">Items</p>
                  </div>
                  <div className="text-center">
                    <AlertTriangle className="h-4 w-4 mx-auto text-amber-500 mb-1" />
                    <p className="text-lg font-bold text-amber-600">{store.expiringToday}</p>
                    <p className="text-xs text-gray-500">Expiring</p>
                  </div>
                  <div className="text-center">
                    <Trash2 className="h-4 w-4 mx-auto text-gray-400 mb-1" />
                    <p className={`text-lg font-bold ${healthColor(store.wasteRate)}`}>{store._count.wasteLogs}</p>
                    <p className="text-xs text-gray-500">Waste Logs</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
