
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import api from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface Customer {
  _id: string;
  name: string;
  email: string;
  phone?: string;
}

interface Branch {
  _id: string;
  name: string;
  district: string;
}

interface Operator {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role: "operator";
  status: "active" | "suspended" | "deactivated";
  branchId?: string;
}

export default function AdminOperatorsPage() {
  const router = useRouter();

  const { data: session, isPending } = authClient.useSession();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [operators, setOperators] = useState<Operator[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);

  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [selectedBranch, setSelectedBranch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
// state of Transfer Branch Feature
  const [selectedOperator, setSelectedOperator] =
  useState<Operator | null>(null);

const [selectedTransferBranch, setSelectedTransferBranch] =
  useState("");

const [transferLoading, setTransferLoading] = useState(false);
  // 1. Check Admin permission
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

  // 2. Load customers, operators and branches
  useEffect(() => {
    if (isPending || !session || session.user.role !== "admin") {
      return;
    }

    const loadData = async () => {
      try {
        setLoading(true);
        setMessage("");

        const [customerResponse, operatorResponse, branchResponse] =
          await Promise.all([
            api.get("/api/admin/customers"),
            api.get("/api/admin/operators"),
            api.get("/api/admin/branches?isActive=true&limit=100"),
          ]);

        setCustomers(customerResponse.data.customers || []);
        setOperators(operatorResponse.data.operators || []);
        setBranches(branchResponse.data.branches || []);
      } catch (error) {
        setMessage(
          error instanceof Error
            ? error.message
            : "Failed to load management data"
        );
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [session, isPending]);

  // 3. Assign customer as operator
  const handleAssignOperator = async () => {
    if (!selectedCustomer || !selectedBranch) {
      setMessage("Please select a customer and a branch.");
      return;
    }

    try {
      setSaving(true);
      setMessage("");

      await api.patch(
        `/api/admin/users/${selectedCustomer}/role`,
        {
          role: "operator",
          branchId: selectedBranch,
        }
      );

      setMessage("Operator assigned successfully!");

      setSelectedCustomer("");
      setSelectedBranch("");

      await refreshData();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Failed to assign operator"
      );
    } finally {
      setSaving(false);
    }
  };

  // 4. Suspend or reactivate operator
  const handleStatusChange = async (
    operatorId: string,
    status: "active" | "suspended"
  ) => {
    const confirmed = window.confirm(
      `Are you sure you want to set this operator as ${status}?`
    );

    if (!confirmed) return;

    try {
      setMessage("");

      await api.patch(
        `/api/admin/users/${operatorId}/status`,
        { status }
      );

      setMessage(`Operator ${status} successfully!`);

      await refreshData();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Failed to update operator"
      );
    }
  };

  // 5. Convert operator to customer
  const handleConvertToCustomer = async (operatorId: string) => {
    const confirmed = window.confirm(
      "Convert this operator to a customer?"
    );

    if (!confirmed) return;

    try {
      setMessage("");

      await api.patch(
        `/api/admin/users/${operatorId}/role`,
        { role: "customer" }
      );

      setMessage("Operator converted to customer!");

      await refreshData();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Failed to change user role"
      );
    }
  };
// 6. Transfer operator to another branch
const handleTransferBranch = async () => {
  if (!selectedOperator || !selectedTransferBranch) {
    setMessage("Please select a new branch.");
    return;
  }

  if (selectedOperator.branchId === selectedTransferBranch) {
    setMessage("Operator is already assigned to this branch.");
    return;
  }

  try {
    setTransferLoading(true);
    setMessage("");

    await api.patch(
      `/api/admin/users/${selectedOperator._id}/role`,
      {
        role: "operator",
        branchId: selectedTransferBranch,
      }
    );

    setMessage(
      `${selectedOperator.name} transferred successfully!`
    );

    setSelectedOperator(null);
    setSelectedTransferBranch("");

    await refreshData();
  } catch (error) {
    setMessage(
      error instanceof Error
        ? error.message
        : "Failed to transfer operator"
    );
  } finally {
    setTransferLoading(false);
  }
};
  // 7. Reload lists after an update
  const refreshData = async () => {
    const [customerResponse, operatorResponse] = await Promise.all([
      api.get("/api/admin/customers"),
      api.get("/api/admin/operators"),
    ]);

    setCustomers(customerResponse.data.customers || []);
    setOperators(operatorResponse.data.operators || []);
  };

  const getBranchName = (branchId?: string) => {
    const branch = branches.find(
      (item) => item._id === branchId
    );

    return branch
      ? `${branch.name}, ${branch.district}`
      : "Branch not found";
  };

  if (isPending || loading) {
    return <p className="p-8">Loading Operator Management...</p>;
  }

  if (!session || session.user.role !== "admin") {
    return <p className="p-8">Checking Admin permission...</p>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">
          Operator Management
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Assign customers as operators and manage their branches.
        </p>
      </div>

      {message && (
        <div className="rounded-lg border p-3 text-sm">
          {message}
        </div>
      )}

      {/* Assign Operator */}
      <section className="rounded-xl border bg-white p-5 space-y-4">
        <h2 className="text-xl font-semibold">
          Assign New Operator
        </h2>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Select Customer
          </label>

          <select
            value={selectedCustomer}
            onChange={(e) => setSelectedCustomer(e.target.value)}
            className="w-full rounded-lg border p-3"
          >
            <option value="">Choose a customer</option>

            {customers.map((customer) => (
              <option key={customer._id} value={customer._id}>
                {customer.name} — {customer.email}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Select Branch
          </label>

          <select
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            className="w-full rounded-lg border p-3"
          >
            <option value="">Choose a branch</option>

            {branches.map((branch) => (
              <option key={branch._id} value={branch._id}>
                {branch.name} — {branch.district}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={handleAssignOperator}
          disabled={saving || !selectedCustomer || !selectedBranch}
          className="rounded-lg bg-blue-600 px-5 py-3 font-medium text-white disabled:opacity-50"
        >
          {saving ? "Assigning..." : "Assign Operator"}
        </button>
      </section>

      {/* Operator List */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">
          All Operators ({operators.length})
        </h2>

        {operators.length === 0 ? (
          <p className="rounded-lg border p-5 text-slate-500">
            No operators found.
          </p>
        ) : (
          <div className="space-y-4">
            {operators.map((operator) => (
              <div
                key={operator._id}
                className="rounded-xl border bg-white p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">
                      {operator.name}
                    </h3>

                    <p className="text-sm text-slate-500">
                      {operator.email}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      operator.status === "active"
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {operator.status}
                  </span>
                </div>

                <p className="text-sm text-slate-600">
                  Branch: {getBranchName(operator.branchId)}
                </p>

                <div className="flex flex-wrap gap-2">
                  {operator.status === "active" ? (
                    <button
                      onClick={() =>
                        handleStatusChange(
                          operator._id,
                          "suspended"
                        )
                      }
                      className="rounded-lg bg-red-600 px-4 py-2 text-sm text-white"
                    >
                      Suspend
                    </button>
                  ) : operator.status === "suspended" ? (
                    <button
                      onClick={() =>
                        handleStatusChange(
                          operator._id,
                          "active"
                        )
                      }
                      className="rounded-lg bg-green-600 px-4 py-2 text-sm text-white"
                    >
                      Reactivate
                    </button>
                  ) : null}

                {operator.status === "active" && (
  <>
    <button
      onClick={() => {
        setSelectedOperator(operator);
        setSelectedTransferBranch("");
        setMessage("");
      }}
      className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white"
    >
      Transfer Branch
    </button>

    <button
      onClick={() => handleConvertToCustomer(operator._id)}
      className="rounded-lg border px-4 py-2 text-sm"
    >
      Convert to Customer
    </button>
  </>
)}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      {/* Transfer Branch Dialog */}
<Dialog
  open={!!selectedOperator}
  onOpenChange={(open) => {
    if (!open && !transferLoading) {
      setSelectedOperator(null);
      setSelectedTransferBranch("");
    }
  }}
>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Transfer Operator Branch</DialogTitle>

      <DialogDescription>
        Select a new branch for this operator.
      </DialogDescription>
    </DialogHeader>

    {selectedOperator && (
      <div className="space-y-4">

        {/* Operator Information */}
        <div>
          <p className="text-sm font-medium">
            Operator Name
          </p>

          <p className="text-sm text-slate-500">
            {selectedOperator.name}
          </p>
        </div>

        {/* Current Branch */}
        <div>
          <p className="text-sm font-medium">
            Current Branch
          </p>

          <p className="text-sm text-slate-500">
            {getBranchName(selectedOperator.branchId)}
          </p>
        </div>

        {/* New Branch */}
        <div>
          <label className="mb-2 block text-sm font-medium">
            Select New Branch
          </label>

          <select
            value={selectedTransferBranch}
            onChange={(e) =>
              setSelectedTransferBranch(e.target.value)
            }
            className="w-full rounded-lg border p-3"
          >
            <option value="">Choose a new branch</option>

            {branches
              .filter(
                (branch) =>
                  branch._id !== selectedOperator.branchId
              )
              .map((branch) => (
                <option key={branch._id} value={branch._id}>
                  {branch.name} — {branch.district}
                </option>
              ))}
          </select>

          {branches.filter(
            (branch) =>
              branch._id !== selectedOperator.branchId
          ).length === 0 && (
            <p className="mt-2 text-sm text-red-600">
              No other active branches available.
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2">

          <button
            type="button"
            disabled={transferLoading}
            onClick={() => {
              setSelectedOperator(null);
              setSelectedTransferBranch("");
            }}
            className="rounded-lg border px-4 py-2 text-sm"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={
              transferLoading ||
              !selectedTransferBranch
            }
            onClick={handleTransferBranch}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            {transferLoading
              ? "Transferring..."
              : "Confirm Transfer"}
          </button>

        </div>
      </div>
    )}
  </DialogContent>
</Dialog>
    </div>
  );
}
