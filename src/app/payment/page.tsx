
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import axios from "axios";

type PaymentStatus =
  | "success"
  | "failed"
  | "cancelled"
  | "pending";

export default function PaymentPage() {
  const searchParams = useSearchParams();

  const status = searchParams.get("status") as PaymentStatus | null;
  const tranId = searchParams.get("tranId");

  const [loading, setLoading] = useState(true);
  const [verified, setVerified] = useState(false);
  const [message, setMessage] = useState("");

  // Verify successful or pending payments with our backend.
  useEffect(() => {
    async function checkPayment() {
      if (status !== "success" && status !== "pending") {
        setLoading(false);
        return;
      }

      if (!tranId) {
        setMessage("Transaction ID is missing.");
        setLoading(false);
        return;
      }

      try {
        const res = await api.get(
          `/api/payments/${encodeURIComponent(tranId)}/status`
        );

        setVerified(res.data.payment.status === "PAID");

        if (res.data.payment.status !== "PAID") {
          setMessage("Payment is not confirmed yet.");
        }
     } catch (error) {
  const message = axios.isAxiosError(error)
    ? error.response?.data?.message
    : undefined;

  setMessage(message || "Could not verify payment.");
} finally {
  setLoading(false);
}
    }

    checkPayment();
 }, [status, tranId]);

  let title = "Payment Result";
  let description = message;
  
  if (loading) {
    title = "Checking Payment...";
    description = "Please wait while we verify your payment.";
  } else if (verified) {
    title = "Payment Successful";
    description = "Your payment has been verified successfully.";
  } else if (status === "failed") {
    title = "Payment Failed";
    description = "Your payment could not be completed.";
  } else if (status === "cancelled") {
    title = "Payment Cancelled";
    description = "You cancelled the payment process.";
  } else if (status === "pending") {
    title = "Payment Pending";
    description = message || "Your payment is waiting for confirmation.";
  } else if (status === "success") {
    title = "Payment Not Confirmed";
    description = message || "Payment verification failed.";
  } else {
    title = "Invalid Payment Request";
    description = "Payment information is missing or invalid.";
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-center">
            {title}
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-4 text-center">
          <p className="text-slate-600">{description}</p>

          {tranId && (
            <p className="text-sm break-all">
              Transaction ID: {tranId}
            </p>
          )}

          {!loading && status === "pending" && !verified && (
            <Button
              variant="outline"
              className="w-full"
              onClick={() => window.location.reload()}
            >
              Check Again
            </Button>
          )}

          {!loading && (
            <Link href="/dashboard" className="block">
              <Button className="w-full">
                Go to Dashboard
              </Button>
            </Link>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
