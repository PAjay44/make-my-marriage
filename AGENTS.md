# Project guidance

## Architecture

- Keep `src/app` pages and route handlers thin; put rules in `src/modules/<domain>` services and persistence behind that module's repositories.
- Modules own their domain rules. Use another module's exported service or policy; do not reach into its repository or bypass its authorization.
- Authorize protected work from server-verified identity, current wedding membership, event assignment, and explicit capability. Resource IDs supplied by a client are references, never proof of access.
- Validate guest capabilities separately and scope them to the invited event and allowed actions.
- Keep shared infrastructure in `src/lib`, provider adapters in `src/integrations`, reusable presentation in `src/components`, and only genuinely shared types in `src/types`.
- Keep the application a modular monolith. Add no database, auth, storage, email, queue, payment, or service framework until its implementation phase requires it.
- Keep secrets in environment variables; commit placeholders only in `.env.example`.

## Checks

Run `npm run lint`, `npm run typecheck`, `npm run format:check`, and `npm run build` before handing off code changes.

## Engineering references

- Approved product scope and decisions: `docs/Make_My_Marriage_MVP_PRD.docx`.
- Approved architecture: `docs/Make_My_Marriage_High_Level_Design.docx`.
- Proposed persistence design: `docs/Make_My_Marriage_Database_Design_Document.docx`.
- Proposed API contract (review draft): `docs/Make_My_Marriage_API_Design_v1.0.docx`.
- The PRD governs product behavior; the HLD governs approved architecture. Treat DDD details as proposals to validate and API details as draft contracts. Record gaps rather than inventing requirements.

## Next.js version guidance

This project uses Next.js 16. Read the relevant guide under `node_modules/next/dist/docs/` before changing framework-specific behavior, and follow any upgrade guidance emitted by the installed CLI.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
