# Empowr ECCP — Project Context

Empowr Certified Coaching Programme — the web platform for Empowr's member-to-coach certification pathway.

Empowr ECCP is the planned web platform for the Empowr Certified Coaching Programme. It will support the pathway from Empowr member to certified coach across Foundation, Practitioner, and Advanced Coach levels. The initial repository establishes the product, code, and deployment structure; detailed learning journeys, administration, assessment, certification, and access rules remain to be specified with Empowr.

## Workspace Map

| Workspace | Purpose |
|---|---|
| `planning/` | Product scope, architecture, and decision records |
| `src/` | Self-contained Next.js application; run all pnpm commands here |
| `ops/` | AWS Amplify deployment, environment variables, schedules and operational setup |

## Audience

- Empowr members progressing into coaching
- Existing practitioners completing or evidencing certification
- Empowr staff administering cohorts, assessment, and certification

## Source of Truth

Programme identity and terminology come from `~/projects/vaults/EMPOWR CIC/entities/eccp.md`. Coaching appointments, responsibilities, and payment are separate from certification and come from the KB's coaching programme delivery framework.

## External Services

- AWS Amplify (eu-west-2) — hosting since 2026-11-18, `amplify.yml` at the repo root; secrets in SSM. Netlify (`netlify.toml`, `src/netlify/`) kept only as a fallback until retired
- Authentication, data storage, payments, email, and learning-content services — not yet selected

## Known Decisions and Constraints

- The repository is public under `PecuvateOrg` so `EmpowrCIC` can contribute through a branch and pull request in this repo.
- Private operational state lives in the parent workspace, not this repository.
- Do not assume ECCP can reuse the shared `empowr-cic` Supabase Auth setup: that Auth namespace is already owned by Empowr Members and requires an explicit architecture decision.
- The project uses Next.js App Router, TypeScript strict mode, Tailwind CSS 4, pnpm 11.22.0, and AWS Amplify.

## Cross-Workspace Flows

- **Schedule → staffing pipeline (one pipeline, three repos):** Members schedule feed → EFN dashboard `schedule-sync` (applies the rules; maintainer-owned repo) → ECCP Staffing, which reads EFN's `/api/eccp/v1` and holds no schedule of its own. A change to what Staffing shows usually starts in Members and needs an EFN change too; ask the maintainer for it rather than for repository access.
- Feature delivery: `planning/spec/` → `planning/architecture/` → `src/` → `ops/`

## File Placement

- Product requirements and acceptance criteria → `planning/spec/`
- Architecture and technical decisions → `planning/architecture/` and `planning/decisions/`
- Next.js application and runtime assets → `src/`
- Deployment and operational documentation → `ops/`

## Public Repository Documents

- Private operational documents live at `../workspace-docs/empowr-eccp/DEVLOG.md` and `../workspace-docs/empowr-eccp/memory.md`. See `NON-NEGOTIABLES.md` for what must never be committed here.

## Deployment

- Platform: AWS Amplify, London (eu-west-2), since 2026-11-18. The Netlify site is a fallback until it is retired
- Scheduled jobs: renewal reminders via AWS EventBridge → `POST /api/cron/renewal-reminders` (08:00 UTC)
- Domain: eccp.empowrcic.org
- Branch: main
- Base directory: src/
