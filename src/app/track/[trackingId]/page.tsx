
"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import axios from "axios";

import api from "@/lib/api";
import StatusBadge from "../../components/parcels/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type Place = {
  name: string;
  area?: string;
  district: string;
} | null;

type TrackParcel = {
  trackingId: string;
  status: string;
  estimatedDeliveryDate?: string;
  originBranchId: Place;
  destinationBranchId: Place;
  currentBranchId: Place;
};

type TrackEvent = {
  _id: string;
  status: string;
  note: string;
  createdAt: string;
};

// Normal parcel journey
const STEPS = [
  "BOOKED",
  "RECEIVED_AT_ORIGIN",
  "IN_TRANSIT",
  "RECEIVED_AT_DESTINATION",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

// Convert branch object into text
const place = (p: Place) =>
  p ? `${p.name}, ${p.district}` : "-";

// Tracking component
function TrackResultContent() {
  const { trackingId } = useParams<{ trackingId: string }>();

  const [parcel, setParcel] = useState<TrackParcel | null>(null);
  const [events, setEvents] = useState<TrackEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    api
      .get(`/api/public/track/${encodeURIComponent(trackingId)}`)
      .then((res) => {
        if (cancelled) return;

        setParcel(res.data.parcel);
        setEvents(res.data.events);
      })
      .catch((err: unknown) => {
        if (cancelled) return;

        if (
          axios.isAxiosError(err) &&
          err.response?.status === 404
        ) {
          setNotFound(true);
        } else {
          setError("Something went wrong. Please try again.");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [trackingId]);

  // Loading state
  if (loading) {
    return (
      <div className="p-10 text-center">
        Loading...
      </div>
    );
  }

  // Error and not found state
  if (notFound || error || !parcel) {
    return (
      <div className="p-10 text-center space-y-3">
        <div>
          {error || "Parcel not found. Please check the tracking ID."}
        </div>

        <Link href="/track">
          <Button variant="outline">
            Try another ID
          </Button>
        </Link>
      </div>
    );
  }

  const stepIndex = STEPS.indexOf(parcel.status);

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="max-w-2xl mx-auto space-y-6">

        <Link
          href="/track"
          className="text-sm text-slate-500"
        >
          ← Track another
        </Link>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <CardTitle className="font-mono">
                {parcel.trackingId}
              </CardTitle>

              <StatusBadge status={parcel.status} />
            </div>
          </CardHeader>

          <CardContent className="space-y-4 text-sm">

            {/* Progress Bar */}
            <div className="flex gap-1">
              {STEPS.map((s, i) => (
                <div
                  key={s}
                  className={`h-2 flex-1 rounded ${
                    i <= stepIndex
                      ? "bg-emerald-600"
                      : "bg-slate-200"
                  }`}
                />
              ))}
            </div>

            {parcel.status === "CANCELLED" && (
              <div className="text-slate-600">
                This parcel was cancelled.
              </div>
            )}

            {parcel.status === "FAILED" && (
              <div className="text-red-600">
                Delivery failed. Please contact the branch.
              </div>
            )}

            <div>
              From: {place(parcel.originBranchId)}
            </div>

            <div>
              To: {place(parcel.destinationBranchId)}
            </div>

            <div>
              Now at: {place(parcel.currentBranchId)}
            </div>

            {parcel.estimatedDeliveryDate && (
              <div>
                Estimated delivery:{" "}
                {new Date(
                  parcel.estimatedDeliveryDate
                ).toLocaleDateString()}
              </div>
            )}

          </CardContent>
        </Card>

        {/* Timeline */}
        <Card>
          <CardHeader>
            <CardTitle>Timeline</CardTitle>
          </CardHeader>

          <CardContent>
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
          </CardContent>
        </Card>

      </div>
    </div>
  );
}

// Suspense wrapper for Next.js build
export default function TrackResultPage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center">
          Loading...
        </div>
      }
    >
      <TrackResultContent />
    </Suspense>
  );
}
