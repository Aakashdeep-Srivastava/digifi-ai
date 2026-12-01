# Human Actions Required

These items are on the build prompt's §7 list (irreversible / account-level) and need a
human. Engineering continues around them.

## Open

### HA-1 · Run gitleaks over history and rotate any exposed key (T1)
- **Why human:** rotating/revoking credentials (§7.1).
- **Prep done:** `.gitignore` hardened; no secret files currently tracked.
- **To do (human or approve):** run `gitleaks detect --source . --log-opts="--all"` over **both** repos' full history (`digifi-ai` and the older `digiFi`). If anything is found (esp. anything that was ever in `frontend/.env.local`), **rotate** the affected Clerk / AWS / Bedrock / Neon keys. I will not rotate keys myself.

### HA-2 · Decide canonical repo + archive the other (A.5 / §7.2)
- `github.com/Aakashdeep-Srivastava/digifi-ai` is canonical (has all work). The older `…/digiFi` has only the first commits.
- **Human action:** archive or mirror `digiFi`; update any concept-note/README links that point to it. (Archiving a repo is §7.2.)

### HA-3 · Bedrock / ULIP / organiser access (§7.5)
- ULIP needs approved credentials + NDA. The connector will be built to spec and mocked with labelled synthetic data behind `ULIP_ENABLED=false` until a human provides access.
- No Bedrock model-access change is needed right now (Claude Sonnet 5 works).

### HA-4 · Backend TLS / lock EC2 to the proxy (infra hardening, §7.3)
- Today EC2:8000 is reachable over HTTP behind the Vercel proxy. Locking the security group to Vercel egress, or fronting with ALB/Caddy TLS, is advisable but is an account-level change. Not blocking the demo.

## None currently blocking Phase A code work.
