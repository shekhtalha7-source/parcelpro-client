
"use client";

import { isAxiosError } from "axios";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import api from "@/lib/api";
import { authClient } from "@/lib/auth-client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";

// Branch information returned by populate()
interface BranchInfo {
  _id: string;
  name: string;
  district: string;
}

// Parcel information
interface ParcelInfo {
  _id: string;
  trackingId: string;
  status: string;

  sender: {
    name: string;
    phone: string;
    address: string;
  };

  receiver: {
    name: string;
    phone: string;
    address: string;
    area?: string;
  };

  originBranchId: BranchInfo;
  destinationBranchId: BranchInfo;
  currentBranchId: BranchInfo;

  weightKg: number;
  description?: string;

  paymentType: "PREPAID" | "COD";
  deliveryCharge: number;
  codProductAmount: number;
  codAmountDue: number;

  codCollectedAmount?: number;
  paymentStatus: string;

  failedReason?: string;
  attemptCount: number;
  estimatedDeliveryDate?: string;

  createdAt: string;
  updatedAt: string;
}

// Tracking history information
interface TrackingEventInfo {
  _id: string;
  status: string;
  note: string;
  branchId?: BranchInfo | null;
  actorRole?: string;
  createdAt: string;
}

interface DetailsResponse {
  parcel: ParcelInfo;
  trackingHistory: TrackingEventInfo[];
}

