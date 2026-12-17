# Tests

## Local email

Start your verified Mailpit binary with `mailpit --listen 127.0.0.1:8025 --smtp 127.0.0.1:1025`, then start Next.js with `npm run dev`. Open http://localhost:8025 to read captured messages. For development against Resend, set `EMAIL_TRANSPORT=resend` in `.env.local`. Production uses the existing `RESEND_API_KEY` and `EMAIL_FROM` settings.

## End-to-end tests

Use the isolated, writable local MongoDB replica set named `e2e` on `127.0.0.1:27018` and start Mailpit as above. Install dependencies and the Playwright video recorder from the project root:

```sh
npm ci
npx playwright install ffmpeg
```

Use one of these commands:

```sh
npm run test:e2e
npm run test:e2e:headed
npm run test:e2e:ui
```

The suite defaults to installed Google Chrome. The headed command opens Chrome with one worker and 1,000 ms action pacing. It records each role's browser context, saves traces for both passes and failures, and captures failure screenshots. UI mode opens the Playwright test runner.

Playwright starts its own app on port 3100. It uses Mailpit and the dedicated MongoDB replica set on port 27018. The suite generates a new database name and unique email addresses for each run. Cleanup drops only that test database and deletes only messages addressed to the run's test accounts.

The Playwright HTML report is in `playwright-report/`. JSON results and failure screenshots are in `test-results/`. Run `npx playwright show-report` to inspect the report. Local traces and screenshots may include test invitation links. Keep generated artifacts out of Git.

The operator directory is currently hidden in the app pending a redesign. The suite exercises the existing invite form through that hidden control and uses the regular operator invitation, login, and assignment pages.
