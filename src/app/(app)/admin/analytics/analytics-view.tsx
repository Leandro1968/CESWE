"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateTime } from "@/lib/utils";
import { MasteryChart } from "@/components/charts/mastery-chart";

export interface DomainFailure {
  domainName: string;
  accuracy: number;
  items: number;
}

export interface CandidateRecord {
  attemptId: string;
  candidate: string;
  email: string;
  mode: string;
  score: number | null;
  threshold: number;
  passed: boolean | null;
  submittedAt: string | null;
}

export function AnalyticsView({
  domainFailures,
  records,
}: {
  domainFailures: DomainFailure[];
  records: CandidateRecord[];
}) {
  function exportCsv() {
    const header = ["candidate", "email", "mode", "score", "threshold", "result", "submitted_at"];
    const lines = records.map((record) =>
      [
        record.candidate,
        record.email,
        record.mode,
        record.score === null ? "" : String(record.score),
        String(record.threshold),
        record.passed === null ? "" : record.passed ? "PASSED" : "FAILED",
        record.submittedAt ?? "",
      ]
        .map((cell) => `"${cell.replace(/"/g, '""')}"`)
        .join(","),
    );
    const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "ceswe-performance-records.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Common failure domains</CardTitle>
          <CardDescription>
            Aggregate accuracy across every submitted attempt, lowest first.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {domainFailures.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line/60 p-6 text-center text-sm text-subtle">
              No submitted attempts yet, so there is no domain data to aggregate.
            </p>
          ) : (
            <MasteryChart
              data={domainFailures.map((entry) => ({ name: entry.domainName, value: entry.accuracy }))}
            />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-start justify-between gap-4">
          <div>
            <CardTitle>Candidate performance records</CardTitle>
            <CardDescription>
              Most recent {records.length} submitted attempts. Individual printable PDF reports are available
              from each attempt&apos;s report page.
            </CardDescription>
          </div>
          <button
            type="button"
            onClick={exportCsv}
            disabled={records.length === 0}
            className="rounded-xl border border-line/70 px-3 py-1.5 text-sm text-ink transition hover:bg-elevated/60 disabled:opacity-50"
          >
            Export CSV
          </button>
        </CardHeader>
        <CardContent>
          {records.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line/60 p-6 text-center text-sm text-subtle">
              No attempts have been submitted yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="border-b border-line/60 text-left text-xs uppercase tracking-wide text-subtle">
                    <th className="py-2 pr-4">Candidate</th>
                    <th className="py-2 pr-4">Mode</th>
                    <th className="py-2 pr-4">Score</th>
                    <th className="py-2 pr-4">Benchmark</th>
                    <th className="py-2 pr-4">Result</th>
                    <th className="py-2 pr-4">Submitted</th>
                    <th className="py-2">Report</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((record) => (
                    <tr key={record.attemptId} className="border-b border-line/40">
                      <td className="py-2 pr-4">
                        <p className="text-ink">{record.candidate}</p>
                        <p className="text-xs text-subtle">{record.email}</p>
                      </td>
                      <td className="py-2 pr-4 text-subtle">{record.mode}</td>
                      <td className="py-2 pr-4 text-ink">
                        {record.score === null ? "—" : `${record.score}%`}
                      </td>
                      <td className="py-2 pr-4 text-subtle">{record.threshold}%</td>
                      <td className="py-2 pr-4">
                        {record.passed === null ? (
                          "—"
                        ) : (
                          <Badge tone={record.passed ? "success" : "danger"}>
                            {record.passed ? "PASSED" : "FAILED"}
                          </Badge>
                        )}
                      </td>
                      <td className="py-2 pr-4 text-subtle">{formatDateTime(record.submittedAt)}</td>
                      <td className="py-2">
                        <a
                          className="text-accent underline-offset-2 hover:underline"
                          href={`/report/${record.attemptId}`}
                        >
                          Open
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
