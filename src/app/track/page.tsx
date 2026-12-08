"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function TrackSearchPage() {
  const router = useRouter();
  const [id, setId] = useState("");

  function go(e: React.FormEvent) {
    e.preventDefault();
    const clean = id.trim().toUpperCase();
    if (!clean) return; // empty box: do nothing
    router.push(`/track/${encodeURIComponent(clean)}`);
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="max-w-md mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>Track your parcel</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={go} className="space-y-3">
              <Input
                value={id}
                onChange={(e) => setId(e.target.value)}
                placeholder="PP-20261207-8F3K2Q"
              />
              <Button type="submit" className="w-full">Track</Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}