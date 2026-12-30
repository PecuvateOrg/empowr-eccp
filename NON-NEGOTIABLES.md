# Empowr ECCP — Non-Negotiables

Read before any work in this repo. Also follow `../NON-NEGOTIABLES.md`.

## Rules

- Never create or commit `DEVLOG.md` or `memory.md` in this public repository.
- Before every push, run `pnpm verify` in `src/` (lint, typecheck, tests, build: the same as the GitHub `verify` check) and push only when it passes. The pre-push hook in `.githooks/` runs the fast part automatically after `pnpm install`. When you cannot run commands, push to a branch, open a draft PR and let GitHub run `verify`; mark it ready once green. Otherwise never push a fix you have not run; a branch that fails `verify` cannot merge.
- Read the Empowr CIC CNS only for programme facts, terminology or public copy.

## Proposing changes (all contributors, including partner agents)

- Before changing anything, get the latest `main` and work on a new branch. Open a PR into `main`; never push straight to `main`.
- When a PR changes only code, its checks have passed and Jasmine has agreed the change, the partner agent merges it without waiting for the owner. Merging puts it live. Never merge drafts or unfinished work.
- Never ask for credentials.
- **When a change needs the database, put it in a new file `planning/sql/<short-topic>.sql`.** Never edit a SQL file already on `main`.
- Before adding that file, tell Jasmine in plain English what will differ, who will notice, and whether it touches payments, bookings or deletes anything. Wait for a clear yes, then add this line to the PR description, on its own line, filled in: `Jasmine said yes: <what was agreed>`
- Never write that line without her yes. If the change grows, ask again.
- Never merge a PR that contains SQL: an automated gate checks it, applies it and merges it. It ignores drafts, so mark the PR ready once Jasmine has said yes. When the gate comments with a block, fix it and push again.
- If the change involves deletes, bulk edits, public access, sign-in, permissions or consent records, tell Jasmine it also waits for the owner.

## Naming Conventions

- Components: PascalCase (`CertificationCard.tsx`)
- Route segments and utilities: kebab-case
- Decision records: `YYYY-MM-DD-decision-title.md`
