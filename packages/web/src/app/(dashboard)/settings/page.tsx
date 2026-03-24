"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useAuthStore } from "@/stores/auth";
import { Eye, EyeOff, Copy, RefreshCw } from "lucide-react";

export default function SettingsPage() {
  const { user } = useAuthStore();
  const [marginFloor, setMarginFloor] = useState(5);
  const [maxDiscount, setMaxDiscount] = useState(70);
  const [wasteTarget, setWasteTarget] = useState(2);
  const [philosophy, setPhilosophy] = useState(50);
  const [showApiKey, setShowApiKey] = useState(false);
  const apiKey = "ff_live_sk_a1b2c3d4e5f6g7h8i9j0";

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-500">Manage organization preferences and integrations</p>
      </div>

      {/* Organization */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Organization</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">{user?.organizationName || "GreenGrocer Markets"}</p>
              <p className="text-sm text-gray-500">{user?.email}</p>
            </div>
            <Badge>Starter Plan</Badge>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Organization Name</label>
              <Input defaultValue={user?.organizationName || "GreenGrocer Markets"} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Default Currency</label>
              <select className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
                <option>USD ($)</option>
                <option>EUR</option>
                <option>GBP</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Pricing Preferences */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Pricing Preferences</CardTitle>
          <CardDescription>Global constraints applied to all dynamic pricing</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="font-medium text-gray-700">Minimum Margin Floor</span>
              <span className="text-fresh-700 font-bold">{marginFloor}%</span>
            </div>
            <input
              type="range" min={0} max={30} value={marginFloor}
              onChange={(e) => setMarginFloor(+e.target.value)}
              className="w-full accent-fresh-700"
            />
            <p className="text-xs text-gray-400 mt-1">Never discount below this margin (above cost)</p>
          </div>

          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="font-medium text-gray-700">Maximum Discount Cap</span>
              <span className="text-accent-600 font-bold">{maxDiscount}%</span>
            </div>
            <input
              type="range" min={10} max={90} value={maxDiscount}
              onChange={(e) => setMaxDiscount(+e.target.value)}
              className="w-full accent-accent-600"
            />
          </div>

          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="font-medium text-gray-700">Waste Tolerance Target</span>
              <span className="text-amber-600 font-bold">{wasteTarget}%</span>
            </div>
            <input
              type="range" min={0} max={10} step={0.5} value={wasteTarget}
              onChange={(e) => setWasteTarget(+e.target.value)}
              className="w-full accent-amber-500"
            />
          </div>

          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="font-medium text-gray-700">Pricing Philosophy</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-500 shrink-0">Maximize Profit</span>
              <input
                type="range" min={0} max={100} value={philosophy}
                onChange={(e) => setPhilosophy(+e.target.value)}
                className="w-full accent-fresh-700"
              />
              <span className="text-xs text-gray-500 shrink-0">Minimize Waste</span>
            </div>
            <p className="text-xs text-gray-400 mt-1 text-center">
              {philosophy < 35 ? "Profit-focused: slower price decay, higher margins" :
               philosophy > 65 ? "Waste-focused: faster decay, maximize sell-through" :
               "Balanced: optimize for both margin and waste reduction"}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Notifications</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {[
            { label: "Critical expiry alerts (< 24h)", checked: true },
            { label: "Daily waste summary", checked: true },
            { label: "Price override notifications", checked: false },
            { label: "Weekly analytics report", checked: true },
          ].map((n) => (
            <label key={n.label} className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" defaultChecked={n.checked} className="rounded border-gray-300 text-fresh-700 focus:ring-fresh-700" />
              <span className="text-sm text-gray-700">{n.label}</span>
            </label>
          ))}
        </CardContent>
      </Card>

      {/* API Access */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">API Access</CardTitle>
          <CardDescription>Use API keys to integrate with your POS and ERP systems</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2">
            <div className="flex-1 rounded-md border border-gray-300 bg-gray-50 px-3 py-2 font-mono text-sm">
              {showApiKey ? apiKey : "ff_live_sk_••••••••••••••••"}
            </div>
            <Button variant="outline" size="icon" onClick={() => setShowApiKey(!showApiKey)}>
              {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </Button>
            <Button variant="outline" size="icon"><Copy className="h-4 w-4" /></Button>
          </div>
          <Button variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />Generate New Key
          </Button>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button>Save Changes</Button>
      </div>
    </div>
  );
}
