"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const tabs = [
  { href: "/admin", label: "Users & time allocation" },
  { href: "/admin/questions", label: "Question bank" },
  { href: "/admin/analytics", label: "Analytics" },
  { href: "/admin/rubric", label: "AI rubric tuner" },
  { href: "/admin/logs", label: "System logs" },
];

export function AdminTabs() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-wrap gap-2">
      {tabs.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "rounded-full border border-line/60 px-4 py-1.5 text-sm text-subtle transition hover:text-ink",
              active && "accent-surface border-transparent text-accent-ink",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
