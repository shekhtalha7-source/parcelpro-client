"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import api from "@/lib/api";
import { useRequireRole } from "@/lib/useRequireRole";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Branch = { _id: string; name: string; district: string };
type Fee = { total: number; base: number; chargeableKg: number; extraKg: number; extraCharge: number };
type Booked = { _id: string; trackingId: string; deliveryCharge: number; codAmountDue: number };

const selectClass = "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm";

export default function BookParcelPage() {
  const { ready } = useRequireRole("customer"); // guard: only customers

  const [branches, setBranches] = useState<Branch[]>([]);
  const [originId, setOriginId] = useState("");
  const [destId, setDestId] = useState("");
  const [sender, setSender] = useState({ name: "", phone: "", address: "" });
  const [receiver, setReceiver] = useState({ name: "", phone: "", address: "", area: "" });
  const [weight, setWeight] = useState("1");
  const [description, setDescription] = useState("");
  const [paymentType, setPaymentType] = useState<"PREPAID" | "COD">("PREPAID");
  const [codAmount, setCodAmount] = useState("0");
  const [fee, setFee] = useState<Fee | null>(null); // live fee preview
  const [submitting, setSubmitting] = useState(false);
  const [booked, setBooked] = useState<Booked | null>(null); // after success

  // 1) load branches once, when the guard says we are ready
  useEffect(() => {
    if (!ready) return;
    api
      .get("/api/branches")
      .then((res) => setBranches(res.data.branches))
      .catch(() => toast.error("Could not load branches"));
  }, [ready]);

  // 2) LIVE FEE: whenever branch or weight changes, ask the server (wait 0.4s after typing stops)
  useEffect(() => {
  const kg = Number(weight);

  if (!originId || !destId || !(kg > 0)) {
    return;
  }

  let cancelled = false;

  const timer = setTimeout(() => {
    api
      .post("/api/public/fee", {
        originBranchId: originId,
        destinationBranchId: destId,
        weightKg: kg,
      })
      .then((res) => {
        if (!cancelled) {
          setFee(res.data.fee);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFee(null);
        }
      });
  }, 400);

  return () => {
    cancelled = true;
    clearTimeout(timer);
  };
}, [originId, destId, weight]);

  // 3) submit the booking
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!originId || !destId) {
      toast.error("Please choose both branches");
      return;
    }
    setSubmitting(true);
    try {
      const body: Record<string, unknown> = {
        originBranchId: originId,
        destinationBranchId: destId,
        sender :{...sender,city: {type: String,required: true,trim: true}},
        receiver: { ...receiver, area: receiver.area || undefined },
        weightKg: Number(weight),
        description: description || undefined,
        paymentType,
      };
      if (paymentType === "COD") body.codProductAmount = Number(codAmount) || 0;
      // NOTE: we do NOT send any price. The server calculates it.

      const res = await api.post("/api/parcels", body);
      setBooked(res.data.parcel);
      toast.success("Parcel booked!");
    } catch {
      toast.error("Could not load branches");
    }finally {
      setSubmitting(false);
    }
  }
 
  if (!ready) return <div className="p-10 text-center">Loading...</div>;

  // success screen
  if (booked) {
    return (
      <div className="min-h-screen bg-slate-50 p-6 md:p-10">
        <div className="max-w-xl mx-auto">
          <Card>
            <CardHeader><CardTitle>Parcel booked ✅</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div>Your tracking ID:</div>
              <div className="text-2xl font-bold font-mono">{booked.trackingId}</div>
              <div className="text-sm">Delivery charge: ৳{booked.deliveryCharge}</div>
              {booked.codAmountDue > 0 && <div className="text-sm">Receiver pays on delivery: ৳{booked.codAmountDue}</div>}
              <div className="flex gap-2 pt-2">
                <Link href={`/dashboard/customer/parcels/${booked._id}`}><Button>View parcel</Button></Link>
                <Link href="/dashboard/customer/parcels"><Button variant="outline">My parcels</Button></Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const cod = paymentType === "COD" ? Number(codAmount) || 0 : 0;

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="max-w-2xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold">Book a parcel</h1>

        <form onSubmit={submit} className="space-y-6">
          <Card>
            <CardHeader><CardTitle>1. Route and weight</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>From (Origin branch)</Label>
                <select className={selectClass} value={originId} onChange={(e) => setOriginId(e.target.value)}>
                  <option value="">-- Choose --</option>
                  {branches.map((b) => <option key={b._id} value={b._id}>{b.name} ({b.district})</option>)}
                </select>
              </div>
              <div>
                <Label>To (Destination branch)</Label>
                <select className={selectClass} value={destId} onChange={(e) => setDestId(e.target.value)}>
                  <option value="">-- Choose --</option>
                  {branches.map((b) => <option key={b._id} value={b._id}>{b.name} ({b.district})</option>)}
                </select>
              </div>
              <div>
                <Label>Weight (kg)</Label>
                <Input type="number" step="0.1" min="0.1" value={weight} onChange={(e) => setWeight(e.target.value)} />
              </div>
              <div>
                <Label>What is inside? (optional)</Label>
                <Input value={description} maxLength={200} onChange={(e) => setDescription(e.target.value)} placeholder="Books" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>2. Sender (you)</CardTitle></CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <div><Label>Name</Label><Input required value={sender.name} onChange={(e) => setSender({ ...sender, name: e.target.value })} /></div>
              <div><Label>Phone</Label><Input required value={sender.phone} onChange={(e) => setSender({ ...sender, phone: e.target.value })} placeholder="01712345678" /></div>
              <div className="sm:col-span-2"><Label>Address</Label><Input required value={sender.address} onChange={(e) => setSender({ ...sender, address: e.target.value })} /></div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>3. Receiver</CardTitle></CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <div><Label>Name</Label><Input required value={receiver.name} onChange={(e) => setReceiver({ ...receiver, name: e.target.value })} /></div>
              <div><Label>Phone</Label><Input required value={receiver.phone} onChange={(e) => setReceiver({ ...receiver, phone: e.target.value })} placeholder="01898765432" /></div>
              <div><Label>Area (optional)</Label><Input value={receiver.area} onChange={(e) => setReceiver({ ...receiver, area: e.target.value })} /></div>
              <div className="sm:col-span-2"><Label>Address</Label><Input required value={receiver.address} onChange={(e) => setReceiver({ ...receiver, address: e.target.value })} /></div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>4. Payment</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-6 text-sm">
                <label className="flex items-center gap-2">
                  <input type="radio" checked={paymentType === "PREPAID"} onChange={() => setPaymentType("PREPAID")} />
                  Prepaid (pay online)
                </label>
                <label className="flex items-center gap-2">
                  <input type="radio" checked={paymentType === "COD"} onChange={() => setPaymentType("COD")} />
                  Cash on Delivery
                </label>
              </div>
              {paymentType === "COD" && (
                <div>
                  <Label>Product price (৳) that the receiver will pay</Label>
                  <Input type="number" min="0" value={codAmount} onChange={(e) => setCodAmount(e.target.value)} />
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Fee (live)</CardTitle></CardHeader>
            <CardContent className="space-y-1 text-sm">
              {fee ? (
                <>
                  <div className="text-3xl font-bold text-emerald-600">৳{fee.total}</div>
                  <div>Base ৳{fee.base} + extra {fee.extraKg} kg = ৳{fee.extraCharge}</div>
                  {paymentType === "COD" && <div className="font-semibold">Receiver pays on delivery: ৳{fee.total + cod}</div>}
                </>
              ) : (
                <div className="text-slate-500">Choose both branches and a weight to see the fee.</div>
              )}
            </CardContent>
          </Card>

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? "Booking..." : "Book parcel"}
          </Button>
        </form>
      </div>
    </div>
  );
}