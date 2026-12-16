
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { authClient } from "@/lib/auth-client";
import api from "@/lib/api";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

// 1. Backend response-এর TypeScript types

interface AdminOverview {
  totalCustomers: number;
  totalOperators: number;
  totalBranches: number;
  activeBranches: number;
  totalParcels: number;
  parcelStatuses: Record<string, number>;
  recentActivities: RecentActivity[];
}

interface RecentActivity {
  _id: string;
  parcelId?: {
    _id?: string;
    trackingId?: string;
  } | null;
  status: string;
  branchId?: {
    _id?: string;
    name?: string;
    district?: string;
  } | null;
  note?: string;
  actorRole?: string;
  createdAt: string;
}

export default function AdminDashboardPage() {
  const router = useRouter();

  const { data: session, isPending } = authClient.useSession();

  // 2. Store backend data in React state

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // 3. Load dashboard overview from backend

  const loadOverview = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/api/admin/overview");

      setOverview(response.data.overview);
    } catch (err) {
      console.error("Admin overview error:", err);
      setError("Failed to load dashboard statistics.");
    } finally {
      setLoading(false);
    }
  };

  // 4. Check admin permission and load data

 // Check admin permission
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

// Load dashboard overview
useEffect(() => {
  if (isPending || !session || session.user.role !== "admin") return;

  let cancelled = false;

  async function loadOverview() {
    try {
      const response = await api.get("/api/admin/overview");

      if (!cancelled) {
        setOverview(response.data.overview);
        setError("");
      }
    } catch (err) {
      console.error("Admin overview error:", err);

      if (!cancelled) {
        setError("Failed to load dashboard statistics.");
      }
    } finally {
      if (!cancelled) {
        setLoading(false);
      }
    }
  }

  loadOverview();

  return () => {
    cancelled = true;
  };
}, [session, isPending]);

  // 5. Wait for session verification

  if (isPending || !session || session.user.role !== "admin") {
    return (
      <div className="p-10 text-center">
        Loading Admin Dashboard...
      </div>
    );
  }

  // 6. Admin navigation cards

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

  // 7. Dashboard statistics

  const statistics = [
    {
      title: "Total Customers",
      value: overview?.totalCustomers ?? 0,
    },
    {
      title: "Total Operators",
      value: overview?.totalOperators ?? 0,
    },
    {
      title: "Total Branches",
      value: overview?.totalBranches ?? 0,
    },
    {
      title: "Active Branches",
      value: overview?.activeBranches ?? 0,
    },
    {
      title: "Total Parcels",
      value: overview?.totalParcels ?? 0,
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

      {/* Administrator Information */}

      <Card>
        <CardHeader>
          <CardTitle>Administrator Information</CardTitle>
        </CardHeader>

        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-sm text-slate-500">Name</p>
            <p className="font-semibold">{session.user.name}</p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Account Role</p>
            <p className="font-semibold uppercase text-blue-600">
              {session.user.role}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Email</p>
            <p className="font-semibold">{session.user.email}</p>
          </div>
        </CardContent>
      </Card>

      {/* Live Dashboard Statistics */}

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">
              Dashboard Overview
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Live statistics from your ParcelPro database.
            </p>
          </div>

          <button
            onClick={loadOverview}
            disabled={loading}
            className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "Refresh Data"}
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {statistics.map((item) => (
            <Card key={item.title}>
              <CardContent className="p-5">
                <p className="text-sm text-slate-500">
                  {item.title}
                </p>

                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {loading ? "..." : item.value}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Parcel Status Overview */}

      <Card>
        <CardHeader>
          <CardTitle>Parcel Status Overview</CardTitle>
        </CardHeader>

        <CardContent>
          {loading ? (
            <p className="text-sm text-slate-500">
              Loading parcel statuses...
            </p>
          ) : Object.keys(overview?.parcelStatuses ?? {}).length === 0 ? (
            <p className="text-sm text-slate-500">
              No parcel status data available.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Object.entries(overview?.parcelStatuses ?? {}).map(
                ([status, count]) => (
                  <div
                    key={status}
                    className="rounded-lg border p-4"
                  >
                    <p className="text-sm font-medium text-slate-500">
                      {status.replaceAll("_", " ")}
                    </p>

                    <p className="mt-2 text-2xl font-bold">
                      {count}
                    </p>
                  </div>
                )
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Parcel Activities */}

      <Card>
        <CardHeader>
          <CardTitle>Recent Parcel Activities</CardTitle>
        </CardHeader>

        <CardContent>
          {loading ? (
            <p className="text-sm text-slate-500">
              Loading recent activities...
            </p>
          ) : (overview?.recentActivities ?? []).length === 0 ? (
            <p className="text-sm text-slate-500">
              No recent parcel activities found.
            </p>
          ) : (
            <div className="space-y-4">
              {overview?.recentActivities.map((activity) => (
                <div
                  key={activity._id}
                  className="rounded-lg border p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">
                      {activity.parcelId?.trackingId ?? "Parcel"}
                    </p>

                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                      {activity.status.replaceAll("_", " ")}
                    </span>
                  </div>

                  <p className="mt-2 text-sm text-slate-600">
                    {activity.note || "No additional note."}
                  </p>

                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500">
                    <span>
                      Branch:{" "}
                      {activity.branchId?.name
                        ? `${activity.branchId.name}, ${activity.branchId.district ?? ""}`
                        : "Not specified"}
                    </span>

                    <span>
                      By: {activity.actorRole || "Unknown"}
                    </span>

                    <span>
                      {new Date(activity.createdAt).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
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
            Dashboard statistics and parcel activities are connected
            to the Admin backend API.
          </p>
        </CardContent>
      </Card>

    </div>
  );
}
