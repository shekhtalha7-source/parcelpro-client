"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import axios from "axios";

import { authClient } from "@/lib/auth-client";
import api from "@/lib/api";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type Branch = {
  _id: string;
  code: string;
  name: string;
  division: string;
  district: string;
  isActive: boolean;
};

const initialForm = {
  code: "",
  name: "",
  division: "Dhaka",
  district: "Dhaka",
};

export default function AdminBranchesPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const [branches, setBranches] = useState<Branch[]>([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reload, setReload] = useState(0);

  // Check login, admin role, and load branches
  useEffect(() => {
    if (isPending) return;

    if (!session) {
      router.replace("/login");
      return;
    }

    if (session.user.role !== "admin") {
      router.replace("/dashboard");
      return;
    }

    async function loadBranches() {
      try {
        const res = await api.get("/api/admin/branches");
        setBranches(res.data.branches ?? []);
      } catch (error) {
        if (axios.isAxiosError(error)) {
          toast.error(
            error.response?.data?.message || "Could not load branches"
          );
        } else {
          toast.error("Something went wrong");
        }
      } finally {
        setLoading(false);
      }
    }

    void loadBranches();
  }, [isPending, session, router, reload]);

  // Create or update branch
  async function saveBranch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setSaving(true);

    try {
      if (editingId) {
        await api.patch(`/api/admin/branches/${editingId}`, form);
        toast.success("Branch updated successfully");
      } else {
        await api.post("/api/admin/branches", form);
        toast.success("Branch created successfully");
      }

      setForm(initialForm);
      setEditingId(null);
      setReload((n) => n + 1); // Refresh list
    } catch (error) {
      if (axios.isAxiosError(error)) {
        toast.error(
          error.response?.data?.message || "Failed to save branch"
        );
      } else {
        toast.error("Something went wrong");
      }
    } finally {
      setSaving(false);
    }
  }

  // Select branch for editing
  function editBranch(branch: Branch) {
    setEditingId(branch._id);

    setForm({
      code: branch.code,
      name: branch.name,
      division: branch.division,
      district: branch.district,
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Cancel editing
  function cancelEdit() {
    setEditingId(null);
    setForm(initialForm);
  }

  // Activate or deactivate branch
  async function toggleBranch(branch: Branch) {
    try {
      await api.patch(`/api/admin/branches/${branch._id}`, {
        isActive: !branch.isActive,
      });

      toast.success(
        branch.isActive ? "Branch deactivated" : "Branch activated"
      );

      setReload((n) => n + 1); // Refresh list
    } catch (error) {
      if (axios.isAxiosError(error)) {
        toast.error(
          error.response?.data?.message || "Failed to update branch"
        );
      } else {
        toast.error("Something went wrong");
      }
    }
  }

  if (isPending || !session) {
    return <div className="p-10 text-center">Loading...</div>;
  }

  if (session.user.role !== "admin") {
    return <div className="p-10 text-center">Checking permission...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-3xl space-y-6">

        <h1 className="text-2xl font-bold">Branch Management</h1>

        {/* Create / Edit Form */}
        <Card>
          <CardHeader>
            <CardTitle>
              {editingId ? "Edit Branch" : "Add New Branch"}
            </CardTitle>
          </CardHeader>

          <CardContent>
            <form onSubmit={saveBranch} className="grid gap-3 sm:grid-cols-2">

              <div>
                <Label>Branch Code</Label>
                <Input
                  required
                  value={form.code}
                  onChange={(e) =>
                    setForm({ ...form, code: e.target.value.toUpperCase() })
                  }
                  placeholder="DHK-03"
                />
              </div>

              <div>
                <Label>Branch Name</Label>
                <Input
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="Dhaka New Branch"
                />
              </div>

              <div>
                <Label>Division</Label>
                <Input
                  required
                  value={form.division}
                  onChange={(e) =>
                    setForm({ ...form, division: e.target.value })
                  }
                />
              </div>

              <div>
                <Label>District</Label>
                <Input
                  required
                  value={form.district}
                  onChange={(e) =>
                    setForm({ ...form, district: e.target.value })
                  }
                />
              </div>

              <Button type="submit" disabled={saving}>
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Branch"
                    : "Add Branch"}
              </Button>

              {editingId && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={cancelEdit}
                >
                  Cancel Edit
                </Button>
              )}
            </form>
          </CardContent>
        </Card>

        {/* Branch List */}
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">All Branches</h2>

          {loading && <p>Loading branches...</p>}

          {!loading && branches.length === 0 && (
            <p className="text-sm text-slate-500">
              No branches found.
            </p>
          )}

          {branches.map((branch) => (
            <Card key={branch._id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">

                <div>
                  <div className="font-semibold">
                    {branch.name} ({branch.code})
                  </div>

                  <div className="text-sm text-slate-500">
                    {branch.district}, {branch.division}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">

                  <Badge
                    className={
                      branch.isActive
                        ? "bg-emerald-600"
                        : "bg-slate-400"
                    }
                  >
                    {branch.isActive ? "Active" : "Inactive"}
                  </Badge>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => editBranch(branch)}
                  >
                    Edit
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => toggleBranch(branch)}
                  >
                    {branch.isActive ? "Deactivate" : "Activate"}
                  </Button>

                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}