"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";

type Person = { _id: string; name: string; email: string; isOwner?: boolean };

export default function AdminsPage() {
  const [admins, setAdmins] = useState<Person[]>([]);
  const [customers, setCustomers] = useState<Person[]>([]);
  const [message, setMessage] = useState("");
  const [reload, setReload] = useState(0);

  // Load admins and customers
  useEffect(() => {
    Promise.all([
      api.get("/api/owner/admins"),
      api.get("/api/admin/customers"),
    ])
      .then(([a, c]) => {
        setAdmins(a.data.admins || []);
        setCustomers(c.data.customers || []);
      })
      .catch(() => {
        setMessage("Could not load. Are you logged in as the owner?");
      });
  }, [reload]);

  // Confirm, run the action, then reload the lists
  const run = async (question: string, action: () => Promise<unknown>) => {
    if (!window.confirm(question)) return;

    try {
      await action();
      setMessage("Done!");
      setReload((n) => n + 1);
    } catch {
      setMessage("Action failed.");
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Admin Management</h1>

      {message && <p className="rounded-lg border p-3">{message}</p>}

      <h2 className="text-xl font-semibold">Admins</h2>

      {admins.map((u) => (
        <div
          key={u._id}
          className="flex flex-wrap items-center gap-2 rounded-lg border p-3"
        >
          <span className="flex-1">
            {u.name} ({u.email}) {u.isOwner && "👑 Owner"}
          </span>

          {!u.isOwner && (
            <>
              <button
                className="rounded border px-3 py-1"
                onClick={() =>
                  run("Remove this admin?", () =>
                    api.patch(`/api/owner/users/${u._id}/remove-admin`)
                  )
                }
              >
                Remove
              </button>

              <button
                className="rounded border px-3 py-1"
                onClick={() =>
                  run("Transfer ownership? You will lose owner access.", () =>
                    api.post("/api/owner/transfer", { newOwnerId: u._id })
                  )
                }
              >
                Make Owner
              </button>
            </>
          )}
        </div>
      ))}

      <h2 className="text-xl font-semibold">Customers</h2>

      {customers.map((u) => (
        <div
          key={u._id}
          className="flex flex-wrap items-center gap-2 rounded-lg border p-3"
        >
          <span className="flex-1">
            {u.name} ({u.email})
          </span>

          <button
            className="rounded border px-3 py-1"
            onClick={() =>
              run("Make this user an admin?", () =>
                api.patch(`/api/owner/users/${u._id}/make-admin`)
              )
            }
          >
            Make Admin
          </button>
        </div>
      ))}
    </div>
  );
}