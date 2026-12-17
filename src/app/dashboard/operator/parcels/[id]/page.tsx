
"use client";

import { useEffect, useState,useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import axios from "axios";
import { toast } from "sonner";

import { authClient } from "@/lib/auth-client";
import api from "@/lib/api";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

// 1. Branch information
interface BranchInfo {
  _id?: string;
  name: string;
  district: string;
}

// 2. Parcel information
interface ParcelDetails {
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

  paymentType: string;
  paymentStatus: string;
  deliveryCharge: number;
  codAmountDue: number;

  failedReason?: string;
  attemptCount: number;

  createdAt: string;
}

// 3. Tracking event information
interface TrackingEventItem {
  _id: string;
  status: string;
  note: string;
  actorRole?: string;
  createdAt: string;
}

// 4. Backend response
interface ParcelDetailsResponse {
  success: boolean;
  message: string;
  parcel: ParcelDetails;
  events: TrackingEventItem[];
}

export default function OperatorParcelDetailsPage() {
  const router = useRouter();
  const params = useParams();

  const parcelId = String(params.id);

  const { data: session, isPending } = authClient.useSession();

  const [parcel, setParcel] = useState<ParcelDetails | null>(null);
  const [events, setEvents] = useState<TrackingEventItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // 5. Fetch parcel details
 // 1. PURE helper function: ONLY fetches data and returns it. NO setState inside!
const fetchParcelData = useCallback(async () => {
  const response = await api.get<ParcelDetailsResponse>(
    `/api/operator/parcels/${parcelId}`
  );
  return response.data;
}, [parcelId]);

// 2. Reusable function for handleAction (Section 7)
const getParcelDetails = useCallback(async () => {
  try {
    const data = await fetchParcelData();
    setParcel(data.parcel);
    setEvents(data.events || []);
  } catch (error) {
    if (axios.isAxiosError(error)) {
      toast.error(error.response?.data?.message || "Failed to load parcel");
    } else {
      toast.error("Something went wrong");
    }
  } finally {
    setLoading(false);
  }
}, [fetchParcelData]);

// 3. Effect (Section 6): Calls the pure fetch, then updates state in .then() / async callback
useEffect(() => {
  if (isPending) return;

  if (!session) {
    router.replace("/login");
    return;
  }

  if (session.user.role !== "operator") {
    router.replace("/dashboard");
    return;
  }

  let cancelled = false; // Prevents updating state if user leaves the page mid-request

  fetchParcelData()
    .then((data) => {
      if (!cancelled) {
        setParcel(data.parcel);
        setEvents(data.events || []);
      }
    })
    .catch((error) => {
      if (!cancelled) {
        if (axios.isAxiosError(error)) {
          toast.error(error.response?.data?.message || "Failed to load parcel");
        } else {
          toast.error("Something went wrong");
        }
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
}, [session, isPending, router, fetchParcelData]);

  
// Common handler for parcel actions
async function handleAction(
  action: string,
  successMessage: string,
  extraData: Record<string, string> = {}
) {
  try {
    setActionLoading(true);

    await api.post(
      `/api/operator/parcels/${parcelId}/${action}`,
      extraData
    );

    toast.success(successMessage);

    // Load the latest parcel information
    await getParcelDetails();
  } catch (error) {
    if (axios.isAxiosError(error)) {
      toast.error(
        error.response?.data?.message || "Action failed"
      );
    } else {
      toast.error("Something went wrong");
    }
  } finally {
    setActionLoading(false);
  }
}

// Receive parcel
function handleReceive() {
  handleAction(
    "receive",
    "Parcel received successfully"
  );
}

// Dispatch parcel
function handleDispatch() {
  handleAction(
    "dispatch",
    "Parcel dispatched successfully"
  );
}

//  Out for Delivery

function handleOutForDelivery() {
  handleAction(
    "out-for-delivery",
    "Parcel is now out for delivery"
  );
}
// Deleverd
function handleDeliver() {
  const confirmed = window.confirm(
    "Are you sure this parcel has been delivered and payment collected if COD?"
  );

  if (!confirmed) return;

  handleAction(
    "deliver",
    "Parcel delivered successfully"
  );
}

// Retry
function handleRetry() {
  const confirmed = window.confirm(
    "Do you want to retry delivery for this parcel?"
  );

  if (!confirmed) return;

  handleAction(
    "retry",
    "Parcel sent for delivery again"
  );
}



// Fail delivery needs a reason
function handleFailDelivery() {
  const reason = window.prompt(
    "Enter delivery failure reason:"
  );

  if (!reason || reason.trim().length < 3) {
    toast.error(
      "Please enter a reason of at least 3 characters"
    );
    return;
  }

  handleAction(
    "fail",
    "Delivery marked as failed",
    { reason: reason.trim() }
  );
}
if (isPending || loading) {
  return <div className="p-10 text-center">Loading parcel...</div>;
}

if (!parcel) {
  return (
    <div className="p-10 text-center">
      <p>Parcel not found.</p>
      <Button className="mt-4" onClick={() => router.back()}>
        Go Back
      </Button>
    </div>
  );
}

const status = parcel.status;

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-bold">
            Parcel Details
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Tracking ID: {parcel.trackingId}
          </p>
        </div>

        <Button
          variant="outline"
          onClick={() => router.back()}
        >
          Back to Parcels
        </Button>
      </div>

      {/* Status */}
      <Card>
        <CardContent className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm text-slate-500">
              Current Status
            </p>

            <p className="mt-1 text-xl font-bold text-blue-700">
              {parcel.status.replaceAll("_", " ")}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">
              Payment Status
            </p>

            <p className="mt-1 font-semibold">
              {parcel.paymentStatus}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Sender and Receiver */}
      <div className="grid gap-5 md:grid-cols-2">

        <Card>
          <CardHeader>
            <CardTitle>Sender Information</CardTitle>
          </CardHeader>

          <CardContent className="space-y-2 text-sm">
            <p><strong>Name:</strong> {parcel.sender.name}</p>
            <p><strong>Phone:</strong> {parcel.sender.phone}</p>
            <p><strong>Address:</strong> {parcel.sender.address}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Receiver Information</CardTitle>
          </CardHeader>

          <CardContent className="space-y-2 text-sm">
            <p><strong>Name:</strong> {parcel.receiver.name}</p>
            <p><strong>Phone:</strong> {parcel.receiver.phone}</p>
            <p><strong>Address:</strong> {parcel.receiver.address}</p>
            <p><strong>Area:</strong> {parcel.receiver.area || "N/A"}</p>
          </CardContent>
        </Card>

      </div>

      {/* Branch Information */}
      <Card>
        <CardHeader>
          <CardTitle>Branch Information</CardTitle>
        </CardHeader>

        <CardContent className="grid gap-4 sm:grid-cols-3">

          <div>
            <p className="text-xs text-slate-500">Origin Branch</p>
            <p className="font-semibold">
              {parcel.originBranchId?.name || "N/A"}
            </p>
            <p className="text-sm text-slate-500">
              {parcel.originBranchId?.district || ""}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">Destination Branch</p>
            <p className="font-semibold">
              {parcel.destinationBranchId?.name || "N/A"}
            </p>
            <p className="text-sm text-slate-500">
              {parcel.destinationBranchId?.district || ""}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">Current Branch</p>
            <p className="font-semibold">
              {parcel.currentBranchId?.name || "N/A"}
            </p>
            <p className="text-sm text-slate-500">
              {parcel.currentBranchId?.district || ""}
            </p>
          </div>

        </CardContent>
      </Card>

      {/* Parcel Information */}
      <Card>
        <CardHeader>
          <CardTitle>Parcel Information</CardTitle>
        </CardHeader>

        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
          <p><strong>Weight:</strong> {parcel.weightKg} kg</p>
          <p><strong>Payment Type:</strong> {parcel.paymentType}</p>
          <p><strong>Delivery Charge:</strong> ৳{parcel.deliveryCharge}</p>
          <p><strong>COD Amount Due:</strong> ৳{parcel.codAmountDue}</p>
          <p><strong>Delivery Attempts:</strong> {parcel.attemptCount}</p>
          <p><strong>Description:</strong> {parcel.description || "N/A"}</p>
        </CardContent>
      </Card>

      {/* Failed Reason */}
      {parcel.failedReason && (
        <Card>
          <CardHeader>
            <CardTitle>Delivery Failure Information</CardTitle>
          </CardHeader>

          <CardContent>
            <p>{parcel.failedReason}</p>
          </CardContent>
        </Card>
      )}

      {/* Operator Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Parcel Actions</CardTitle>
        </CardHeader>

        <CardContent className="flex flex-wrap gap-3">

         {(status === "BOOKED" || status === "IN_TRANSIT") && (
  <Button
    onClick={handleReceive}
    disabled={actionLoading}
  >
    {actionLoading ? "Receiving..." : "Receive Parcel"}  Receive Parcel
  </Button>
)}

          {status === "RECEIVED_AT_ORIGIN" && (
            <Button
              disabled={actionLoading}
              onClick={handleDispatch}
            > {actionLoading ? "Dispatching..." : "Dispatch Parcel"}
              Dispatch Parcel
            </Button>
          )}

          {status === "IN_TRANSIT" && (
            <Button
              disabled={actionLoading}
              onClick={() =>
                handleAction("receive", "Parcel received at destination branch")
              }
            >
              Receive at Destination
            </Button>
          )}

          
{status === "RECEIVED_AT_DESTINATION" && (
  <Button
    onClick={handleOutForDelivery}
    disabled={actionLoading}
  >
    {actionLoading
      ? "Processing..."
      : "Out for Delivery"} Out for Delivery
  </Button>
)}


         {status === "OUT_FOR_DELIVERY" && (
          <>
  <Button
    onClick={handleDeliver}
    disabled={actionLoading}
  >
    {actionLoading
      ? "Delivering..."
      : "Deliver Parcel"}Deliver Parcel
  </Button>

              <Button
                variant="destructive"
                disabled={actionLoading}
                onClick={handleFailDelivery}
              >
                Failed Delivery
              </Button>
            </>
          )}

         
{status === "FAILED" && (
  <Button
    onClick={handleRetry}
    disabled={actionLoading}
  >
    {actionLoading
      ? "Retrying..."
      : "Retry Delivery"}  Retry Delivery
  </Button>
)}


          {actionLoading && (
            <p className="w-full text-sm text-slate-500">
              Processing action...
            </p>
          )}

          {![
            "BOOKED",
            "RECEIVED_AT_ORIGIN",
            "IN_TRANSIT",
            "RECEIVED_AT_DESTINATION",
            "OUT_FOR_DELIVERY",
            "FAILED",
          ].includes(status) && (
            <p className="text-sm text-slate-500">
              No actions available for this parcel.
            </p>
          )}

        </CardContent>
      </Card>

      {/* Tracking Timeline */}
      <Card>
        <CardHeader>
          <CardTitle>Tracking Timeline</CardTitle>
        </CardHeader>

        <CardContent>
          {events.length === 0 ? (
            <p className="text-sm text-slate-500">
              No tracking history available.
            </p>
          ) : (
            <div className="space-y-5">
              {events.map((event) => (
                <div
                  key={event._id}
                  className="relative border-l-2 border-blue-200 pb-3 pl-5"
                >
                  <div className="absolute -left-[7px] top-1 h-3 w-3 rounded-full bg-blue-600" />

                  <p className="font-semibold">
                    {event.status.replaceAll("_", " ")}
                  </p>

                  <p className="mt-1 text-sm text-slate-600">
                    {event.note || "Status updated"}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    {new Date(event.createdAt).toLocaleString()}
                  </p>

                  {event.actorRole && (
                    <p className="text-xs text-slate-400">
                      Updated by: {event.actorRole}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

    </div>
  );
}
