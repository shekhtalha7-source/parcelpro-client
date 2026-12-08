"use client"; // runs in the browser (we use state and effects)

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import axios from "axios";


type Branch = { _id: string; code: string; name: string; division: string; district: string; isActive: boolean };

export default function AdminBranchesPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession(); // who is logged in?
  const [branches, setBranches] = useState<Branch[]>([]); // the list we show
  const [form, setForm] = useState({ code: "", name: "", division: "Dhaka", district: "Dhaka" }); // the add form

  // load all branches from Express (api.ts adds the JWT token automatically)
  const load = useCallback(async () => {
    try {
      const res = await api.get("/api/admin/branches");
      setBranches(res.data.branches);
    } catch {
      toast.error("Could not load branches");
    }
  }, []);

  // not logged in -> /login. logged in but not admin -> /dashboard. admin -> load data.
  useEffect(() => {
  if (isPending) return;

  if (!session) {
    router.push("/login");
  } else if (session.user.role !== "admin") {
    router.push("/dashboard");
  } else {
    Promise.resolve().then(load);
  }
}, [isPending, session, router, load]);

  async function addBranch(e: React.FormEvent) {
    e.preventDefault(); // stop page reload
    try {
      await api.post("/api/admin/branches", form);
      toast.success("Branch added");
      setForm({ ...form, code: "", name: "" }); // clear the typed text
      load(); // refresh the list
      
    }  catch {
  toast.error("Failed"); // show the server's message
    }
  }

  async function toggle(b: Branch) {
    try {
      await api.patch(`/api/admin/branches/${b._id}`, { isActive: !b.isActive }); // flip active/inactive
      load();
    } catch {
  toast.error("Failed");
    }
  }

  if (isPending || !session) return <div className="p-10 text-center">Loading...</div>;

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="max-w-3xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold">Branches</h1>

        <Card>
          <CardHeader><CardTitle>Add branch</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={addBranch} className="grid gap-3 sm:grid-cols-2">
              <div><Label>Code (unique)</Label><Input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="DHK-03" /></div>
              <div><Label>Name</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div><Label>Division</Label><Input required value={form.division} onChange={(e) => setForm({ ...form, division: e.target.value })} /></div>
              <div><Label>District</Label><Input required value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} /></div>
              <Button type="submit" className="sm:col-span-2">Add branch</Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-2">
          {branches.map((b) => (
            <Card key={b._id}>
              <CardContent className="flex items-center justify-between gap-3 py-3">
                <div>
                  <div className="font-semibold">{b.name} <span className="text-slate-400">({b.code})</span></div>
                  <div className="text-sm text-slate-500">{b.district}, {b.division}</div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className={b.isActive ? "bg-emerald-600" : "bg-slate-400"}>{b.isActive ? "Active" : "Inactive"}</Badge>
                  <Button size="sm" variant="outline" onClick={() => toggle(b)}>{b.isActive ? "Deactivate" : "Activate"}</Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}