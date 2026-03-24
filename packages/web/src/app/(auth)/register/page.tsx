"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuthStore } from "@/stores/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Leaf } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuthStore();
  const [form, setForm] = useState({ name: "", email: "", password: "", organizationName: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);

  function update(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (step === 1) {
      setStep(2);
      return;
    }
    setError("");
    setLoading(true);
    try {
      await register(form);
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-fresh-700">
          <Leaf className="h-8 w-8 text-white" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900">Get Started</h1>
        <p className="mt-1 text-sm text-gray-500">Set up your FreshFlow account</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Step {step} of 2</CardTitle>
          <CardDescription>
            {step === 1 ? "Your account details" : "Your organization"}
          </CardDescription>
          <div className="flex gap-2 mt-2">
            <div className={`h-1 flex-1 rounded-full ${step >= 1 ? "bg-fresh-700" : "bg-gray-200"}`} />
            <div className={`h-1 flex-1 rounded-full ${step >= 2 ? "bg-fresh-700" : "bg-gray-200"}`} />
          </div>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {error && (
              <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>
            )}
            {step === 1 ? (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Full name</label>
                  <Input
                    value={form.name}
                    onChange={(e) => update("name", e.target.value)}
                    placeholder="Jane Smith"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <Input
                    type="email"
                    value={form.email}
                    onChange={(e) => update("email", e.target.value)}
                    placeholder="jane@company.com"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                  <Input
                    type="password"
                    value={form.password}
                    onChange={(e) => update("password", e.target.value)}
                    placeholder="Min 8 chars, 1 uppercase, 1 number"
                    required
                    minLength={8}
                  />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Organization name</label>
                  <Input
                    value={form.organizationName}
                    onChange={(e) => update("organizationName", e.target.value)}
                    placeholder="GreenGrocer Markets"
                    required
                  />
                </div>
                <div className="rounded-lg bg-fresh-50 p-4 text-sm text-fresh-800">
                  <p className="font-medium mb-1">Starter Plan (Free)</p>
                  <ul className="space-y-1 text-fresh-700">
                    <li>1 store, 500 SKUs</li>
                    <li>Dynamic pricing engine</li>
                    <li>Basic analytics</li>
                  </ul>
                </div>
              </>
            )}
          </CardContent>
          <CardFooter className="flex flex-col gap-3">
            <div className="flex w-full gap-2">
              {step > 1 && (
                <Button type="button" variant="outline" onClick={() => setStep(1)}>
                  Back
                </Button>
              )}
              <Button type="submit" className="flex-1" disabled={loading}>
                {step === 1 ? "Continue" : loading ? "Creating..." : "Create account"}
              </Button>
            </div>
            <p className="text-sm text-gray-500">
              Already have an account?{" "}
              <Link href="/login" className="text-fresh-700 hover:underline font-medium">
                Sign in
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
