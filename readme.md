
Project Specification: Hybrid Smart Inventory Health Engine (Next Js, CSR)


1. Project Overview

• Project Title: Hybrid Smart Inventory Health Engine (Low-Stock Restock & Dead-Stock Clearance Automation)
• Domain: E-Commerce & Omnichannel Retail Operations (Owner Perspective)
• Target User: Store owners operating both a physical retail shop (POS) and an online storefront (e.g., Shopify, WooCommerce, Amazon) from shared or tracked inventory.
• Timeline: 10-Day Solo Build Challenge
• Core Goal: Eliminate manual spreadsheet tracking by automatically detecting fast-moving items about to stock out and slow-moving dead stock trapping working capital, delivering actionable alerts directly to the owner's Telegram and a live Web Dashboard.

2. The Problem Statement (Stage 1: Understand)

Hybrid store owners lose money on both ends of inventory management:
1. Stockouts on Fast-Movers: Popular products sell out unexpectedly across online and offline channels, causing lost sales and unhappy customers because reorders weren't placed before the supplier's lead time.
2. Capital Trapped in Dead Stock: Slow-moving products sit unsold for 45–60+ days, occupying physical shelf space and tying up cash, while owners rely on guesswork to decide when and how much to discount.
3. Manual Overhead: Checking daily sales logs across two channels and calculating reorder quantities or safe profit margins manually is repetitive and error-prone.

3. Core Functionalities & Business Logic

The system runs a unified analytics engine over combined Online and Physical POS sales data:

Module A: Low-Stock & Restock Alert Engine

• Omnichannel Velocity Calculation: Computes combined daily sales velocity (Total Units Sold across Online + POS ÷ 30 days).
• Stock Runway Prediction: Calculates remaining days of inventory (Current Stock ÷ Daily Sales Velocity).
• Smart Reorder Trigger: Flags any SKU where Days of Stock Left <= Supplier Lead Time (e.g., 7 days).
• Purchase Order Recommendation: Automatically calculates the exact restock quantity needed to cover a target buffer window (e.g., 14 days of demand + Safety Stock − Current Stock).

Module B: Dead-Stock & Safe Discount Recommender

• Stagnant Inventory Detection: Flags SKUs with zero or minimal sales over a configurable window (e.g., >= 45 days) and excess stock on hand (> 10 units).
• New Arrival Protection: Ignores recently added products (Created < 45 days ago) so new launches are not falsely marked as dead stock.
• Margin-Protected Discounting: Recommends tiered clearance discounts (e.g., 15%, 25%, or 30% off) while enforcing a strict guardrail (Discounted Price >= Cost Price × 1.10) to ensure the owner never sells at a loss.

Module C: Owner Controls & Automation

• Interactive Web Dashboard: Displays real-time KPIs (Total Inventory Value, Urgent Restocks Needed, Cash Trapped in Dead Stock), channel-wise sales breakdowns, and one-click actions (Approve Restock, Apply Clearance Discount, Simulate Daily Sales).
• Automated Telegram Alerts: Sends scheduled daily/weekly digests and urgent stockout warnings directly to the owner's Telegram bot.


Eight Lifecycle Stages:

Stage	Implementation
1. Understand	Define stockout loss vs. dead-stock holding cost for a hybrid retail + online store.
2. Plan / Design	Design the schema (products, sales_channel_logs, alerts) and set exact thresholds.
3. Data / Setup	Generate realistic synthetic data (60 days of online + physical POS sales) and initialize Git.
4. Build (MVP)	Write the core engine that calculates sales velocity, days-of-cover, and discount tiers.
5. Test / Validate	Test edge cases: seasonal spikes, newly launched products (don't mark as dead stock!), and zero-margin items.
6. Deploy / Package	Containerize or host the script + lightweight status UI on a cloud platform.
7. Monitor	Log every run, track alert counts, and catch missing/corrupt sales data imports.
8. Automate	Schedule automatic nightly syncs and instant owner notifications for urgent restocks or clearance triggers.

## Run the challenge demo

Use Node.js 24. Run `npm ci` and `npm run dev`, then open [Stockroom](http://localhost:3000). A fresh database automatically seeds six SKUs and sales history spanning 60 days. Open **Restock alerts** to approve a demo replenishment and **Dead stock** to apply a safe markdown. Use **Simulate daily sales** to update the shared stock and both channel totals.

## Run and monitor automation

`npm run dev` starts the dashboard and notification worker together. Press Ctrl+C once to stop both. Use `npm run dev:web` for the dashboard alone, or `npm run worker` for the worker alone. With both services stopped, use `npm run worker -- --once` for a single scan. With Telegram configured, that scan can send pending alerts. Look in **Monitoring** for each run's timing, alert counts, and errors. The worker runs with the dashboard closed. It checks the shared ledger every minute by default and sends new warnings once per active condition. It sends daily or Monday weekly digests at the configured hour.

To enable delivery, copy `.env.example` to `.env`, start a chat with your bot, and set `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`. See the [Telegram Bot API](https://core.telegram.org/bots/api#sendmessage).

## Lifecycle evidence

| Stage | Evidence |
| --- | --- |
| Understand | Success means flagging lead-time risks, calculating a safe markdown, and delivering alerts from one shared inventory ledger. |
| Plan / Design | CSR dashboard → Next.js API → SQLite. Dashboard and worker share product, sales, and alert state stored as a transactional JSON document. |
| Data / Setup | Git and npm lockfile. Automatic seed with 60 days of online and POS sales. |
| Build | Both rule engines, shared inventory actions, and owner dashboard. A 45-day dead-stock window allows at most one sale and requires more than 10 units. |
| Test / Validate | `npm test` covers combined demand, spikes, new arrivals, margin protection, and stock updates. |
| Deploy / Package | `npm run build && npm start` or `docker compose up --build` with one shared volume. |
| Monitor | Worker logs scan duration, alerts, delivery status and invalid sales records. |
| Automate | Standalone worker scans the demo ledger and queues Telegram warnings and scheduled digests. |

The challenge demo simulates sales and replenishment. Live POS and storefront imports, external purchase orders, and owner authentication require production integrations. Run one notification worker per database. The Docker Compose setup binds the dashboard to localhost.
