"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { authClient } from "@/lib/auth-client";

const ROLE_HOME: Record<string, string> = {
  customer: "/dashboard/customer",
  operator: "/dashboard/operator",
  admin: "/dashboard/admin",
  owner: "/dashboard/admin",
};

export default function DashboardRedirectPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (isPending) return;

    if (!session) {
      router.replace("/login");
      return;
    }

    const role = String(session.user.role ?? "").toLowerCase();
    router.replace(ROLE_HOME[role] ?? "/dashboard/customer");
  }, [session, isPending, router]);

  return <div className="p-10 text-center">Redirecting...</div>;
}