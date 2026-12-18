
"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";

import api from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { useRequireRole } from "@/lib/useRequireRole";

import StatusBadge from "../../../../../components/parcels/StatusBadge";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

// Branch information
type Branch = {
  name: string;
  district: string;
} | null;

// Complete parcel information
type ParcelDetail = {
  _id: string;
  trackingId: string;
  status: string;
  paymentType: string;
  paymentStatus: string;
  deliveryCharge: number;
  codProductAmount: number;
  codAmountDue: number;
  weightKg: number;
  description?: string;

  sender: {
    name: string;
    phone: string;
    address: string;
    city: string;
  };

  receiver: {
    name: string;
    phone: string;
    address: string;
    area?: string;
  };

  originBranchId: Branch;
  destinationBranchId: Branch;
  currentBranchId: Branch;
  estimatedDeliveryDate?: string;
};

type EventItem = {
  _id: string;
  status: string;
  note: string;
  createdAt: string;
};

function ParcelDetailContent() {
  // Customer role protection
  const { ready } = useRequireRole("customer");

  // Logged-in customer session
  const { data: session } = authClient.useSession();

  // Parcel ID from URL
  const { id } = useParams<{ id: string }>();

  // States
  const [parcel, setParcel] = useState<ParcelDetail | null>(null);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [paying, setPaying] = useState(false);
  const [refresh, setRefresh] = useState(0);

  // Load parcel details
  useEffect(() => {
    if (!ready) return;

    let cancelled = false;

    async function loadParcel() {
      try {
        const res = await api.get(`/api/parcels/${id}`);

        if (!cancelled) {
          setParcel(res.data.parcel);
          setEvents(res.data.events);
          setNotFound(false);
        }
      } catch {
        if (!cancelled) {
          setNotFound(true);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadParcel();

    return () => {
      cancelled = true;
    };
  }, [ready, id, refresh]);

  // Start SSLCommerz payment
  async function handlePayment() {
    if (!parcel) return;

    const customerEmail = session?.user?.email;

    if (!customerEmail) {
      toast.error("Customer email not found. Please login again.");
      return;
    }

    if (!parcel.sender.city) {
      toast.error("Sender city is missing. Please update parcel information.");
      return;
    }

    setPaying(true);

    try {
      // Send customer and parcel information to backend
      const res = await api.post("/api/payments/initiate", {
        parcelId: parcel._id,

        customerName: parcel.sender.name,
        customerEmail,
        customerPhone: parcel.sender.phone,
        customerAddress: parcel.sender.address,
        customerCity: parcel.sender.city,
      });

      // Backend returns SSLCommerz payment URL
      const paymentUrl = res.data.paymentUrl;

      if (!paymentUrl) {
        throw new Error("Payment URL was not received");
      }

      toast.success("Redirecting to payment gateway...");

      // Send customer to SSLCommerz
      window.location.assign(paymentUrl);
    } catch (error) {
      console.error("Payment initiation error:", error);
      toast.error("Could not start payment. Please try again.");
      setPaying(false);
    }
  }

  // Cancel parcel
  async function cancel() {
    const confirmed = window.confirm(
      "Cancel this parcel? This cannot be undone."
    );

    if (!confirmed) return;

    setCancelling(true);

    try {
      await api.post(`/api/parcels/${id}/cancel`);

      toast.success("Parcel cancelled");

      setLoading(true);
      setRefresh((previous) => previous + 1);
    } catch {
      toast.error("Could not cancel parcel");
    } finally {
      setCancelling(false);
    }
  }

  // Loading
  if (!ready || loading) {
    return <div className="p-10 text-center">Loading...</div>;
  }

  // Not found
  if (notFound || !parcel) {
    return (
      <div className="p-10 text-center space-y-3">
        <div>Parcel not found.</div>

        <Link href="/dashboard/customer/parcels">
          <Button variant="outline">Back to my parcels</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="max-w-2xl mx-auto space-y-6">

        {/* Back link */}
        <Link
          href="/dashboard/customer/parcels"
          className="text-sm text-slate-500"
        >
          ← My parcels
        </Link>

        {/* Parcel information */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <CardTitle className="font-mono">
                {parcel.trackingId}
              </CardTitle>

              <StatusBadge status={parcel.status} />
            </div>
          </CardHeader>

          <CardContent className="space-y-3 text-sm">
            <div>
              Route: {parcel.originBranchId?.name} →{" "}
              {parcel.destinationBranchId?.name}
            </div>

            <div>
              Now at: {parcel.currentBranchId?.name || "Not updated"}
            </div>

            <div>
              Weight: {parcel.weightKg} kg
              {parcel.description ? ` · ${parcel.description}` : ""}
            </div>

            <div>Delivery charge: ৳{parcel.deliveryCharge}</div>

            <div>
              Payment: {parcel.paymentType} (
              {parcel.paymentStatus.replaceAll("_", " ")})
            </div>

            {/* Pay Now: only unpaid PREPAID parcels */}
            {parcel.paymentType === "PREPAID" &&
              parcel.paymentStatus === "UNPAID" && (
                <div className="rounded-lg border bg-white p-4 space-y-3">
                  <div>
                    <p className="font-semibold">
                      Online Payment
                    </p>

                    <p className="text-slate-500">
                      Pay your delivery charge securely through SSLCommerz.
                    </p>
                  </div>

                  <Button
                    className="w-full"
                    onClick={handlePayment}
                    disabled={paying}
                  >
                    {paying
                      ? "Connecting to payment gateway..."
                      : `Pay Now ৳${parcel.deliveryCharge}`}
                  </Button>
                </div>
              )}

            {parcel.paymentStatus === "PAID" && (
              <p className="font-medium text-green-700">
                Payment completed successfully.
              </p>
            )}

            {parcel.paymentType === "COD" && (
              <div>
                Receiver pays on delivery: ৳{parcel.codAmountDue}
              </div>
            )}

            {parcel.estimatedDeliveryDate && (
              <div>
                Estimated delivery:{" "}
                {new Date(
                  parcel.estimatedDeliveryDate
                ).toLocaleDateString()}
              </div>
            )}

            {/* Cancel only when BOOKED */}
            {parcel.status === "BOOKED" && (
              <Button
                variant="destructive"
                className="mt-3"
                onClick={cancel}
                disabled={cancelling}
              >
                {cancelling ? "Cancelling..." : "Cancel parcel"}
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Sender and Receiver */}
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Sender</CardTitle>
            </CardHeader>

            <CardContent className="text-sm space-y-1">
              <div>{parcel.sender.name}</div>
              <div>{parcel.sender.phone}</div>
              <div>{parcel.sender.address}</div>
              <div>{parcel.sender.city}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Receiver</CardTitle>
            </CardHeader>

            <CardContent className="text-sm space-y-1">
              <div>{parcel.receiver.name}</div>
              <div>{parcel.receiver.phone}</div>
              <div>{parcel.receiver.address}</div>

              {parcel.receiver.area && (
                <div>{parcel.receiver.area}</div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Tracking timeline */}
        <Card>
          <CardHeader>
            <CardTitle>Timeline</CardTitle>
          </CardHeader>

          <CardContent>
            {events.length === 0 ? (
              <p className="text-sm text-slate-500">
                No tracking events yet.
              </p>
            ) : (
              <ol className="space-y-4 border-l-2 border-slate-200 pl-4">
                {events.map((ev) => (
                  <li key={ev._id} className="relative">
                    <span className="absolute -left-[22px] top-1 h-3 w-3 rounded-full bg-emerald-600" />

                    <div className="font-semibold text-sm">
                      {ev.status.replaceAll("_", " ")}
                    </div>

                    <div className="text-sm text-slate-600">
                      {ev.note}
                    </div>

                    <div className="text-xs text-slate-400">
                      {new Date(ev.createdAt).toLocaleString()}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// Suspense wrapper
export default function ParcelDetailPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center">Loading...</div>}>
      <ParcelDetailContent />
    </Suspense>
  );
}
