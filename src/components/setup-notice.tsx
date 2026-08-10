import { AlertTriangle } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function SetupNotice({ missing }: { missing: string[] }) {
  return (
    <Card className="mx-auto my-16 max-w-2xl border-amber-400/40">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-amber-300">
          <AlertTriangle className="h-5 w-5" /> Configuration required
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm text-subtle">
        <p>
          CESWE Mastery connects to a live Supabase project. The following environment variables are not
          set on this deployment:
        </p>
        <ul className="list-disc space-y-1 pl-6 font-mono text-xs text-ink">
          {missing.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
        <p>
          Add them to <span className="font-mono text-ink">.env.local</span> (see{" "}
          <span className="font-mono text-ink">.env.example</span>) and restart the server. Database
          migrations live in <span className="font-mono text-ink">supabase/migrations</span>.
        </p>
      </CardContent>
    </Card>
  );
}
