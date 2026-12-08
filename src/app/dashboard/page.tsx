"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function DashboardPage() {
  const router = useRouter();

  // ১. Better Auth থেকে বর্তমান লগইন করা ইউজারের সেশন নেওয়া
  const { data: session, isPending } = authClient.useSession();
  const [isBackendVerified, setIsBackendVerified] = useState(false);

  // ২. লগইন না থাকলে /login পেজে পাঠিয়ে দেওয়া
  useEffect(() => {
    if (!isPending && !session) {
      router.push("/login");
    }
  }, [isPending, session, router]);

  // ৩. Express Backend-এ JWT টোকেন পাঠিয়ে যাচাই করা
  useEffect(() => {
    const checkBackend = async () => {
      if (!session) return;

      try {
        await api.get("/api/users/me");
        setIsBackendVerified(true);
      } catch (error) {
        if (axios.isAxiosError(error)) {
          toast.error(error.response?.data?.message || "Backend error");
        } else {
          toast.error("Something went wrong");
        }
      }
    };

    checkBackend();
  }, [session]);

  const handleLogout = async () => {
    await authClient.signOut();
    toast.success("Logged out");
    router.push("/login");
  };

  if (isPending || !session) {
    return <div className="p-10 text-center">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Hello, {session.user.name}</h1>
            <div className="flex gap-2 mt-2">
              <Badge variant="secondary" className="uppercase">
                Role: {session.user.role}
              </Badge>
              {isBackendVerified && (
                <Badge className="bg-emerald-600">Express JWT Verified</Badge>
              )}
            </div>
          </div>

          <Button variant="destructive" onClick={handleLogout}>
            Log Out
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Quick Menu</CardTitle>
          </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
  {/* সবার জন্য */}
  <Button  variant="outline">
    <Link href="/fee-calculator">Delivery Fee Calculator</Link>
  </Button>

  {/* শুধু customer-এর জন্য */}
  {session.user.role === "customer" && (
    <>
      <Button >
        <Link href="/customer/book">Book a parcel</Link>
      </Button>
      <Button  variant="outline">
        <Link href="/customer/parcels">My parcels</Link>
      </Button>
    </>
  )}

  {/* শুধু admin-এর জন্য */}
  {session.user.role === "admin" && (
    <Button  className="bg-emerald-600 hover:bg-emerald-700">
      <Link href="/admin/branches">Manage Branches (Admin)</Link>
    </Button>
  )}
</CardContent>
        </Card>
      </div>
    </div>
  );
}