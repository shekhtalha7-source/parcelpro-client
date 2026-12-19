
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import api from "@/lib/api";
import { useRequireRole } from "@/lib/useRequireRole";
import StatusBadge from "../../../components/parcels/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import axios from "axios";
import { authClient } from "@/lib/auth-client";

// Parcel data structure
type Parcel = {
  _id: string;
  trackingId: string;
  status: string;
  paymentType: "PREPAID" | "COD"; // Add this
  paymentStatus: string;
  deliveryCharge: number;
  receiver: { name: string; area?: string };
  originBranchId: { name: string } | null;
  destinationBranchId: { name: string } | null;
  createdAt: string;
};

// Available parcel statuses
const STATUSES = [
  "BOOKED",
  "RECEIVED_AT_ORIGIN",
  "IN_TRANSIT",
  "RECEIVED_AT_DESTINATION",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "FAILED",
  "CANCELLED",
];

export default function MyParcelsPage() {
  // Customer protection
  const { ready } = useRequireRole("customer");

  // লগইন করা customer এর তথ্য
  const { data: session } = authClient.useSession();
  const user = session?.user as
    | { name?: string; email?: string; phone?: string }
    | undefined;



  // States
  const [parcels, setParcels] = useState<Parcel[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [status, setStatus] = useState("");
  const [input, setInput] = useState("");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [payingId, setPayingId] = useState<string | null>(null);

  // Start online payment for a parcel
  const handlePay = async (parcel: Parcel) => {
    // 1. Stop double clicks
    if (payingId) return;

    // 2. Make sure we have real customer details
    if (!user?.name || !user?.email || !user?.phone) {
      toast.error("Please complete your profile (name, email, phone) first");
      return;
    }

    try {
      setPayingId(parcel._id);

      // 3. Send real data. The backend takes the amount from the database.
      const res = await api.post("/api/payments/initiate", {
        parcelId: parcel._id,
        customerName: user.name,
        customerEmail: user.email,
        customerPhone: user.phone,
        customerAddress:
          parcel.receiver.area || parcel.originBranchId?.name || "Bangladesh",
        customerCity: parcel.originBranchId?.name || "Dhaka"
      });

      // 4. Go to the SSLCommerz payment page
      if (res.data.success && res.data.paymentUrl) {
        window.location.assign(res.data.paymentUrl);
        return; // keep the button disabled while the browser redirects
      }

      toast.error(res.data.message || "Could not start payment");
      setPayingId(null);
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? error.response?.data?.message
        : undefined;

      toast.error(message || "Payment initiation failed");
      setPayingId(null);
    }
  };
  // Load parcels from backend
  useEffect(() => {
    if (!ready) return;

    let cancelled = false;

    async function loadParcels() {
      try {
        const res = await api.get("/api/parcels", {
          params: {
            page,
            limit: 10,
            status: status || undefined,
            q: q || undefined,
          },
        });

        if (!cancelled) {
          setParcels(res.data.parcels);
          setPages(res.data.pagination.pages);
        }
      } catch {
        if (!cancelled) {
          toast.error("Could not load parcels");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadParcels();

    return () => {
      cancelled = true;
    };
  }, [ready, page, status, q]);

  // Search function
  function search(e: React.FormEvent) {
    e.preventDefault();

    const newQuery = input.trim();

    if (newQuery === q && page === 1) return;

    setLoading(true);
    setPage(1);
    setQ(newQuery);
  }

  // Wait for customer verification
  if (!ready) {
    return <div className="p-10 text-center">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="max-w-3xl mx-auto space-y-6">

        {/* Page heading */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">My parcels</h1>

          <Link href="/dashboard/customer/book">
            <Button>+ Book new</Button>
          </Link>
        </div>

        {/* Search and filter */}
        <form onSubmit={search} className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Search tracking ID, receiver name or phone"
          />

          <select
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
            value={status}
            onChange={(e) => {
              setLoading(true);
              setPage(1);
              setStatus(e.target.value);
            }}
          >
            <option value="">All statuses</option>

            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replaceAll("_", " ")}
              </option>
            ))}
          </select>

          <Button type="submit" variant="outline">
            Search
          </Button>
        </form>

        {/* Parcel list */}
        {loading ? (
          <div className="text-center text-slate-500">
            Loading...
          </div>
        ) : parcels.length === 0 ? (
          <div className="text-center text-slate-500">
            No parcels found.
          </div>
        ) : (
          <div className="space-y-2">
            {parcels.map((p) => (
              <Link
                key={p._id}
                href={`/dashboard/customer/parcels/${p._id}`}
                className="block"
              >
                <Card className="hover:bg-slate-100">
                  <CardContent className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <div className="font-mono font-semibold">
                        {p.trackingId}
                      </div>

                      <div className="text-sm text-slate-500">
                        {p.originBranchId?.name} → {p.destinationBranchId?.name}
                      </div>

                      <div className="text-sm text-slate-500">
                        To: {p.receiver.name} · ৳{p.deliveryCharge}
                      </div>
                    </div>

                    <StatusBadge status={p.status} />
                    {/* Payment button for unpaid PREPAID parcels */}
                    {p.paymentType === "PREPAID" &&
                      p.paymentStatus === "UNPAID" &&
                      p.status !== "CANCELLED" && (
                        <Button
                          size="sm"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handlePay(p);
                          }}
                        >
                          {payingId === p._id ? "Redirecting..." : "Pay Now"}
                        </Button>
                      )}
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}

        {/* Pagination */}
        <div className="flex items-center justify-center gap-3">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1 || loading}
            onClick={() => {
              setLoading(true);
              setPage(page - 1);
            }}
          >
            Previous
          </Button>

          <span className="text-sm">
            Page {page} of {pages}
          </span>

          <Button
            variant="outline"
            size="sm"
            disabled={page >= pages || loading}
            onClick={() => {
              setLoading(true);
              setPage(page + 1);
            }}
          >
            Next
          </Button>
        </div>

      </div>
    </div>
  );
}
