"use client";

import { Suspense, useEffect, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

interface DashboardLayoutProps {
  children: ReactNode;
}

// Loading screen (used for both Suspense and the session check)
function DashboardLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <p className="text-slate-500">Loading dashboard...</p>
    </div>
  );
}

// The real layout. It uses usePathname(), so it must live inside <Suspense>.
function DashboardShell({ children }: DashboardLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();

  // Get logged-in user
  const { data: session, isPending } = authClient.useSession();

  const [menuOpen, setMenuOpen] = useState(false);

  // Check authentication
  useEffect(() => {
    if (!isPending && !session) {
      router.replace("/login");
    }
  }, [isPending, session, router]);

  // Logout function
  const handleLogout = async () => {
    try {
      await authClient.signOut();
      toast.success("Logged out successfully");
      router.replace("/login");
    } catch {
      toast.error("Logout failed");
    }
  };

  // Loading screen
  if (isPending || !session) {
    return <DashboardLoading />;
  }

  const role = session.user.role;

  // Navigation menu based on user role
  const menuItems = [
    {
      title: "Dashboard",
      href: "/dashboard",
      roles: ["admin", "customer"],
    },
    {
      title: "Admin Dashboard",
      href: "/dashboard/admin",
      roles: ["admin"],
    },
    {
      title: "Customer Dashboard",
      href: "/dashboard/customer/parcels",
      roles: ["customer"],
    },
    {
      title: "Operator Dashboard",
      href: "/dashboard/operator",
      roles: ["operator"],
    },
    {
      title: "Book a Parcel",
      href: "/dashboard/customer/book",
      roles: ["customer"],
    },
    {
      title: "My Parcels",
      href: "/dashboard/customer/parcels",
      roles: ["customer"],
    },
    {
      title: "Manage Branches",
      href: "/dashboard/admin/branches",
      roles: ["admin"],
    },
    {
      title: "Fee Calculator",
      href: "/fee-calculator",
      roles: ["admin", "customer", "operator"],
    },
    {
      title: "Operator Management",
      href: "/dashboard/admin/operators",
      roles: ["admin"],
    },
    {
  title: "Customer Management",
  href: "/dashboard/admin/customers",
  roles: ["admin"],
},
 {
  title: "Admin Parcel Monitoring",
  href: "/dashboard/admin/parcels",
  roles: ["admin"],
},
{
  title: "Admin Management",
  href: "/dashboard/admin/admins",
  roles: ["admin", "owner"],
  ownerOnly: true,
},
  ];

 const isOwner =
  role === "owner" ||
  (session.user as { isOwner?: boolean }).isOwner === true;

const visibleMenuItems = role
  ? menuItems.filter((item) => {
      if (!item.roles.includes(role)) return false;
      if ("ownerOnly" in item && item.ownerOnly) return isOwner;
      return true;
    })
  : [];

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Mobile Header */}
      <header className="flex items-center justify-between border-b bg-white px-5 py-4 lg:hidden">
        <Link href="/dashboard" className="text-xl font-bold">
          ParcelPro
        </Link>

        <Button variant="outline" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? "Close" : "Menu"}
        </Button>
      </header>

      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside
          className={`
            fixed inset-y-0 left-0 z-40 w-64 border-r bg-white p-5
            transition-transform duration-200
            lg:relative lg:translate-x-0
            ${menuOpen ? "translate-x-0" : "-translate-x-full"}
          `}
        >
          {/* Logo */}
          <Link
            href="/dashboard"
            className="mb-8 block text-2xl font-bold text-blue-700"
          >
            ParcelPro
          </Link>

          {/* User Information */}
          <div className="mb-8 rounded-lg bg-slate-100 p-3">
            <p className="font-semibold text-slate-800">{session.user.name}</p>

            <p className="mt-1 text-xs uppercase text-blue-600">{role}</p>
          </div>

          {/* Navigation */}
          <nav className="space-y-2">
            <p className="mb-3 text-xs font-semibold uppercase text-slate-400">
              Main Menu
            </p>

            {visibleMenuItems.map((item) => {
              const isActive = pathname === item.href;

              return (
                <Link
                  key={item.title}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={`
                    block rounded-lg px-4 py-3 text-sm font-medium
                    transition-colors
                    ${
                      isActive
                        ? "bg-blue-600 text-white"
                        : "text-slate-600 hover:bg-slate-100"
                    }
                  `}
                >
                  {item.title}
                </Link>
              );
            })}
          </nav>

          {/* Logout */}
          <div className="absolute bottom-5 left-5 right-5">
            <Button
              variant="destructive"
              className="w-full"
              onClick={handleLogout}
            >
              Log Out
            </Button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="min-w-0 flex-1">
          {/* Desktop Header */}
          <header className="hidden items-center justify-between border-b bg-white px-8 py-5 lg:flex">
            <div>
              <h1 className="text-lg font-semibold text-slate-800">
                ParcelPro Dashboard
              </h1>

              <p className="text-sm text-slate-500">
                Manage your parcel activities
              </p>
            </div>

            <div className="text-right">
              <p className="font-medium text-slate-800">{session.user.name}</p>

              <p className="text-xs uppercase text-blue-600">{role}</p>
            </div>
          </header>

          {/* Current Page */}
          <div className="p-5 md:p-8">{children}</div>
        </main>
      </div>
    </div>
  );
}

// The exported layout is the Suspense wrapper, which fixes the build error.
export default function DashboardLayout({ children }: DashboardLayoutProps) {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <DashboardShell>{children}</DashboardShell>
    </Suspense>
  );
}