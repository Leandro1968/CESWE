"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { GraduationCap, LayoutDashboard, LogOut, PenLine, Shield, Target } from "lucide-react";

import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { Button } from "@/components/ui/button";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { ProfileRow } from "@/lib/database.types";

const LINKS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/practice", label: "Practice", icon: Target },
  { href: "/essay", label: "Essay Studio", icon: PenLine },
];

export function SiteNav({ profile }: { profile: ProfileRow | null }) {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    await getSupabaseBrowserClient().auth.signOut();
    router.replace("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line/50 bg-surface/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link href={profile ? "/dashboard" : "/"} className="flex items-center gap-2">
          <span className="accent-surface flex h-9 w-9 items-center justify-center rounded-xl">
            <GraduationCap className="h-5 w-5" />
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-semibold tracking-tight text-ink">CESWE Mastery</span>
            <span className="block text-[10px] uppercase tracking-[0.18em] text-subtle">
              AI Reviewer &amp; Diagnostics
            </span>
          </span>
        </Link>

        {profile ? (
          <nav className="ml-4 hidden items-center gap-1 md:flex">
            {LINKS.map((link) => {
              const Icon = link.icon;
              const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-subtle transition hover:bg-elevated/70 hover:text-ink",
                    active && "bg-elevated text-ink",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {link.label}
                </Link>
              );
            })}
            {profile.role === "admin" ? (
              <Link
                href="/admin"
                className={cn(
                  "inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-subtle transition hover:bg-elevated/70 hover:text-ink",
                  pathname.startsWith("/admin") && "bg-elevated text-ink",
                )}
              >
                <Shield className="h-4 w-4" />
                Admin
              </Link>
            ) : null}
          </nav>
        ) : null}

        <div className="ml-auto flex items-center gap-2">
          <ThemeSwitcher />
          {profile ? (
            <>
              <span className="hidden text-right text-xs leading-tight sm:block">
                <span className="block text-ink">{profile.full_name ?? profile.email}</span>
                <span className="block uppercase tracking-wide text-subtle">{profile.role}</span>
              </span>
              <Button variant="outline" size="icon" onClick={signOut} aria-label="Sign out">
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <Button asChild size="sm">
              <Link href="/login">Sign in</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
