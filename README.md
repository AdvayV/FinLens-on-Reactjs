# FinLens

**A personal finance dashboard for understanding spending and exploring loan affordability.**

Import a transaction CSV, see what you earned, spent, and saved, then compare how loan terms affect monthly payments.

[![CI](https://github.com/AdvayV/FinLens-on-Reactjs/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/AdvayV/FinLens-on-Reactjs/actions/workflows/ci.yml)

[Quick start](#quick-start) · [What to try](#what-to-try) · [Architecture](#architecture) · [Verification](#verification)

![FinLens dashboard with income, expense, savings and discipline cards above charts of synthetic transactions](docs/images/dashboard.jpg)

*FinLens running with the included three-month synthetic transaction dataset.*

## What to try

| Workflow | What you can see |
| --- | --- |
| **Import and review transactions** | Upload the [sample CSV](webpfinlens/examples/synthetic-transactions.csv), then see how income, expenses, and savings changed across three months. |
| **Find spending patterns** | Review spending by category, spot recurring charges, and see how the app explains its discipline score. |
| **Compare loan scenarios** | Start with ₹400,000 over 24 months. Change the tenure or income and see the estimated monthly payment and whether it fits the affordability threshold. |

![FinLens loan simulator showing loan inputs and the resulting affordability assessment](docs/images/loan-simulator.jpg)

*Loan results use the simulator’s educational affordability model. New assessments are calculated on the server before saving.*

## Quick start

You’ll need **Node.js 22.12+** and **MongoDB**. Docker is optional if you already have a local MongoDB instance. The demo runs without Gemini.

**1. Install the app**

```bash
git clone https://github.com/AdvayV/FinLens-on-Reactjs.git
cd FinLens-on-Reactjs/webpfinlens
npm ci
```

**2. Start MongoDB and configure FinLens**

Use MongoDB at `127.0.0.1:27017`, or start a disposable instance with Docker. Stopping this container removes its demo data.

```bash
docker run -d --rm --name finlens-demo-mongo -p 127.0.0.1:27017:27017 mongo:8.0
```

Copy `.env.example` to `.env` with `Copy-Item .env.example .env` in PowerShell or `cp .env.example .env` in Bash. Keep the local MongoDB URI and generate a signing secret with the following command. Paste the output into `JWT_SECRET`.

```bash
node -p "require('node:crypto').randomBytes(32).toString('hex')"
```

**3. Open the dashboard**

```bash
npm run dev:all
```

Open [localhost:5173](http://localhost:5173), register a local demo account, and import the [sample CSV](webpfinlens/examples/synthetic-transactions.csv) from **Transactions**. Then open **Dashboard** or **Loan Eligibility Simulator**.

## Architecture

React and Vite serve the dashboard, with Chart.js and D3 for charts. An Express API validates inputs with Zod and scopes MongoDB queries to the signed-in account. The optional Gemini advisor sends prompts, history, and financial summaries to Google when enabled. Leave `GEMINI_API_KEY` empty to keep it off.

[Architecture and API conventions](ARCHITECTURE.md)

## Verification

```bash
npm run check             # Lint, unit tests, and production build
npm run test:integration  # API checks with local MongoDB
```

GitHub Actions starts an isolated MongoDB instance and checks readiness, login, CSV import, server-side loan calculations, and separation between two accounts. [CI results](https://github.com/AdvayV/FinLens-on-Reactjs/actions/workflows/ci.yml)
