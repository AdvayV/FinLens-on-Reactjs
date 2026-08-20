# FinLens

FinLens is a full-stack personal-finance intelligence application for transaction tracking, spending analytics, behavioural scoring, subscription detection, explainable loan eligibility, and Gemini-powered financial guidance.

## Stack

- React 19, Vite 8, React Router, Chart.js, D3.js, Axios
- Node.js, Express 5, MongoDB, Mongoose 9
- Zod request/configuration validation, JWT, bcrypt
- Google Gemini API
- ESLint and Node's built-in test runner

## Architecture

The application is a modular monolith. The React client is route-split and communicates with a single Express API. Backend features are organized into independent modules with route, controller, service, and schema boundaries. Shared middleware handles authentication, validation, security headers, rate limiting, and errors.

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the design and extension rules.

## Local development

Requirements: Node.js 22+, npm, and MongoDB.

```bash
cd webpfinlens
cp .env.example .env
npm install
npm run server
```

Start the frontend in a second terminal:

```bash
cd webpfinlens
npm run dev
```

Set a unique `JWT_SECRET` of at least 32 characters and configure `GEMINI_API_KEY` to enable the advisor. Vite proxies `/api` to `http://localhost:5001` during development.

## Quality checks

```bash
cd webpfinlens
npm run check
```

This runs linting, automated tests, and a production build.

## Security notes

Authentication uses an HTTP-only, SameSite session cookie. API inputs and environment variables are validated, protected data is always scoped to its owning user, and production should be served over HTTPS. Never commit `.env` files.
