# Codex Evidence Pack

Stockroom is a 10-day solo build challenge for hybrid retail inventory. The final scope comes from the project README. An initial prototype was discarded when the specification changed. The table traces work on the rebuilt project.

| Stage | Codex contribution | Evidence |
| --- | --- | --- |
| Understand | Read the revised specification and identified the target owner, stockout problem, and clearance guardrails. | [README](../readme.md) |
| Plan / Design | Designed the Next.js client dashboard, shared SQLite storage, and standalone notification process. | [Store](../lib/store.js), [API](../app/api/inventory/route.js) |
| Data / Setup | Generated 60 days of synthetic online and POS sales. Initialized Git and excluded local secrets and data. | [Seed data](../lib/engine.js), [Ignore rules](../.gitignore) |
| Build / Develop | Implemented stock runway, replenishment, margin-protected discounts, and owner actions. | [Engine](../lib/engine.js), [Dashboard](../app/page.jsx) |
| Test / Validate | Exercised both sales channels, demand spikes, new arrivals, the price floor, and inventory updates. Four automated tests passed. | [Tests](../test/engine.test.js) |
| Deploy / Package | Verified the Next.js production build and prepared a runnable source release. Docker Compose configuration is included. | [Dockerfile](../Dockerfile), [Compose](../compose.yaml) |
| Monitor / Observe | Recorded worker scan duration, active alerts, deliveries, and errors. Exposed this history in the dashboard. | [Worker](../scripts/worker.js), [Dashboard](../app/page.jsx) |
| Automate | Added recurring scans, notification deduplication, digests, and a combined dashboard and worker launcher. The owner confirmed that a simulated stock change delivered a real Telegram alert. | [Worker](../scripts/worker.js), [Launcher](../scripts/dev.js) |

## Models used

Codex ran the development session. GPT-6.2-sol was identified for the rebuild and follow-up work. The earlier prototype session identified the model family as GPT-6. Exact model identifiers for every earlier turn were unavailable. No runtime AI model is used in Stockroom. Inventory recommendations come from deterministic rules.

## Reproduce the demo

With Node.js 24 installed, run `npm ci`, then `npm test` and `npm run dev`. Open http://localhost:3000. Try **Simulate daily sales**, review **Restock alerts** and **Dead stock**, then open **Monitoring**. Telegram setup is optional for local operation and uses your own credentials. See the [README](../readme.md) for setup.
