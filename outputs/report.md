# Nuclei Scan Report — OWASP Juice Shop Demo

**Generated:** 2026-12-23 11:34:02 UTC  
**Raw Matches:** 6  
**Unique Findings (after deduplication):** 6

## Severity Summary

| Severity | Count | Priority Mapping | Target SLA | CI/CD Gate |
|---|---:|---|---|---|
| Critical | 0 | Urgent (1) | < 24 hours | Fail (exit 1) |
| High | 0 | High (2) | 3 days | Fail (exit 1) |
| Medium | 3 | Medium (3) | Next sprint | Warning (exit 0) |
| Low | 2 | Low (4) | Backlog triage | Pass (exit 0) |
| Info | 1 | None | Informational | Pass (exit 0) |

## Deduplicated Findings

| Severity | Finding | Template ID | Matched Endpoint | Extracted Data |
|---|---|---|---|---|
| **MEDIUM** | Exposed Prometheus Metrics Endpoint | `juiceshop-exposed-metrics` | `http://127.0.0.1:3000/metrics` | — |
| **MEDIUM** | Permissive CORS Configuration (Wildcard Origin) | `juiceshop-permissive-cors` | `http://127.0.0.1:3000/rest/products/search?q=apple` | Access-Control-Allow-Origin: * |
| **MEDIUM** | Exposed /ftp Directory Listing | `juiceshop-ftp-directory-listing` | `http://127.0.0.1:3000/ftp` | — |
| **LOW** | Exposed Swagger / OpenAPI Documentation | `juiceshop-exposed-swagger` | `http://127.0.0.1:3000/api-docs/` | — |
| **LOW** | Missing Content-Security-Policy Header | `juiceshop-missing-csp` | `http://127.0.0.1:3000/` | — |
| **INFO** | Sensitive Paths Listed in robots.txt | `juiceshop-robots-disallow` | `http://127.0.0.1:3000/robots.txt` | Disallow: /ftp |

## Remediation Notes

### [MEDIUM] Exposed Prometheus Metrics Endpoint
- **Template:** `juiceshop-exposed-metrics`
- **Target:** `http://127.0.0.1:3000/metrics`
- **Summary:** The /metrics endpoint is publicly accessible without authentication and exposes internal runtime and application metrics in Prometheus format.
- **Remediation:** Restrict /metrics to internal monitoring networks or require authentication at the reverse proxy / network layer.

### [MEDIUM] Permissive CORS Configuration (Wildcard Origin)
- **Template:** `juiceshop-permissive-cors`
- **Target:** `http://127.0.0.1:3000/rest/products/search?q=apple`
- **Summary:** The application responds with a wildcard Access-Control-Allow-Origin header (*) or reflects an arbitrary untrusted Origin. Combined with permissive credentials or sensitive endpoints, this can expose API data across origins.
- **Remediation:** Restrict Access-Control-Allow-Origin to an explicit allowlist of trusted frontend origins rather than using a wildcard or reflecting arbitrary origins.

### [MEDIUM] Exposed /ftp Directory Listing
- **Template:** `juiceshop-ftp-directory-listing`
- **Target:** `http://127.0.0.1:3000/ftp`
- **Summary:** The /ftp path returns an index listing of stored files. Public directory listings expose internal documents, backup files, and application metadata to unauthenticated users.
- **Remediation:** Disable automatic directory indexing and enforce authentication and authorization checks on file download endpoints.

### [LOW] Exposed Swagger / OpenAPI Documentation
- **Template:** `juiceshop-exposed-swagger`
- **Target:** `http://127.0.0.1:3000/api-docs/`
- **Summary:** Interactive Swagger / OpenAPI documentation is reachable at /api-docs/ without authentication, assisting attackers in mapping API endpoints and parameter schemas.
- **Remediation:** Restrict API documentation endpoints to authenticated internal users or disable them in production deployments.

### [LOW] Missing Content-Security-Policy Header
- **Template:** `juiceshop-missing-csp`
- **Target:** `http://127.0.0.1:3000/`
- **Summary:** The HTTP response does not include a Content-Security-Policy (CSP) header. Without CSP, browsers have fewer defenses against cross-site scripting (XSS) and unauthorized resource loading.
- **Remediation:** Configure a restrictive Content-Security-Policy header tailored to the application's required scripts, styles, images, and API origins.

