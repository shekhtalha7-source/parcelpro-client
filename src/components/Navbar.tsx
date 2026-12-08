"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";

export default function Navbar() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  async function logout() {
    await authClient.signOut();
    toast.success("Logged out");
    router.push("/");
    router.refresh();
  }

  return (
    <header className="border-b bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="text-lg font-bold text-emerald-700">
          ParcelPro
        </Link>

        <nav className="hidden items-center gap-1 sm:flex">
          <Button  variant="ghost" size="sm">
            <Link href="/track">Track</Link>
          </Button>
          <Button  variant="ghost" size="sm">
            <Link href="/fee-calculator">Fee</Link>
          </Button>
          <Button  variant="ghost" size="sm">
            <Link href="/branches">Branches</Link>
          </Button>
        </nav>

        <div className="flex items-center gap-2">
          {isPending ? null : session ? (
            <>
              <Button  size="sm" variant="outline">
                <Link href="/dashboard">Dashboard</Link>
              </Button>
              <Button size="sm" variant="destructive" onClick={logout}>
                Log out
              </Button>
            </>
          ) : (
            <>
              <Button  size="sm" variant="ghost">
                <Link href="/login">Login</Link>
              </Button>
              <Button  size="sm">
                <Link href="/register">Register</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}