import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import QuickTrack from "@/components/home/QuickTrack";

const FEATURES = [
  {
    icon: "📦",
    title: "Book online",
    text: "Fill one simple form, choose your branches, and get a tracking ID in seconds.",
  },
  {
    icon: "🔎",
    title: "Track every step",
    text: "Anyone can follow a parcel with its tracking ID. No login needed.",
  },
  {
    icon: "💳",
    title: "Pay your way",
    text: "Pay online in advance, or let the receiver pay cash on delivery.",
  },
];

export default function HomePage() {
  return (
    <div>
      <section className="bg-emerald-50 px-6 py-14 md:py-20">
        <div className="mx-auto max-w-3xl space-y-6 text-center">
          <h1 className="text-3xl font-bold md:text-5xl">
            Send parcels across Bangladesh
          </h1>
          <p className="text-slate-600 md:text-lg">
            Simple booking, clear delivery fee, and tracking you can trust.
          </p>

          <div className="flex flex-wrap justify-center gap-3">
            <Button  size="lg">
              <Link href="/dashboard/customer/book">Book a parcel</Link>
            </Button>
            <Button  size="lg" variant="outline">
              <Link href="/fee-calculator">Check delivery fee</Link>
            </Button>
          </div>

          <div className="mx-auto max-w-md pt-4">
            <QuickTrack />
          </div>
        </div>
      </section>

      <section className="px-6 py-12">
        <div className="mx-auto grid max-w-4xl gap-4 sm:grid-cols-3">
          {FEATURES.map((f) => (
            <Card key={f.title}>
              <CardContent className="space-y-2 py-6 text-center">
                <div className="text-3xl">{f.icon}</div>
                <div className="font-semibold">{f.title}</div>
                <p className="text-sm text-slate-600">{f.text}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="px-6 pb-16">
        <div className="mx-auto max-w-xl space-y-3 text-center">
          <h2 className="text-xl font-semibold">Find a branch near you</h2>
          <p className="text-sm text-slate-600">
            We have branches in every division. See the list and search by name or district.
          </p>
          <Button  variant="outline">
            <Link href="/branches">View branches</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}