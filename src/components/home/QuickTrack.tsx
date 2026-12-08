"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function QuickTrack() {
  const router = useRouter();
  const [id, setId] = useState("");

  function go(e: React.FormEvent) {
    e.preventDefault();
    const clean = id.trim().toUpperCase();
    if (!clean) return;
    router.push(`/track/${encodeURIComponent(clean)}`);
  }

  return (
    <form onSubmit={go} className="flex gap-2">
      <Input
        value={id}
        onChange={(e) => setId(e.target.value)}
        placeholder="Enter tracking ID, e.g. PP-20261207-8F3K2Q"
        className="bg-white"
      />
      <Button type="submit">Track</Button>
    </form>
  );
}