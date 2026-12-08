"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

// A "hook" = a small reusable helper. Use it at the top of any page that needs a role.
// Not logged in -> /login. Wrong role -> /dashboard. Right role -> ready = true.
export function useRequireRole(role: string) {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession(); // who is logged in?
  const myRole = (session?.user as { role?: string } | undefined)?.role;

  useEffect(() => {
    if (isPending) return ; // still checking, wait
    if (!session) router.push("/login");
    else if (myRole !== role) router.push("/dashboard");
  }, [isPending, session, myRole, role, router]);

  return { ready: !isPending && !!session && myRole === role };
}