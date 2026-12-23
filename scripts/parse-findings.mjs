#!/usr/bin/env node
/**
 * Parse Nuclei JSONL output into a deduplicated Markdown report and
 * structured ticket payload JSON (no external API calls or dependencies).
 *
 * Usage:
 *   node scripts/parse-findings.mjs <results.jsonl> <report.md> <tickets.json> [--gate]
 */

import fs from "node:fs";
import path from "node:path";

const SEVERITY_ORDER = ["critical", "high", "medium", "low", "info"];
const SLA_MAP = {
  critical: "< 24 hours",
  high: "3 days",
  medium: "Next sprint",
  low: "Backlog triage",
  info: "Informational",
};
const PRIORITY_MAP = {
  critical: "Urgent (1)",
  high: "High (2)",
  medium: "Medium (3)",
  low: "Low (4)",
  info: "None",
};

const args = process.argv.slice(2);
const enableGate = args.includes("--gate");
const positional = args.filter((a) => !a.startsWith("--"));

const inputPath = positional[0] ?? "outputs/results.jsonl";
const reportPath = positional[1] ?? "outputs/report.md";
const ticketsPath = positional[2] ?? "outputs/tickets.json";

if (!fs.existsSync(inputPath)) {
  console.error(`Input file not found: ${inputPath}`);
  process.exit(1);
}

const rawLines = fs
  .readFileSync(inputPath, "utf8")
  .split(/\r?\n/)
  .filter((line) => line.trim().length > 0);

const parsed = rawLines.map((line, idx) => {
  try {
    return JSON.parse(line);
  } catch (err) {
    throw new Error(`Invalid JSON on line ${idx + 1}: ${err.message}`);
  }
});

// Deduplicate by template-id + host + matched-at
const seen = new Set();
const findings = [];
for (const item of parsed) {
  const templateId = item["template-id"] ?? "unknown";
  const host = item.host ?? "";
  const matchedAt = item["matched-at"] ?? host;
  const dedupKey = `${templateId}|${host}|${matchedAt}`;
  if (seen.has(dedupKey)) continue;
  seen.add(dedupKey);

  const info = item.info ?? {};
  const severity = String(info.severity ?? "info").toLowerCase();
  findings.push({
    templateId,
    name: info.name ?? templateId,
    severity: SEVERITY_ORDER.includes(severity) ? severity : "info",
    host,
    matchedAt,
    description: (info.description ?? "").trim().replace(/\s+/g, " "),
    remediation: (info.remediation ?? "").trim().replace(/\s+/g, " "),
    extracted: Array.isArray(item["extracted-results"])
      ? item["extracted-results"].join(", ")
      : "",
    timestamp: item.timestamp ?? "",
  });
}

findings.sort(
  (a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity)
);

const counts = Object.fromEntries(SEVERITY_ORDER.map((s) => [s, 0]));
for (const f of findings) {
  counts[f.severity] += 1;
}

const escapeCell = (val) => String(val ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
const runDate = new Date().toISOString().replace("T", " ").slice(0, 19) + " UTC";

const reportLines = [
  "# Nuclei Scan Report — OWASP Juice Shop Demo",
  "",
  `**Generated:** ${runDate}  `,
  `**Raw Matches:** ${parsed.length}  `,
  `**Unique Findings (after deduplication):** ${findings.length}`,
  "",
  "## Severity Summary",
  "",
  "| Severity | Count | Priority Mapping | Target SLA | CI/CD Gate |",
  "|---|---:|---|---|---|",
  `| Critical | ${counts.critical} | ${PRIORITY_MAP.critical} | ${SLA_MAP.critical} | Fail (exit 1) |`,
  `| High | ${counts.high} | ${PRIORITY_MAP.high} | ${SLA_MAP.high} | Fail (exit 1) |`,
  `| Medium | ${counts.medium} | ${PRIORITY_MAP.medium} | ${SLA_MAP.medium} | Warning (exit 0) |`,
  `| Low | ${counts.low} | ${PRIORITY_MAP.low} | ${SLA_MAP.low} | Pass (exit 0) |`,
  `| Info | ${counts.info} | ${PRIORITY_MAP.info} | ${SLA_MAP.info} | Pass (exit 0) |`,
  "",
  "## Deduplicated Findings",
  "",
];

if (findings.length === 0) {
  reportLines.push("No findings matched the active template set.");
} else {
  reportLines.push(
    "| Severity | Finding | Template ID | Matched Endpoint | Extracted Data |",
    "|---|---|---|---|---|"
  );
  for (const f of findings) {
    reportLines.push(
      `| **${f.severity.toUpperCase()}** | ${escapeCell(f.name)} | \`${escapeCell(f.templateId)}\` | \`${escapeCell(f.matchedAt)}\` | ${escapeCell(f.extracted || "—")} |`
    );
  }
  reportLines.push("", "## Remediation Notes", "");
  for (const f of findings.filter((item) => item.severity !== "info")) {
    reportLines.push(
      `### [${f.severity.toUpperCase()}] ${f.name}`,
      `- **Template:** \`${f.templateId}\``,
      `- **Target:** \`${f.matchedAt}\``,
      `- **Summary:** ${f.description || "N/A"}`,
      `- **Remediation:** ${f.remediation || "Review endpoint configuration."}`,
      ""
    );
  }
}

fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.writeFileSync(reportPath, reportLines.join("\n") + "\n", "utf8");

// Dry-run ticket payloads for actionable severities (critical/high/medium/low)
const tickets = findings
  .filter((f) => f.severity !== "info")
  .map((f) => ({
    title: `[Nuclei] ${f.name}`,
    priority: PRIORITY_MAP[f.severity],
    severity: f.severity.toUpperCase(),
    templateId: f.templateId,
    target: f.matchedAt,
    state: "Backlog",
    label: "nuclei-scan",
    sla: SLA_MAP[f.severity],
  }));

fs.mkdirSync(path.dirname(ticketsPath), { recursive: true });
fs.writeFileSync(ticketsPath, JSON.stringify({ generated: runDate, tickets }, null, 2) + "\n", "utf8");

console.log(
  `Parsed ${parsed.length} raw match(es) -> ${findings.length} unique finding(s), ${tickets.length} ticket payload(s).`
);
console.log(`Report written to ${reportPath}`);
console.log(`Ticket payloads written to ${ticketsPath}`);

if (enableGate && (counts.critical > 0 || counts.high > 0)) {
  console.error(
    `Build gate failed: ${counts.critical} critical, ${counts.high} high finding(s).`
  );
  process.exit(1);
}
