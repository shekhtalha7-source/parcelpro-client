
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { authClient } from "@/lib/auth-client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AdminDashboardPage() {
  const router = useRouter();

  const { data: session, isPending } = authClient.useSession();

  // 1. Check login and admin permission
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

  // 2. Wait for session verification
  if (isPending || !session || session.user.role !== "admin") {
    return (
      <div className="p-10 text-center">
        Loading Admin Dashboard...
      </div>
    );
  }

  // 3. Admin navigation cards
  const adminModules = [
    {
      title: "Branch Management",
      description: "Create, update and manage ParcelPro branches.",
      href: "/dashboard/admin/branches",
      label: "Manage Branches",
    },
    {
      title: "Customer Management",
      description: "View and manage customer accounts and access.",
      href: "/dashboard/admin/customers",
      label: "Manage Customers",
    },
    {
      title: "Operator Management",
      description: "Manage operators and their assigned branches.",
      href: "/dashboard/admin/operators",
      label: "Manage Operators",
    },
    {
      title: "Parcel Monitoring",
      description: "Monitor parcel movement and delivery status.",
      href: "/dashboard/admin/parcels",
      label: "View Parcels",
    },
    {
      title: "Pricing Configuration",
      description: "Manage delivery pricing and rate configuration.",
      href: "/dashboard/admin/pricing",
      label: "Manage Pricing",
    },
    {
      title: "Fee Calculator",
      description: "Calculate parcel delivery charges.",
      href: "/fee-calculator",
      label: "Open Calculator",
    },
  ];

  return (
    <div className="space-y-8">

      {/* Header */}
      <div>
        <p className="text-sm font-medium text-blue-600">
          ADMIN PANEL
        </p>

        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          Admin Dashboard
        </h1>

        <p className="mt-2 text-slate-500">
          Welcome back, {session.user.name}.
          Manage your ParcelPro system from here.
        </p>
      </div>

      {/* Admin Information */}
      <Card>
        <CardHeader>
          <CardTitle>Administrator Information</CardTitle>
        </CardHeader>

        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-sm text-slate-500">
              Name
            </p>

            <p className="font-semibold">
              {session.user.name}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">
              Account Role
            </p>

            <p className="font-semibold uppercase text-blue-600">
              {session.user.role}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">
              Email
            </p>

            <p className="font-semibold">
              {session.user.email}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Admin Modules */}
      <section>
        <div className="mb-4">
          <h2 className="text-xl font-bold">
            System Management
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Select a module to manage your delivery system.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {adminModules.map((module) => (
            <Card
              key={module.title}
              className="flex flex-col transition-shadow hover:shadow-md"
            >
              <CardHeader>
                <CardTitle className="text-lg">
                  {module.title}
                </CardTitle>
              </CardHeader>

              <CardContent className="flex flex-1 flex-col">
                <p className="flex-1 text-sm text-slate-500">
                  {module.description}
                </p>

                <Link
                  href={module.href}
                  className="mt-5 inline-flex w-fit items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700"
                >
                  {module.label}
                  <span className="ml-2">→</span>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* System Information */}
      <Card>
        <CardHeader>
          <CardTitle>System Information</CardTitle>
        </CardHeader>

        <CardContent>
          <p className="text-sm text-slate-600">
            This dashboard provides access to ParcelPro management modules.
          </p>

          <p className="mt-2 text-sm text-slate-500">
            Live system statistics will be connected to the Admin backend API.
          </p>
        </CardContent>
      </Card>

    </div>
  );
}
