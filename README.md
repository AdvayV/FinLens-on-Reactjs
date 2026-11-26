# FinLens

FinLens is a React and Express personal finance dashboard with spending analytics, recurring-charge detection, and an educational loan affordability simulator. It uses MongoDB for user accounts and transaction data.

## Try it with synthetic data

Use Node.js 22.12 or newer in the 22 series, npm, and a local MongoDB instance. The analytics and simulator run without a Gemini key.

```bash
git clone https://github.com/AdvayV/FinLens-on-Reactjs.git
cd FinLens-on-Reactjs/webpfinlens
npm ci
```

Copy `.env.example` to `.env` (`Copy-Item .env.example .env` in PowerShell). Set a unique `JWT_SECRET` of at least 32 characters and use the local MongoDB URI in the example, or your own development instance.

```bash
npm run dev:all
```

Open `http://localhost:5173`, register a local demo account, and open **Transactions**. Import [synthetic-transactions.csv](./webpfinlens/examples/synthetic-transactions.csv), then open **Dashboard** to review three months of mock income and expenses. In **Loan Eligibility Simulator**, try an amount of ₹400,000 over 24 months and compare how income and repayment assumptions affect the threshold.

## How it works

- The route-split React UI uses Chart.js and D3. A modular Express API validates input with Zod and scopes saved records by account.
- New loan simulations calculate EMI, the income ratio, and the simulator verdict on the server from the submitted assumptions. Older client-calculated records are marked `client-reported` in the API. The threshold is a model assumption for exploring scenarios.
- The optional Gemini advisor sends the current prompt, conversation history, and summary metrics such as income and expenses to Google. Leave `GEMINI_API_KEY` empty to keep the advisor off.

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the module boundaries.

## Verification

Run `npm run check` from `webpfinlens` to lint, test, and build. [GitHub Actions](https://github.com/AdvayV/FinLens-on-Reactjs/actions/workflows/ci.yml)

Keep `.env` files local. Serve the application over HTTPS in production.
