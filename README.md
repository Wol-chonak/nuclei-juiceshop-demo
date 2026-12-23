# Nuclei × OWASP Juice Shop — Automated Security Scan Demo

A reproducible, self-contained demo pipeline running **custom Nuclei YAML templates** against an isolated **OWASP Juice Shop** container in **GitHub Actions**, parsing JSONL results into a deduplicated Markdown report and structured issue-tracker payloads (dry-run).

> **Authorized Lab Only:** This repository scans only a local, intentionally vulnerable [OWASP Juice Shop](https://owasp.org/www-project-juice-shop/) container. Never run active scans against systems without explicit authorization.

---

## Why This Demo Exists

This public demo mirrors the architecture of an automated staging vulnerability workflow — **without** any proprietary code, client data, or external issue-tracker credentials:

```
GitHub Actions (or local Docker)
        │
        ▼
bkimminich/juice-shop (isolated container on 127.0.0.1:3000)
        │
        ▼
Nuclei CLI ──► 6 custom YAML templates (validated in CI)
        │
        ▼
outputs/results.jsonl
        │
        ▼
scripts/parse-findings.mjs (zero external dependencies)
        ├── Deduplicates by (template-id, host, matched-at)
        ├── Generates outputs/report.md (summary + remediation notes)
        ├── Generates outputs/tickets.json (dry-run ticket payloads)
        └── Applies --gate (exit 1 on Critical/High findings)
```

---

## Custom Templates (`templates/`)

| Template | Severity | Check |
|---|---|---|
| `js-missing-csp.yaml` | Low | Detects missing `Content-Security-Policy` header on `/` |
| `js-permissive-cors.yaml` | Medium | Detects wildcard or reflected `Access-Control-Allow-Origin` header |
| `js-ftp-directory-listing.yaml` | Medium | Detects exposed `/ftp` directory index |
| `js-exposed-metrics.yaml` | Medium | Detects publicly reachable Prometheus `/metrics` endpoint |
| `js-exposed-swagger.yaml` | Low | Detects exposed Swagger/OpenAPI UI at `/api-docs/` |
| `js-robots-disallow.yaml` | Info | Extracts `Disallow:` paths from `/robots.txt` for recon |

---

## Run Locally

### 1. Start OWASP Juice Shop
```bash
docker compose up -d
```

### 2. Validate & Run Nuclei
```bash
nuclei -validate -t templates/ -duc
mkdir -p outputs
nuclei -t templates/ -u http://127.0.0.1:3000 -jsonl -o outputs/results.jsonl -duc
```

### 3. Parse Findings & Generate Report
```bash
node scripts/parse-findings.mjs outputs/results.jsonl outputs/report.md outputs/tickets.json --gate
```

### 4. Clean Up
```bash
docker compose down
```

---

## Latest Verified CI Scan Results

*Results from the GitHub Actions workflow run will be recorded here once the first CI execution completes.*

---

## Portfolio

Back to portfolio: [wol-chonak.github.io](https://wol-chonak.github.io/)
