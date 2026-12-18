
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";

import api from "@/lib/api";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type PaymentStatus =
  | "success"
  | "failed"
  | "cancelled"
  | "pending";

export default function PaymentPage() {
  const [status, setStatus] = useState<PaymentStatus | null>(null);
  const [tranId, setTranId] = useState("");

  const [loading, setLoading] = useState(true);
  const [verified, setVerified] = useState(false);
  const [verificationError, setVerificationError] = useState(false);
  const [message, setMessage] = useState("");

  // Read payment information from the URL.
  useEffect(() => {
    async function checkPayment() {
      const params = new URLSearchParams(window.location.search);

      const urlStatus = params.get("status");
      const urlTranId = params.get("tranId");

      const validStatuses: PaymentStatus[] = [
        "success",
        "failed",
        "cancelled",
        "pending",
      ];

      if (urlStatus && validStatuses.includes(urlStatus as PaymentStatus)) {
        setStatus(urlStatus as PaymentStatus);
      }

      if (!urlTranId) {
        setMessage("Transaction ID is missing.");
        setLoading(false);
        return;
      }

      setTranId(urlTranId);

      try {
        // Always ask our backend for the real payment status.
        const res = await api.get(
          `/api/payments/${encodeURIComponent(urlTranId)}/status`
        );

        const paymentStatus = res.data.payment.status;

        if (paymentStatus === "PAID") {
          setVerified(true);
          setMessage("Your payment has been verified successfully.");
        } else {
          setMessage("Payment has not been confirmed yet.");
        }
      } catch (error) {
        const errorMessage = axios.isAxiosError(error)
          ? error.response?.data?.message
          : undefined;

        setVerificationError(true);
        setMessage(errorMessage || "Could not verify payment.");
      } finally {
        setLoading(false);
      }
    }

    checkPayment();
  }, []);

  let title = "Payment Result";
  let description = message;

  if (loading) {
    title = "Checking Payment...";
    description = "Please wait while we verify your payment.";
  } else if (verified) {
    title = "Payment Successful";
    description = "Your payment has been verified successfully.";
  } else if (verificationError) {
    title = "Could Not Verify Payment";
    description = message;
  } else if (status === "failed") {
    title = "Payment Failed";
    description = "The payment gateway returned a failed result.";
  } else if (status === "cancelled") {
    title = "Payment Cancelled";
    description = "You cancelled the payment process.";
  } else if (status === "pending") {
    title = "Payment Pending";
    description = message || "Your payment is waiting for confirmation.";
  } else if (status === "success") {
    title = "Payment Not Confirmed";
    description = message || "Payment verification is not complete.";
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

          {!loading && !verified && tranId && (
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
