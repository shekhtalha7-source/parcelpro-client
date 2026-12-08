import { Badge } from "@/components/ui/badge";

// each status gets its own color, so users understand at a glance
const COLORS: Record<string, string> = {
  BOOKED: "bg-blue-600",
  RECEIVED_AT_ORIGIN: "bg-indigo-600",
  IN_TRANSIT: "bg-amber-600",
  RECEIVED_AT_DESTINATION: "bg-purple-600",
  OUT_FOR_DELIVERY: "bg-orange-600",
  DELIVERED: "bg-emerald-600",
  FAILED: "bg-red-600",
  CANCELLED: "bg-slate-500",
};

export default function StatusBadge({ status }: { status: string }) {
  return <Badge className={COLORS[status] ?? "bg-slate-500"}>{status.replaceAll("_", " ")}</Badge>;
}