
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

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

// 1. Branch information returned by populate()

interface BranchInfo {
  _id?: string;
  name?: string;
  district?: string;
}

// 2. Parcel information returned by backend

interface ParcelItem {
  _id: string;
  trackingId: string;
  status: string;

  sender?: {
    name?: string;
    phone?: string;
  };

  receiver?: {
    name?: string;
    phone?: string;
  };

  originBranchId?: BranchInfo | string | null;
  destinationBranchId?: BranchInfo | string | null;
  currentBranchId?: BranchInfo | string | null;

  createdAt?: string;
}

// 3. Pagination response

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

const PARCEL_STATUSES = [
  "BOOKED",
  "RECEIVED_AT_ORIGIN",
  "IN_TRANSIT",
  "RECEIVED_AT_DESTINATION",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "FAILED",
  "CANCELLED",
];

const LIMIT = 10;

export default function AdminParcelsPage() {
  const router = useRouter();

  const { data: session, isPending } = authClient.useSession();

  // 4. Store parcel data

  const [parcels, setParcels] = useState<ParcelItem[]>([]);
  const [pagination, setPagination] =
    useState<PaginationInfo | null>(null);

  // 5. Search, filter and pagination states

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  // 6. Loading and error states

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // 7. Check Admin permission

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

  // 8. Load parcels from backend

  useEffect(() => {
    if (
      isPending ||
      !session ||
      session.user.role !== "admin"
    ) {
      return;
    }

    let cancelled = false;

    const loadParcels = async () => {
      try {
        setLoading(true);
        setError("");

        // Build query parameters
        const params = new URLSearchParams({
          page: String(page),
          limit: String(LIMIT),
        });

        if (search.trim()) {
          params.set("q", search.trim());
        }

        if (status) {
          params.set("status", status);
        }

        // Call backend API
        const response = await api.get(
          `/api/admin/parcels?${params.toString()}`
        );

        if (cancelled) return;

        setParcels(response.data.parcels);
        setPagination(response.data.pagination);
      } catch (err) {
        console.error("Admin parcels error:", err);

        if (!cancelled) {
          setError("Failed to load parcels. Please try again.");
          setParcels([]);
          setPagination(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadParcels();

    // Prevent an old request from updating this page
    return () => {
      cancelled = true;
    };
  }, [session, isPending, page, search, status]);

  // 9. Get branch name safely

  const getBranchName = (
    branch: BranchInfo | string | null | undefined
  ) => {
    if (!branch || typeof branch === "string") {
      return "Not available";
    }

    return [branch.name, branch.district]
      .filter(Boolean)
      .join(", ") || "Not available";
  };

  // 10. Format parcel status

  const formatStatus = (value: string) => {
    return value.replaceAll("_", " ");
  };

  // 11. Wait for authentication

  if (
    isPending ||
    !session ||
    session.user.role !== "admin"
  ) {
    return (
      <div className="p-10 text-center">
        Loading Admin Parcel Monitoring...
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Page Header */}

      <div>
        <p className="text-sm font-medium text-blue-600">
          ADMIN PANEL
        </p>

        <h1 className="mt-2 text-3xl font-bold">
          Parcel Monitoring
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          View and monitor all ParcelPro shipments.
        </p>
      </div>

      {/* Search and Filter */}

      <Card>
        <CardHeader>
          <CardTitle>Search and Filter Parcels</CardTitle>
        </CardHeader>

        <CardContent className="grid gap-4 sm:grid-cols-2">

          {/* Search */}

          <div>
            <label className="mb-2 block text-sm font-medium">
              Search Parcel
            </label>

            <Input
              placeholder="Tracking ID, sender, receiver or phone..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>

          {/* Status Filter */}

          <div>
            <label className="mb-2 block text-sm font-medium">
              Filter by Status
            </label>

            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="">All Statuses</option>

              {PARCEL_STATUSES.map((item) => (
                <option key={item} value={item}>
                  {formatStatus(item)}
                </option>
              ))}
            </select>
          </div>

        </CardContent>
      </Card>

      {/* Parcel Summary */}

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-slate-500">
              Total Matching Parcels
            </p>

            <p className="mt-2 text-3xl font-bold">
              {loading ? "..." : pagination?.total ?? 0}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-slate-500">
              Current Page
            </p>

            <p className="mt-2 text-3xl font-bold">
              {loading ? "..." : pagination?.page ?? 1}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Error Message */}

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Parcel Table */}

      <Card>
        <CardHeader>
          <CardTitle>All Parcels</CardTitle>
        </CardHeader>

        <CardContent>

          {loading ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Loading parcels...
            </p>
          ) : parcels.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No parcels found.
            </p>
          ) : (
            <div className="overflow-x-auto">

              <table className="w-full min-w-[850px] text-left text-sm">

                <thead>
                  <tr className="border-b bg-slate-50">
                    <th className="p-3">Tracking ID</th>
                    <th className="p-3">Sender</th>
                    <th className="p-3">Receiver</th>
                    <th className="p-3">Origin</th>
                    <th className="p-3">Destination</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {parcels.map((parcel) => (
                    <tr
                      key={parcel._id}
                      className="border-b last:border-0 hover:bg-slate-50"
                    >
                      <td className="p-3 font-medium">
                        {parcel.trackingId}
                      </td>

                      <td className="p-3">
                        <p>{parcel.sender?.name || "N/A"}</p>
                        <p className="text-xs text-slate-500">
                          {parcel.sender?.phone || ""}
                        </p>
                      </td>

                      <td className="p-3">
                        <p>{parcel.receiver?.name || "N/A"}</p>
                        <p className="text-xs text-slate-500">
                          {parcel.receiver?.phone || ""}
                        </p>
                      </td>

                      <td className="p-3">
                        {getBranchName(parcel.originBranchId)}
                      </td>

                      <td className="p-3">
                        {getBranchName(parcel.destinationBranchId)}
                      </td>

                      <td className="p-3">
                        <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                          {formatStatus(parcel.status)}
                        </span>
                      </td>

                      <td className="p-3">
                        <Button  size="sm" variant="outline">
                          <Link
                            href={`/dashboard/admin/parcels/${parcel._id}`}
                          >
                            View Details
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          )}

          {/* Pagination */}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4">

            <p className="text-sm text-slate-500">
              Page {pagination?.page ?? 1} of {pagination?.pages ?? 0}
              {" · "}
              {pagination?.total ?? 0} parcels
            </p>

            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={loading || page <= 1}
                onClick={() => setPage((current) => current - 1)}
              >
                Previous
              </Button>

              <Button
                variant="outline"
                size="sm"
                disabled={
                  loading ||
                  !pagination ||
                  page >= pagination.pages
                }
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </Button>
            </div>

          </div>

        </CardContent>
      </Card>

    </div>
  );
}
