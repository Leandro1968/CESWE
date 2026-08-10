import Link from "next/link";
import {
  BarChart3,
  BrainCircuit,
  ClipboardCheck,
  FileText,
  Gauge,
  ShieldCheck,
  Timer,
} from "lucide-react";

import { SiteNav } from "@/components/site-nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getOptionalProfile } from "@/lib/auth";

const FEATURES = [
  {
    icon: ClipboardCheck,
    title: "Mock Exams",
    description:
      "Timed, full-length simulations across every CESWE sub-domain, driven by a background web-worker clock that keeps counting accurately even when the tab is throttled.",
  },
  {
    icon: BrainCircuit,
    title: "AI Essay Scoring",
    description:
      "Case analyses are rated against a 5-point executive rubric — Problem Analysis, Strategic Options, Recommendation, Ethics and Implementation — with per-criterion evidence.",
  },
  {
    icon: BarChart3,
    title: "Psychometric Weak-spot Analytics",
    description:
      "Cognitive efficiency, decision-making profile and per-domain mastery are computed from your own answer telemetry — speed, accuracy and revision behaviour.",
  },
];

const CAPABILITIES = [
  { icon: Timer, label: "Web-worker exam timer with auto-submit on expiry" },
  { icon: FileText, label: "Per-option rationales: why the key is correct and every distractor is not" },
  { icon: Gauge, label: "Customisable pass benchmark, defaulted to 80%" },
  { icon: ShieldCheck, label: "Role-based access with a dedicated administrator console" },
];

export default async function LandingPage() {
  const profile = await getOptionalProfile();

  return (
    <div className="min-h-screen">
      <SiteNav profile={profile} />

      <main className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
        <section className="grid items-center gap-10 py-16 lg:grid-cols-[1.15fr_0.85fr] lg:py-24">
          <div className="animate-fade-in space-y-6">
            <Badge tone="accent">Career Executive Service Written Examination</Badge>
            <h1 className="text-4xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl lg:text-6xl">
              Prepare for the CESWE with diagnostics, not guesswork.
            </h1>
            <p className="max-w-2xl text-lg text-subtle">
              CESWE Mastery is an AI reviewer built for civil service executives. Sit timed subtests,
              read the full legal and theoretical justification behind every option, submit case
              analyses for rubric-based AI evaluation, and receive a psychometric readiness report that
              names the exact modules to revise.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Button asChild size="lg">
                <Link href={profile ? "/dashboard" : "/login"}>
                  {profile ? "Go to dashboard" : "Create your account"}
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="#capabilities">See how it works</Link>
              </Button>
            </div>
            <p className="text-xs uppercase tracking-[0.2em] text-subtle">
              Leandro C. Lucero — Developer-Curator
            </p>
          </div>

          <Card className="animate-fade-in">
            <CardHeader>
              <CardTitle>What the diagnostic engine measures</CardTitle>
              <CardDescription>
                Every metric below is derived from your own attempt data. Nothing is pre-filled.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              {[
                ["Overall rating", "PASSED / FAILED against your benchmark percentage"],
                ["Sub-domain breakdown", "Percentage mastery per CESWE sub-domain"],
                ["Cognitive efficiency", "Speed-versus-accuracy index for each section"],
                ["Decision-making profile", "Risk tolerance, ethical alignment, strategic prioritisation"],
                ["Study plan", "Targeted, citation-level revision instructions"],
              ].map(([label, value]) => (
                <div key={label} className="flex items-start justify-between gap-4 border-b border-line/40 pb-3 last:border-0 last:pb-0">
                  <span className="font-medium text-ink">{label}</span>
                  <span className="max-w-[60%] text-right text-subtle">{value}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-6 md:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <Card key={feature.title}>
                <CardHeader>
                  <span className="accent-surface mb-2 flex h-10 w-10 items-center justify-center rounded-xl">
                    <Icon className="h-5 w-5" />
                  </span>
                  <CardTitle>{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-subtle">{feature.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </section>

        <section id="capabilities" className="mt-16">
          <Card>
            <CardHeader>
              <CardTitle>Examination mechanics</CardTitle>
              <CardDescription>
                The engine enforces the same response constraints across every test module:
                Management Concepts, General Awareness, Data Interpretation, Error Recognition and
                Logical Reasoning.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              {CAPABILITIES.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="flex items-start gap-3 rounded-xl border border-line/50 bg-surface/40 p-4">
                    <Icon className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
                    <span className="text-sm text-subtle">{item.label}</span>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </section>
      </main>

      <footer className="border-t border-line/50 py-8 text-center text-xs text-subtle">
        CESWE Mastery · Leandro C. Lucero, Developer-Curator
      </footer>
    </div>
  );
}
