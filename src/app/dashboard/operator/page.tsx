"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";

import api from "@/lib/api";
import { useRequireRole } from "@/lib/useRequireRole";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type DashboardCounters = {
  booked: number;
  atBranch: number;
  incoming: number;
  outForDelivery: number;
};

export default function OperatorDashboardPage() {
  useRequireRole("operator");

  const [counters, setCounters] = useState<DashboardCounters>({
    booked: 0,
    atBranch: 0,
    incoming: 0,
    outForDelivery: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  // Runs on page open, and again every time refreshKey changes
  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      try {
        const res = await api.get<DashboardCounters>("/api/operator/dashboard");
        if (cancelled) return;
        setCounters(res.data);
        setError("");
      } catch (err) {
        if (cancelled) return;
        setError(
          axios.isAxiosError(err)
            ? err.response?.data?.message || "Failed to load dashboard"
            : "Failed to load dashboard"
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  // Refresh button: show loading, then trigger the effect again
  function handleRefresh() {
    setLoading(true);
    setRefreshKey((key) => key + 1);
  }

  const dashboardItems = [
    {
      title: "Booked Parcels",
      value: counters.booked,
      description: "Parcels waiting at your origin branch",
      href: "/dashboard/operator/parcels?view=booked",
    },
    {
      title: "At My Branch",
      value: counters.atBranch,
      description: "Parcels currently at your branch",
      href: "/dashboard/operator/parcels?view=at-branch",
    },
    {
      title: "Incoming Parcels",
      value: counters.incoming,
      description: "Parcels coming to your destination branch",
      href: "/dashboard/operator/parcels?view=incoming",
    },
    {
      title: "Out for Delivery",
      value: counters.outForDelivery,
      description: "Parcels waiting for final delivery",
      href: "/dashboard/operator/parcels?view=destined",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Operator Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Manage parcels assigned to your branch.
          </p>
        </div>

        <Button onClick={handleRefresh} disabled={loading}>
          {loading ? "Loading..." : "Refresh"}
        </Button>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {dashboardItems.map((item) => (
          <Link href={item.href} key={item.title}>
            <Card className="h-full transition hover:shadow-md">
              <CardHeader>
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {item.title}
                </CardTitle>
              </CardHeader>

              <CardContent>
                <p className="text-3xl font-bold">
                  {loading ? "..." : item.value}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {item.description}
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Parcel Management</CardTitle>
        </CardHeader>

        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Open your branch parcel list to receive, dispatch, and update
            parcel delivery status.
          </p>

          <Button >
            <Link href="/dashboard/operator/parcels?view=at-branch">
              View Branch Parcels
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}