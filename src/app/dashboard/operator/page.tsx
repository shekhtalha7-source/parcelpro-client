
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { toast } from "sonner";

import { authClient } from "@/lib/auth-client";
import api from "@/lib/api";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

// Backend response data structure
interface DashboardStats {
  atBranch: number;
  incoming: number;
  outForDelivery: number;
  failed: number;
}

interface DashboardResponse {
  success: boolean;
  message: string;
  stats: DashboardStats;
  lastUpdatedAt: string;
}

export default function OperatorDashboardPage() {
  const router = useRouter();

  // 1. Get logged-in user session
  const { data: session, isPending } = authClient.useSession();

  // 2. Store statistics
  const [stats, setStats] = useState<DashboardStats | null>(null);

  // 3. Loading state
  const [loading, setLoading] = useState(true);

  // 4. Refresh trigger
  const [refreshKey, setRefreshKey] = useState(0);

  // 5. Check login and role
  useEffect(() => {
    if (isPending) return;

    if (!session) {
      router.replace("/login");
      return;
    }

    if (session.user.role !== "operator") {
      router.replace("/dashboard");
    }
  }, [session, isPending, router]);

  // 6. Fetch dashboard statistics
  useEffect(() => {
    if (
      isPending ||
      !session ||
      session.user.role !== "operator"
    ) {
      return;
    }

    const getDashboardStats = async () => {
      try {
        setLoading(true);

        const response = await api.get<DashboardResponse>(
          "/api/operator/parcels/dashboard-stats"
        );

        setStats(response.data.stats);
      } catch (error) {
        if (axios.isAxiosError(error)) {
          toast.error(
            error.response?.data?.message ||
              "Failed to load dashboard"
          );
        } else {
          toast.error("Something went wrong");
        }
      } finally {
        setLoading(false);
      }
    };

    getDashboardStats();
  }, [session, isPending, refreshKey]);

  // 7. Refresh only dashboard data
  const handleRefresh = () => {
    setRefreshKey((previous) => previous + 1);
  };

  // 8. Loading screen
  if (isPending || !session || session.user.role !== "operator") {
    return (
      <div className="p-10 text-center">
        Loading Operator Dashboard...
      </div>
    );
  }

  // 9. Dashboard cards
  const cards = [
    {
      title: "At Branch",
      value: stats?.atBranch,
      description: "Parcels currently at your branch",
    },
    {
      title: "Incoming",
      value: stats?.incoming,
      description: "Parcels coming to your branch",
    },
    {
      title: "Out for Delivery",
      value: stats?.outForDelivery,
      description: "Parcels out for delivery",
    },
    {
      title: "Failed",
      value: stats?.failed,
      description: "Failed delivery parcels",
    },
  ];

  return (
    <div className="space-y-8">

      {/* Dashboard heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-bold">
            Operator Dashboard
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Welcome back, {session.user.name}
          </p>
        </div>

        <Button onClick={handleRefresh} disabled={loading}>
          {loading ? "Loading..." : "Refresh"}
        </Button>
      </div>

      {/* Statistics cards */}
      <section>
        <h2 className="mb-4 text-xl font-semibold">
          Parcel Statistics
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card) => (
            <Card key={card.title}>
              <CardHeader>
                <CardTitle className="text-sm text-slate-500">
                  {card.title}
                </CardTitle>
              </CardHeader>

              <CardContent>
                <p className="text-3xl font-bold">
                  {loading ? "..." : card.value ?? 0}
                </p>

                <p className="mt-2 text-xs text-slate-500">
                  {card.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Dashboard information */}
      <Card>
        <CardHeader>
          <CardTitle>Dashboard Information</CardTitle>
        </CardHeader>

        <CardContent>
          <p className="text-sm text-slate-600">
            Dashboard statistics are fetched from the ParcelPro backend.
          </p>

          <p className="mt-2 text-sm text-slate-500">
            Data source: MongoDB
          </p>
        </CardContent>
      </Card>

    </div>
  );
}
