
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import api from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";

// import { Button } from "@/components/ui/button";



interface Customer {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role: string;
  status: "active" | "suspended" | "deactivated";
}

interface Branch {
  _id: string;
  name: string;
  code: string;
  district: string;
  isActive: boolean;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export default function AdminCustomersPage() {
  const router = useRouter();

  // 1. Check logged-in user
  const { data: session, isPending } = authClient.useSession();

  // 2. Store customer data
  const [customers, setCustomers] = useState<Customer[]>([]);

  // 3. Store pagination information
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0,
  });

  // 4. Store search input
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  // 5. Other page states
  const [selectedCustomer, setSelectedCustomer] =
    useState<Customer | null>(null);

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  // Dialog 

const [statusDialog, setStatusDialog] = useState<{
  customer: Customer;
  status: "active" | "suspended";
} | null>(null);

// branches

const [branches, setBranches] = useState<Branch[]>([]);

const [selectedBranchId, setSelectedBranchId] =
  useState("");

const [roleDialogCustomer, setRoleDialogCustomer] =
  useState<Customer | null>(null);

const [roleLoading, setRoleLoading] = useState(false);


  // 6. Admin permission check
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

  // 7. Load customers from backend
  useEffect(() => {
    if (isPending || !session || session.user.role !== "admin") {
      return;
    }

    const loadCustomers = async () => {
      try {
        setLoading(true);
        setMessage("");

        const response = await api.get("/api/admin/customers", {
          params: {
            page: pagination.page,
            limit: pagination.limit,
            q: searchTerm,
          },
        });

        setCustomers(response.data.customers || []);
        setPagination(response.data.pagination);
      } catch (error) {
        setMessage(
          error instanceof Error
            ? error.message
            : "Failed to load customers"
        );
      } finally {
        setLoading(false);
      }
    };

    loadCustomers();
  }, [
    session,
    isPending,
    pagination.page,
    pagination.limit,
    searchTerm,
  ]);

  // 7. Load branches from backend

  useEffect(() => {
  if (isPending || !session || session.user.role !== "admin") {
    return;
  }

  const loadBranches = async () => {
    try {
      const response = await api.get("/api/admin/branches");

      const activeBranches: Branch[] = (
        response.data.branches || []
      ).filter((branch: Branch) => branch.isActive);

      setBranches(activeBranches);
    } catch (error) {
      console.error("Failed to load branches:", error);
      setMessage("Failed to load branches");
    }
  };

  loadBranches();
}, [session, isPending]);

  // 8. Search customers
  const handleSearch = () => {
    setPagination((previous) => ({
      ...previous,
      page: 1,
    }));

    setSearchTerm(searchInput.trim());
  };

  // 9. Suspend or reactivate customer function
  const handleStatusChange = async (
    customer: Customer,
    status: "active" | "suspended"
  ) => {
    const confirmed = window.confirm(
      `Are you sure you want to set ${customer.name} as ${status}?`
    );

    if (!confirmed) return;

    try {
      setMessage("");

      await api.patch(
        `/api/admin/users/${customer._id}/status`,
        { status }
      );

      setMessage(`Customer ${status} successfully!`);

      // Reload current customer list
      const response = await api.get("/api/admin/customers", {
        params: {
          page: pagination.page,
          limit: pagination.limit,
          q: searchTerm,
        },
      });

      setCustomers(response.data.customers || []);
      setPagination(response.data.pagination);

      setSelectedCustomer(null);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Failed to update customer"
      );
    }
  };

  // 9. role changing function

