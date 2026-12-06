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
