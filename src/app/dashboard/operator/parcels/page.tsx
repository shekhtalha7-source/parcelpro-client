
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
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
import Link from "next/link";

interface ParcelItem {
  _id: string;
  trackingId: string;
  status: string;
  paymentType: string;
  paymentStatus: string;
  weightKg: number;
  deliveryCharge: number;
  sender: {
    name: string;
  };
  receiver: {
    name: string;
    phone: string;
    area?: string;
  };
  createdAt: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

interface ParcelResponse {
  success: boolean;
  parcels: ParcelItem[];
  pagination: Pagination;
}

const STATUSES = [
  "BOOKED",
  "RECEIVED_AT_ORIGIN",
  "IN_TRANSIT",
  "RECEIVED_AT_DESTINATION",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "FAILED",
  "CANCELLED",
];

export default function OperatorParcelsPage() {
  const router = useRouter();

  const { data: session, isPending } = authClient.useSession();

  const [parcels, setParcels] = useState<ParcelItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0,
  });

  const [refreshKey, setRefreshKey] = useState(0);

  // Check authentication and role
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

  // Load parcels from backend
  useEffect(() => {
    if (isPending || !session || session.user.role !== "operator") {
      return;
    }

    const getParcels = async () => {
      try {
        setLoading(true);

        const response = await api.get<ParcelResponse>(
          "/api/operator/parcels",
          {
            params: {
              page,
              limit: 10,
              q: search || undefined,
              status: status || undefined,
            },
          }
        );

        setParcels(response.data.parcels);
        setPagination(response.data.pagination);
      } catch (error) {
        if (axios.isAxiosError(error)) {
          toast.error(
            error.response?.data?.message || "Failed to load parcels"
          );
        } else {
          toast.error("Something went wrong");
        }
      } finally {
        setLoading(false);
      }
    };

    getParcels();
  }, [session, isPending, page, search, status, refreshKey]);

  // Search submit
  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  // Reset filters
  const handleReset = () => {
    setSearchInput("");
    setSearch("");
    setStatus("");
    setPage(1);
  };

  if (isPending || !session || session.user.role !== "operator") {
    return (
      <div className="p-10 text-center">
        Loading Operator Parcels...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-bold">Parcel Management</h1>
          <p className="mt-2 text-sm text-slate-500">
            View and search parcels assigned to your branch.
          </p>
        </div>

        <Button
          onClick={() => setRefreshKey((previous) => previous + 1)}
          disabled={loading}
        >
          {loading ? "Loading..." : "Refresh"}
        </Button>
      </div>

      {/* Search and Filter */}
      <Card>
        <CardHeader>
          <CardTitle>Search Parcels</CardTitle>
        </CardHeader>

        <CardContent>
          <form
            onSubmit={handleSearch}
            className="flex flex-col gap-3 md:flex-row"
          >
            <input
              type="text"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Tracking ID, sender, receiver or phone"
              className="h-10 flex-1 rounded-md border px-3 text-sm"
            />

            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className="h-10 rounded-md border px-3 text-sm"
            >
              <option value="">All Statuses</option>

              {STATUSES.map((item) => (
                <option key={item} value={item}>
                  {item.replaceAll("_", " ")}
                </option>
              ))}
            </select>

            <Button type="submit">Search</Button>

            <Button
              type="button"
              variant="outline"
              onClick={handleReset}
            >
              Reset
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Parcel List */}
      <Card>
        <CardHeader>
          <CardTitle>
            Parcel List ({pagination.total})
          </CardTitle>
        </CardHeader>

        <CardContent>
          {loading ? (
            <p className="py-8 text-center text-slate-500">
              Loading parcels...
            </p>
          ) : parcels.length === 0 ? (
            <p className="py-8 text-center text-slate-500">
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
                    <th className="p-3">Status</th>
                    <th className="p-3">Payment</th>
                    <th className="p-3">Weight</th>
                    <th className="p-3">Charge</th>
                  </tr>
                </thead>

                <tbody>
                  {parcels.map((parcel) => (
                    <tr key={parcel._id} className="border-b">
                     <td className="p-3 font-semibold">
  <Link
    href={`/dashboard/operator/parcels/${parcel._id}`}
    className="text-blue-600 hover:underline"
  >
    {parcel.trackingId}
  </Link>
</td>

                      <td className="p-3">
                        {parcel.sender?.name || "N/A"}
                      </td>

                      <td className="p-3">
                        <p>{parcel.receiver?.name || "N/A"}</p>
                        <p className="text-xs text-slate-500">
                          {parcel.receiver?.phone || ""}
                        </p>
                      </td>

                      <td className="p-3">
                        <span className="rounded-full bg-blue-100 px-2 py-1 text-xs font-medium text-blue-700">
                          {parcel.status.replaceAll("_", " ")}
                        </span>
                      </td>

                      <td className="p-3">
                        <p>{parcel.paymentType}</p>
                        <p className="text-xs text-slate-500">
                          {parcel.paymentStatus}
                        </p>
                      </td>

                      <td className="p-3">
                        {parcel.weightKg} kg
                      </td>

                      <td className="p-3">
                        ৳{parcel.deliveryCharge}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          <div className="mt-5 flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Page {pagination.page} of {Math.max(1, pagination.pages)}
            </p>

            <div className="flex gap-2">
              <Button
                variant="outline"
                disabled={page <= 1 || loading}
                onClick={() => setPage((previous) => previous - 1)}
              >
                Previous
              </Button>

              <Button
                variant="outline"
                disabled={page >= pagination.pages || loading}
                onClick={() => setPage((previous) => previous + 1)}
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