const handleRoleChange = async () => {
  if (!roleDialogCustomer || !selectedBranchId) {
    setMessage("Please select a branch");
    return;
  }

  try {
    setRoleLoading(true);
    setMessage("");

    await api.patch(
      `/api/admin/users/${roleDialogCustomer._id}/role`,
      {
        role: "operator",
        branchId: selectedBranchId,
      }
    );

    setMessage(
      `${roleDialogCustomer.name} is now an operator`
    );

    // Remove this user from the customer list
    setCustomers((previous) =>
      previous.filter(
        (customer) =>
          customer._id !== roleDialogCustomer._id
      )
    );

    setPagination((previous) => ({
      ...previous,
      total: Math.max(0, previous.total - 1),
    }));

    setRoleDialogCustomer(null);
    setSelectedBranchId("");
  } catch (error) {
    setMessage(
      error instanceof Error
        ? error.message
        : "Failed to change user role"
    );
  } finally {
    setRoleLoading(false);
  }
};


  // 10. Loading screen
  if (isPending || loading) {
    return (
      <div className="p-8">
        Loading Customer Management...
      </div>
    );
  }

  if (!session || session.user.role !== "admin") {
    return <div className="p-8">Checking Admin permission...</div>;
  }

  return (
    <div className="space-y-6">

      {/* Page heading */}
      <div>
        <h1 className="text-3xl font-bold">
          Customer Management
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          View, search and manage ParcelPro customers.
        </p>
      </div>

      {/* Message */}
      {message && (
        <div className="rounded-lg border p-3 text-sm">
          {message}
        </div>
      )}

      {/* Search */}
      <section className="rounded-xl border bg-white p-5">
        <h2 className="mb-3 text-lg font-semibold">
          Search Customers
        </h2>

        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSearch();
            }}
            placeholder="Search name, email or phone..."
            className="min-w-0 flex-1 rounded-lg border p-3"
          />

          <button
            onClick={handleSearch}
            className="rounded-lg bg-blue-600 px-6 py-3 text-white"
          >
            Search
          </button>
        </div>
      </section>

      {/* Customer list */}
      <section className="rounded-xl border bg-white p-5">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-semibold">
            All Customers
          </h2>

          <p className="text-sm text-slate-500">
            Total: {pagination.total}
          </p>
        </div>

        {customers.length === 0 ? (
          <p className="py-8 text-center text-slate-500">
            No customers found.
          </p>
        ) : (
          <div className="space-y-3">
            {customers.map((customer) => (
              <div
                key={customer._id}
                className="rounded-lg border p-4"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="font-semibold">
                      {customer.name}
                    </h3>

                    <p className="text-sm text-slate-500">
                      {customer.email}
                    </p>

                    <p className="text-sm text-slate-500">
                      {customer.phone || "No phone number"}
                    </p>

                    <span
                      className={`mt-2 inline-block rounded-full px-3 py-1 text-xs ${
                        customer.status === "active"
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {customer.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => setSelectedCustomer(customer)}
                      className="rounded-lg border px-3 py-2 text-sm"
                    >
                      Details
                    </button>

                    {customer.status === "active" ? (
                      <button
                      onClick={() => setStatusDialog({ customer, status: "suspended" })}
                        className="rounded-lg bg-red-600 px-3 py-2 text-sm text-white"
                      >
                        Suspend
                      </button>
                    ) : customer.status === "suspended" ? (
                      <button
                       onClick={() => setStatusDialog({ customer, status: "active" })}
                        className="rounded-lg bg-green-600 px-3 py-2 text-sm text-white"
                      >
                        Reactivate
                      </button>
                    ) : null}
                    <Button
  variant="outline"
  onClick={() => {
    setRoleDialogCustomer(customer);
    setSelectedBranchId("");
  }}
>
  Make Operator
</Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-500">
            Page {pagination.page} of {pagination.pages}
          </p>

          <div className="flex gap-2">
            <button
              disabled={pagination.page <= 1}
              onClick={() =>
                setPagination((previous) => ({
                  ...previous,
                  page: previous.page - 1,
                }))
              }
              className="rounded-lg border px-4 py-2 disabled:opacity-40"
            >
              Previous
            </button>

            <button
              disabled={pagination.page >= pagination.pages}
              onClick={() =>
                setPagination((previous) => ({
                  ...previous,
                  page: previous.page + 1,
                }))
              }
              className="rounded-lg border px-4 py-2 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {/* Customer Details */}
      {/* {selectedCustomer && (
    //     <section className="rounded-xl border bg-white p-5">
    //       <div className="flex items-center justify-between">
    //         <h2 className="text-xl font-semibold">
    //           Customer Details
    //         </h2>

    //         <button
    //           onClick={() => setSelectedCustomer(null)}
    //           className="rounded-lg border px-3 py-2"
    //         >
    //           Close
    //         </button>
    //       </div>

    //       <div className="mt-4 space-y-2 text-sm">
    //         <p>
    //           <strong>Name:</strong> {selectedCustomer.name}
    //         </p>

    //         <p>
    //           <strong>Email:</strong> {selectedCustomer.email}
    //         </p>

    //         <p>
    //           <strong>Phone:</strong>{" "}
    //           {selectedCustomer.phone || "Not provided"}
    //         </p>

    //         <p>
    //           <strong>Role:</strong> {selectedCustomer.role}
    //         </p>

    //         <p>
    //           <strong>Status:</strong> {selectedCustomer.status}
    //         </p>
    //       </div>
    //     </section>
    //   )}
    // </div>


  ); */}
  {/* Customer Details Dialog */}
<Dialog
  open={!!selectedCustomer}
  onOpenChange={(open) => {
    if (!open) setSelectedCustomer(null);
  }}
>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Customer Details</DialogTitle>

      <DialogDescription>
        View customer account information.
      </DialogDescription>
    </DialogHeader>

    {selectedCustomer && (
      <div className="space-y-3 text-sm">
        <p>
          <strong>Name:</strong> {selectedCustomer.name}
        </p>

        <p>
          <strong>Email:</strong> {selectedCustomer.email}
        </p>

        <p>
          <strong>Phone:</strong>{" "}
          {selectedCustomer.phone || "Not provided"}
        </p>

        <p>
          <strong>Role:</strong> {selectedCustomer.role}
        </p>

        <p>
          <strong>Status:</strong> {selectedCustomer.status}
        </p>
      </div>
    )}
  </DialogContent>
</Dialog>


{/* Suspend / Reactivate Confirmation */}
<AlertDialog
  open={!!statusDialog}
  onOpenChange={(open) => {
    if (!open) setStatusDialog(null);
  }}
>
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>
        {statusDialog?.status === "suspended"
          ? "Suspend Customer?"
          : "Reactivate Customer?"}
      </AlertDialogTitle>

      <AlertDialogDescription>
        Are you sure you want to{" "}
        {statusDialog?.status}{" "}
        {statusDialog?.customer.name}?
      </AlertDialogDescription>
    </AlertDialogHeader>

    <AlertDialogFooter>
      <AlertDialogCancel>
        Cancel
      </AlertDialogCancel>

      <AlertDialogAction
        disabled={!statusDialog}
        onClick={async (event) => {
          event.preventDefault();

          if (!statusDialog) return;

          await handleStatusChange(
            statusDialog.customer,
            statusDialog.status
          );
        }}
        className={
          statusDialog?.status === "suspended"
            ? "bg-red-600 hover:bg-red-700"
            : "bg-green-600 hover:bg-green-700"
        }
      >
        Confirm
      </AlertDialogAction>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>


{/* Assign Operator Dialog */}
<Dialog
  open={!!roleDialogCustomer}
  onOpenChange={(open) => {
    if (!open) {
      setRoleDialogCustomer(null);
      setSelectedBranchId("");
    }
  }}
>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Assign Operator</DialogTitle>

      <DialogDescription>
        Select a branch for this customer.
      </DialogDescription>
    </DialogHeader>

    {roleDialogCustomer && (
      <div className="space-y-4">
        <div>
          <p className="text-sm font-medium">
            Customer Name
          </p>

          <p className="text-sm text-slate-500">
            {roleDialogCustomer.name}
          </p>
        </div>

        <div>
          <p className="mb-2 text-sm font-medium">
            Select Branch
          </p>

          <Select
            value={selectedBranchId}
            onValueChange={(value) => setSelectedBranchId(value ?? "")}
          >
            <SelectTrigger>
              <SelectValue placeholder="Choose a branch" />
            </SelectTrigger>

            <SelectContent>
              {branches.map((branch) => (
                <SelectItem
                  key={branch._id}
                  value={branch._id}
                >
                  {branch.name} - {branch.district}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {branches.length === 0 && (
            <p className="mt-2 text-sm text-red-600">
              No active branches available.
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            disabled={roleLoading}
            onClick={() => {
              setRoleDialogCustomer(null);
              setSelectedBranchId("");
            }}
          >
            Cancel
          </Button>

          <Button
            disabled={
              !selectedBranchId ||
              roleLoading
            }
            onClick={handleRoleChange}
          >
            {roleLoading
              ? "Assigning..."
              : "Confirm Assignment"}
          </Button>
        </div>
      </div>
    )}
  </DialogContent>
</Dialog>

   </div>
  );
}



