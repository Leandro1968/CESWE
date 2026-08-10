"use client";

import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

import type { AttemptReport } from "@/lib/scoring/types";

const styles = StyleSheet.create({
  page: { padding: 36, fontSize: 10, color: "#111827", fontFamily: "Helvetica" },
  title: { fontSize: 18, marginBottom: 4 },
  subtitle: { fontSize: 9, color: "#6b7280", marginBottom: 16 },
  section: { marginBottom: 14 },
  heading: { fontSize: 12, marginBottom: 6, borderBottom: "1 solid #d1d5db", paddingBottom: 3 },
  row: { flexDirection: "row", justifyContent: "space-between", marginBottom: 3 },
  label: { color: "#374151" },
  value: { color: "#111827" },
  badge: { fontSize: 14, marginBottom: 6 },
  bullet: { marginBottom: 4, paddingLeft: 8 },
  muted: { color: "#6b7280" },
});

export function ReportDocument({
  report,
  candidateName,
  submittedAt,
  mode,
}: {
  report: AttemptReport;
  candidateName: string;
  submittedAt: string | null;
  mode: string;
}) {
  return (
    <Document title={`CESWE Mastery report — ${candidateName}`}>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>CESWE Mastery — Performance Report</Text>
        <Text style={styles.subtitle}>
          {candidateName} · {mode} · generated {new Date(report.generatedAt).toLocaleString()}
          {submittedAt ? ` · submitted ${new Date(submittedAt).toLocaleString()}` : ""}
        </Text>

        <View style={styles.section}>
          <Text style={styles.heading}>Overall rating</Text>
          <Text style={styles.badge}>{report.passed ? "PASSED" : "FAILED"}</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Score</Text>
            <Text style={styles.value}>
              {report.scorePercentage}% ({report.correct}/{report.totalQuestions})
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Benchmark</Text>
            <Text style={styles.value}>{report.passingThreshold}%</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Items answered</Text>
            <Text style={styles.value}>
              {report.answered}/{report.totalQuestions}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Time used</Text>
            <Text style={styles.value}>
              {Math.round(report.timeUsedSeconds / 60)} of {Math.round(report.timeAllowedSeconds / 60)} minutes
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>Sub-domain breakdown</Text>
          {report.domains.map((domain) => (
            <View key={domain.domainId} style={styles.row}>
              <Text style={styles.label}>{domain.name}</Text>
              <Text style={styles.value}>
                {domain.percentage}% ({domain.correct}/{domain.total}) · {Math.round(domain.averageTimeMs / 1000)}s per item
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>Cognitive efficiency</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Pattern</Text>
            <Text style={styles.value}>{report.cognitiveEfficiency.pattern.replace(/-/g, " ")}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Speed-accuracy index</Text>
            <Text style={styles.value}>{report.cognitiveEfficiency.speedAccuracyIndex}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Average time per item</Text>
            <Text style={styles.value}>{Math.round(report.cognitiveEfficiency.averageTimeMs / 1000)}s</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>Decision-making profile</Text>
          {(
            [
              ["Risk tolerance", report.decisionProfile.riskTolerance],
              ["Ethical alignment", report.decisionProfile.ethicalAlignment],
              ["Strategic prioritisation", report.decisionProfile.strategicPrioritisation],
            ] as const
          ).map(([label, trait]) => (
            <View key={label} style={{ marginBottom: 5 }}>
              <View style={styles.row}>
                <Text style={styles.label}>{label}</Text>
                <Text style={styles.value}>
                  {trait.score === null ? "Insufficient data" : `${trait.score}`} (n={trait.sampleSize})
                </Text>
              </View>
              <Text style={[styles.muted, { fontSize: 8 }]}>{trait.basis}</Text>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>Targeted study plan</Text>
          {report.recommendations.length === 0 ? (
            <Text style={styles.muted}>
              No deficiencies detected against the current benchmark for this attempt.
            </Text>
          ) : (
            report.recommendations.map((recommendation, index) => (
              <Text key={`${recommendation.title}-${index}`} style={styles.bullet}>
                • [{recommendation.priority.toUpperCase()}] {recommendation.title}: {recommendation.detail}
              </Text>
            ))
          )}
        </View>

        <Text style={[styles.muted, { fontSize: 8, marginTop: 12 }]}>
          CESWE Mastery · Leandro C. Lucero, Developer-Curator
        </Text>
      </Page>
    </Document>
  );
}
