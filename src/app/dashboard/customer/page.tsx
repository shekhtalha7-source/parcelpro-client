

"use client";

import Link from "next/link";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";

const customerActions = [
  {
    title: "Book New Parcel",
    description: "Send a parcel to another location.",
    href: "/dashboard/customer/book",
    button: "Book Parcel",
  },
  {
    title: "My Parcels",
    description: "View your booked parcels and their details.",
    href: "/dashboard/customer/parcels",
    button: "View Parcels",
  },
  {
    title: "Track Parcel",
    description: "Check the current delivery status of your parcel.",
    href: "/track",
    button: "Track Now",
  },
];

export default function CustomerPage() {
  return (
    <div className="space-y-6 p-4 md:p-6">

      {/* Dashboard heading */}
      <div>
        <h1 className="text-2xl font-bold">
          Customer Dashboard
        </h1>

        <p className="text-muted-foreground mt-2">
          Welcome to ParcelPro. Manage your parcels from here.
        </p>
      </div>

      {/* Customer action cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">

        {customerActions.map((action) => (
          <Card key={action.title}>
            <CardHeader>
              <CardTitle>{action.title}</CardTitle>

              <CardDescription>
                {action.description}
              </CardDescription>
            </CardHeader>

            <CardContent>
              <Button  className="w-full">
                <Link href={action.href}>
                  {action.button}
                </Link>
              </Button>
            </CardContent>
          </Card>
        ))}

      </div>
    </div>
  );
}
