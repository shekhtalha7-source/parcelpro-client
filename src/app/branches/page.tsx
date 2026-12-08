"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";

type Branch = {
  _id: string;
  code: string;
  name: string;
  division: string;
  district: string;
  area?: string;
  address?: string;
};

export default function BranchesPage() {
  const [input, setInput] = useState(""); // what the user is typing
  const [q, setQ] = useState(""); // the search that was submitted
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loadedQ, setLoadedQ] = useState<string | null>(null); // which search has finished loading
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false; // becomes true if this effect is replaced by a newer one

    api
      .get("/api/branches", { params: { q: q || undefined } })
      .then((res) => {
        if (ignore) return;
        setBranches(res.data.branches);
        setError("");
      })
      .catch(() => {
        if (ignore) return;
        setError("Could not load branches");
      })
      .finally(() => {
        if (ignore) return;
        setLoadedQ(q);
      });

    return () => {
      ignore = true;
    };
  }, [q]);

  const loading = loadedQ !== q; // calculated, not stored

  function search(e: React.FormEvent) {
    e.preventDefault();
    setQ(input.trim());
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="max-w-3xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold">Our branches</h1>

        <form onSubmit={search} className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Search by name, code, area or district"
          />
          <Button type="submit">Search</Button>
        </form>

        {error && <div className="text-sm text-red-600">{error}</div>}

        {loading ? (
          <div className="text-center text-slate-500">Loading...</div>
        ) : branches.length === 0 ? (
          <div className="text-center text-slate-500">No branch found.</div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {branches.map((b) => (
              <Card key={b._id}>
                <CardContent className="space-y-1 py-4 text-sm">
                  <div className="font-semibold">
                    {b.name} <span className="text-slate-400">({b.code})</span>
                  </div>
                  <div className="text-slate-600">
                    {b.district}, {b.division}
                  </div>
                  {b.address && <div className="text-slate-500">{b.address}</div>}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}