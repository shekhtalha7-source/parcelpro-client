"use client"; // এই পেজ browser-এ চলে (state আর effect ব্যবহার করব)

import { useEffect, useState } from "react";
import api from "@/lib/api"; // আগের Branch পেজে যেটা ব্যবহার করেছেন, সেটাই
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import Link from "next/link";

// Backend থেকে যে branch আসে তার আকার
type Branch = { _id: string; code: string; name: string; district: string };

// Backend থেকে যে ফি-র হিসাব আসে তার আকার
type Fee = {
  isDhakaOnly: boolean;
  base: number;
  chargeableKg: number;
  extraKg: number;
  extraCharge: number;
  total: number;
};

export default function FeeCalculatorPage() {
  const [branches, setBranches] = useState<Branch[]>([]); // branch-এর তালিকা
  const [originId, setOriginId] = useState(""); // বাছাই করা "কোথা থেকে"
  const [destId, setDestId] = useState(""); // বাছাই করা "কোথায়"
  const [weight, setWeight] = useState("1"); // ওজন (লেখা হিসেবে রাখি, পরে সংখ্যা বানাই)
  const [fee, setFee] = useState<Fee | null>(null); // হিসাবের ফল (শুরুতে কিছু নেই)
  const [error, setError] = useState(""); // error বার্তা
  const [loading, setLoading] = useState(false); // হিসাব চলছে কিনা

  // পেজ প্রথমবার খুললে একবার branch-এর তালিকা আনো
  useEffect(() => {
    api
      .get("/api/branches")
      .then((res) => setBranches(res.data.branches))
      .catch(() => setError("Branch list could not be loaded"));
  }, []); // [] মানে: শুধু একবার চলবে

  // "Calculate" বাটন চাপলে
  async function calculate(e: React.FormEvent) {
    e.preventDefault(); // পেজ reload বন্ধ করো
    setError("");
    setFee(null);

    if (!originId || !destId) {
      setError("Please choose both branches");
      return;
    }

    setLoading(true);
    try {
      const res = await api.post("/api/public/fee", {
        originBranchId: originId,
        destinationBranchId: destId,
        weightKg: Number(weight), // লেখা "2.5" থেকে সংখ্যা 2.5
      });
      setFee(res.data.fee); // ফল রাখো, পর্দায় দেখাবে
    } catch {
      toast.error("Could not load branches");
    }finally {
      setLoading(false); // সফল হোক বা না হোক, loading শেষ
    }
  }

  // দুটো dropdown-এর জন্য একই ক্লাস
  const selectClass =
    "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm";

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="max-w-xl mx-auto space-y-6">
        <Link
  href="/dashboard/admin"
  className="mb-4 inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium hover:bg-slate-100"
>
  ← Back to Dashboard
</Link>
        <h1 className="text-2xl font-bold">Delivery Fee Calculator</h1>

        <Card>
          <CardHeader>
            <CardTitle>Calculate your fee</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={calculate} className="space-y-4">
              <div>
                <Label>From (Origin branch)</Label>
                <select
                  className={selectClass}
                  value={originId}
                  onChange={(e) => setOriginId(e.target.value)}
                >
                  <option value="">-- Choose --</option>
                  {branches.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.name} ({b.district})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label>To (Destination branch)</Label>
                <select
                  className={selectClass}
                  value={destId}
                  onChange={(e) => setDestId(e.target.value)}
                >
                  <option value="">-- Choose --</option>
                  {branches.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.name} ({b.district})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label>Weight (kg)</Label>
                <Input
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                />
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Calculating..." : "Calculate fee"}
              </Button>
            </form>

            {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
          </CardContent>
        </Card>

        {fee && (
          <Card>
            <CardHeader>
              <CardTitle>Your fee</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="text-4xl font-bold text-emerald-600">৳{fee.total}</div>
              <div>
                Base price: ৳{fee.base} ({fee.isDhakaOnly ? "Dhaka only" : "Outside Dhaka"})
              </div>
              <div>Charged weight: {fee.chargeableKg} kg</div>
              <div>
                Extra: {fee.extraKg} kg × ৳20 = ৳{fee.extraCharge}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}