// Reusable information row
function InfoRow({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  return (
    <div className="flex flex-col gap-1 border-b py-3 sm:flex-row sm:justify-between">
      <span className="text-sm text-muted-foreground">
        {label}
      </span>

      <span className="break-words text-sm font-medium sm:text-right">
        {value ?? "Not available"}
      </span>
    </div>
  );
}

// Convert date into readable format
function formatDate(date?: string) {
  if (!date) return "Not available";

  return new Date(date).toLocaleString();
}

// Show branch name safely
function branchName(branch?: BranchInfo | null) {
  if (!branch) return "Not available";

  return `${branch.name}, ${branch.district}`;
}

export default function AdminParcelDetailsPage() {
  const router = useRouter();
  const params = useParams();

  const id = params.id as string;

  const { data: session, isPending } = authClient.useSession();

  const [parcel, setParcel] = useState<ParcelInfo | null>(null);

  const [trackingHistory, setTrackingHistory] = useState<
    TrackingEventInfo[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // 1. Check Admin access
  useEffect(() => {
    if (isPending) return;

    if (!session) {
      router.replace("/login");
      return;
    }

    if (session.user.role !== "admin") {
      router.replace("/dashboard");
    }
  }, [session, isPending, router]);

  // 2. Load parcel details
  useEffect(() => {
    if (isPending || !session || session.user.role !== "admin" || !id) {
      return;
    }

    let cancelled = false;

    const loadParcelDetails = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get<DetailsResponse>(
          `/api/admin/parcels/${id}`
        );

        if (cancelled) return;

        setParcel(response.data.parcel);
        setTrackingHistory(response.data.trackingHistory);
      } catch (error) {
  if (cancelled) return;

  if (isAxiosError(error)) {
    setError(
      error.response?.data?.message ||
        "Failed to load parcel details"
    );
  } else {
    setError("Failed to load parcel details");
  }
} finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadParcelDetails();

    return () => {
      cancelled = true;
    };
  }, [id, session, isPending]);

  // 3. Loading state
  if (isPending || loading) {
    return (
      <div className="p-6 text-center">
        Loading parcel details...
      </div>
    );
  }

  // 4. Error state
  if (error) {
    return (
      <div className="space-y-4 p-6">
        <p className="text-sm text-red-500">{error}</p>

        <Button onClick={() => router.back()} variant="outline">
          Go Back
        </Button>
      </div>
    );
  }

  // 5. If parcel does not exist
  if (!parcel) {
    return (
      <div className="p-6">
        <p>Parcel not found.</p>

        <Button
          className="mt-4"
          onClick={() => router.back()}
          variant="outline"
        >
          Go Back
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">
            Parcel Details
          </h1>

          <p className="text-sm text-muted-foreground">
            Tracking ID: {parcel.trackingId}
          </p>
        </div>

        <Button
          variant="outline"
          onClick={() =>
            router.push("/dashboard/admin/parcels")
          }
        >
          Back to Parcels
        </Button>
      </div>

      {/* Parcel Basic Information */}
      <Card>
        <CardHeader>
          <CardTitle>Parcel Information</CardTitle>
        </CardHeader>

        <CardContent>
          <InfoRow label="Tracking ID" value={parcel.trackingId} />
          <InfoRow label="Status" value={parcel.status} />
          <InfoRow label="Weight" value={`${parcel.weightKg} kg`} />
          <InfoRow label="Description" value={parcel.description} />
          <InfoRow label="Created At" value={formatDate(parcel.createdAt)} />
          <InfoRow
            label="Estimated Delivery"
            value={formatDate(parcel.estimatedDeliveryDate)}
          />
          <InfoRow label="Delivery Attempts" value={parcel.attemptCount} />

          {parcel.failedReason && (
            <InfoRow
              label="Failed Reason"
              value={parcel.failedReason}
            />
          )}
        </CardContent>
      </Card>

      {/* Sender and Receiver */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Sender Information</CardTitle>
          </CardHeader>

          <CardContent>
            <InfoRow label="Name" value={parcel.sender.name} />
            <InfoRow label="Phone" value={parcel.sender.phone} />
            <InfoRow label="Address" value={parcel.sender.address} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Receiver Information</CardTitle>
          </CardHeader>

          <CardContent>
            <InfoRow label="Name" value={parcel.receiver.name} />
            <InfoRow label="Phone" value={parcel.receiver.phone} />
            <InfoRow label="Address" value={parcel.receiver.address} />
            <InfoRow label="Area" value={parcel.receiver.area} />
          </CardContent>
        </Card>
      </div>

      {/* Branch Information */}
      <Card>
        <CardHeader>
          <CardTitle>Branch Information</CardTitle>
        </CardHeader>

        <CardContent>
          <InfoRow
            label="Origin Branch"
            value={branchName(parcel.originBranchId)}
          />

          <InfoRow
            label="Destination Branch"
            value={branchName(parcel.destinationBranchId)}
          />

          <InfoRow
            label="Current Branch"
            value={branchName(parcel.currentBranchId)}
          />
        </CardContent>
      </Card>

      {/* Payment Information */}
      <Card>
        <CardHeader>
          <CardTitle>Payment Information</CardTitle>
        </CardHeader>

        <CardContent>
          <InfoRow
            label="Payment Type"
            value={parcel.paymentType}
          />

          <InfoRow
            label="Payment Status"
            value={parcel.paymentStatus}
          />

          <InfoRow
            label="Delivery Charge"
            value={`৳${parcel.deliveryCharge}`}
          />

          {parcel.paymentType === "COD" && (
            <>
              <InfoRow
                label="Product Amount"
                value={`৳${parcel.codProductAmount}`}
              />

              <InfoRow
                label="Total COD Amount"
                value={`৳${parcel.codAmountDue}`}
              />

              <InfoRow
                label="Collected Amount"
                value={
                  parcel.codCollectedAmount !== undefined
                    ? `৳${parcel.codCollectedAmount}`
                    : "Not collected"
                }
              />
            </>
          )}
        </CardContent>
      </Card>

      {/* Tracking Timeline */}
      <Card>
        <CardHeader>
          <CardTitle>Tracking History</CardTitle>
        </CardHeader>

        <CardContent>
          {trackingHistory.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No tracking history available.
            </p>
          ) : (
            <div className="space-y-6">
              {trackingHistory.map((event, index) => (
                <div key={event._id} className="relative pl-6">
                  {/* Timeline line */}
                  {index !== trackingHistory.length - 1 && (
                    <div className="absolute left-[5px] top-3 h-full w-px bg-border" />
                  )}

                  {/* Timeline dot */}
                  <div className="absolute left-0 top-1.5 h-3 w-3 rounded-full bg-primary" />

                  <div className="space-y-1">
                    <p className="font-semibold">
                      {event.status}
                    </p>

                    <p className="text-sm text-muted-foreground">
                      {event.note || "No additional note"}
                    </p>

                    <p className="text-sm">
                      Branch: {branchName(event.branchId)}
                    </p>

                    <p className="text-xs text-muted-foreground">
                      By: {event.actorRole || "Not available"}
                    </p>

                    <p className="text-xs text-muted-foreground">
                      {formatDate(event.createdAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Admin Read-only Notice */}
      <p className="rounded-md border bg-muted p-4 text-sm text-muted-foreground">
        This page is for monitoring only. Parcel status and tracking
        history cannot be edited or deleted by Admin from this page.
      </p>
    </div>
  );
}
