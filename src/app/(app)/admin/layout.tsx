import type { ReactNode } from "react";

import { requireAdmin } from "@/lib/auth";
import { AdminTabs } from "./admin-tabs";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();

  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-ink">Administration</h1>
          <p className="text-sm text-subtle">
            Question bank, examinee time allocation, analytics, AI rubric and system logs.
          </p>
        </div>
        <AdminTabs />
      </header>
      {children}
    </div>
  );
}
