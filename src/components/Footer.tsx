
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t bg-white">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 px-4 py-6 text-sm text-slate-500 sm:flex-row">
        <div>
          © 2026 ParcelPro. All rights reserved.
        </div>

        <div className="flex gap-4">
          <Link href="/track" className="hover:text-slate-900">
            Track
          </Link>

          <Link href="/fee-calculator" className="hover:text-slate-900">
            Fee
          </Link>

          <Link href="/branches" className="hover:text-slate-900">
            Branches
          </Link>
        </div>
      </div>
    </footer>
  );
}
