import Link from "next/link";

import { AuthPanel } from "@/app/login/auth-panel";
import { SetupNotice } from "@/components/setup-notice";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata = {
  title: "Sign in — CESWE Mastery",
};

export default function LoginPage({
  searchParams,
}: {
  searchParams: { next?: string; error?: string };
}) {
  if (!isSupabaseConfigured) {
    return (
      <SetupNotice missing={["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"]} />
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-6 sm:px-6">
        <Link href="/" className="text-sm font-semibold tracking-tight text-ink">
          CESWE Mastery
        </Link>
        <ThemeSwitcher />
      </div>
      <div className="flex flex-1 items-center justify-center px-4 pb-16">
        <AuthPanel nextPath={searchParams.next ?? "/dashboard"} initialError={searchParams.error} />
      </div>
    </div>
  );
}
