# FinLens: Personal Finance Insights Dashboard with In-Built Loan Eligibility Simulator

> A behaviour-aware personal finance analytics platform built with React, Node.js, and MongoDB — offering transparent financial intelligence through explainable scoring, subscription detection, and loan eligibility assessment.

**Name:** Advay V  
**Registration No:** 24BCT0136  
**Course:** Web Programming — Sem 4, WIN 25-26  
**Institute:** VIT  

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Features Overview](#2-features-overview)
3. [Technology Stack](#3-technology-stack)
4. [System Architecture](#4-system-architecture)
5. [Project Structure](#5-project-structure)
6. [Frontend Architecture (React SPA)](#6-frontend-architecture-react-spa)
7. [Backend Architecture (Express REST API)](#7-backend-architecture-express-rest-api)
8. [Database Models](#8-database-models)
9. [Core Algorithms](#9-core-algorithms)
10. [Module Descriptions & Screenshots](#10-module-descriptions--screenshots)
11. [API Reference](#11-api-reference)
12. [Installation & Setup](#12-installation--setup)
13. [Data Format](#13-data-format)
14. [Security Considerations](#14-security-considerations)
15. [Future Enhancements](#15-future-enhancements)

---

## 1. Executive Summary

**FinLens** is a full-stack personal finance intelligence platform that combines transaction analytics, behavioural insights, subscription detection, and an in-built loan eligibility simulator. Users can upload financial data, monitor income and expenses, track savings discipline, receive AI-powered recommendations, and audit recurring subscriptions — all from a single React-based dashboard.

The platform has been migrated from a multi-page HTML/CSS/JS architecture to a **modern React Single Page Application (SPA)** using Vite, React Router v6, and Chart.js, with a clean component-based design system featuring inline SVG icons and professional metric tiles.

### Key Differentiators

- **Explainable Scoring**: Every discipline score decision is backed by a transparent breakdown showing exact deductions and bonuses
- **Dual-Path Subscription Detection**: Combines explicit label matching with heuristic interval-based pattern recognition to detect all recurring payments
- **What-If Simulator**: Category-level spending sliders with real-time savings projections
- **Conversational AI Advisor**: Natural language financial guidance powered by Google Gemini
- **Privacy-First Architecture**: Local data uploads, no third-party aggregators, user retains data ownership
- **Professional Design System**: SVG icon-based navigation, monogram badges, and a cohesive card-based UI

### Target Users

- Individual consumers (25-45 yrs) monitoring personal finances
- Freelancers/self-employed with irregular income
- Students learning financial literacy
- Financial advisors auditing client spending
- Fintech lenders for transparent loan pre-qualification

---

## 2. Features Overview

| Module | Feature | Description |
|--------|---------|-------------|
| **Dashboard** | Financial Overview | Central hub showing income/expense KPIs, savings rate, spending breakdown by category, monthly charts |
| **Transactions** | Ledger Management | Complete transaction table with add/delete, CSV import/export, date filtering, category views |
| **Insights** | Smart Analytics | KPI cards, spending distribution charts, financial health radar, and personalized tips |
| **Insights** | Score Breakdown | Transparent step-by-step deduction/bonus trail showing exactly how the discipline score is calculated |
| **Insights** | What-If Simulator | Per-category spending sliders showing real-time projected savings rate and yearly impact |
| **Insights** | Subscription Analyzer | Dual-path detection of recurring payments with payment history viewer, cost metrics, and optimization alerts |
| **Behaviour** | Discipline Analysis | Scoring (0-100), grade assignment (A-D), spending allocation doughnut, behaviour insights |
| **Behaviour** | Scenario Simulator | Adjust category spending to see projected impact on score, savings rate, and monthly expenses |
| **Loan** | Eligibility Simulator | EMI calculator with FOIR-based verdict (Approved/Conditional/Rejected) using behaviour-adjusted rates |
| **Advisor** | AI Chat | Conversational AI using Google Gemini API with context-aware financial advice |
| **Influence** | Spending Network | Interactive network visualization of spending influences and triggers |
| **Reports** | Audit & Export | Financial summaries, loan assessment history, downloadable reports |
| **Auth** | Login/Register | JWT-based authentication with bcrypt password hashing |

---

## 3. Technology Stack

### Frontend

| Technology | Version | Purpose |
|---|---|---|
| **React** | 18.x | Component-based UI framework |
| **Vite** | 6.x | Fast build tool and dev server with HMR |
| **React Router** | 6.x | Client-side routing (SPA navigation) |
| **Chart.js + react-chartjs-2** | 4.x | Data visualization (Doughnut, Bar, Radar charts) |
| **Axios** | 1.x | HTTP client with interceptors for API communication |
| **CSS3 (Vanilla)** | — | Custom design system with CSS variables, glassmorphism, gradients |
| **Google Fonts** | — | Typography (Inter for UI text) |

### Backend

| Technology | Version | Purpose |
|---|---|---|
| **Node.js** | 18+ | JavaScript runtime environment |
| **Express.js** | 5.0.1 | Web application framework |
| **MongoDB** | Atlas | NoSQL cloud database |
| **Mongoose** | 8.9.5 | MongoDB ODM (Object Data Modeling) |
| **JSON Web Token** | 9.0.2 | Authentication and session management |
| **bcryptjs** | 2.4.3 | Password hashing |
| **CORS** | 2.8.5 | Cross-Origin Resource Sharing |
| **dotenv** | 16.4.7 | Environment variable management |
| **Google Generative AI** | — | Gemini API for AI Advisor |

### Design System

- **Color Palette**: Cyan (#06b6d4) primary, Purple (#8b5cf6) accent, Green (#059669) success, Red (#dc2626) danger, Amber (#d97706) warning
- **Typography**: Inter (UI), system monospace (data values)
- **Icons**: Custom inline SVG stroke icons (18px, 2px stroke weight) — no emoji dependencies
- **Layout**: Fixed dark sidebar + scrollable content area, responsive card grids

---

## 4. System Architecture

### 4.1 High-Level Architecture

```mermaid
graph TB
    subgraph Client["Frontend - React SPA on Vite"]
        A[React Router v6] --> B[Layout + Sidebar]
        B --> C[Page Components]
        C --> D[Services Layer - Axios]
        C --> E[Context - AuthContext]
        C --> F["Utils - finance.js, subscriptionAnalyzer.js"]
    end

    subgraph Server["Backend - Express.js"]
        G[REST API Routes] --> H[Mongoose ODM]
        G --> I[Gemini AI Integration]
    end

    subgraph DB["Database - MongoDB Atlas"]
        J[(Users Collection)]
        K[(Transactions Collection)]
        L[(Loans Collection)]
    end

    D -- "HTTP/JSON" --> G
    H --> J
    H --> K
    H --> L
    I -- "HTTPS" --> M[Google Gemini API]
```

### 4.2 Authentication Flow

```mermaid
sequenceDiagram
    participant U as User Browser
    participant R as React App
    participant A as AuthContext
    participant S as Express Server
    participant DB as MongoDB

    U->>R: Enter email + password
    R->>A: login payload
    A->>S: POST /api/login
    S->>DB: User.findOne email
    DB-->>S: User document
    S->>S: bcrypt.compare password hash
    S->>S: jwt.sign userId secret 1d
    S-->>A: token + user
    A->>A: localStorage.setItem token
    A->>A: setToken and setUser
    A-->>R: isAuthenticated = true
    R->>R: ProtectedRoute renders Layout
    R-->>U: Redirect to /dashboard
```

### 4.3 Data Flow — Transaction to Insights Pipeline

```mermaid
flowchart LR
    A["MongoDB\nTransactions"] -->|"GET /api/transactions"| B["Axios\nService Layer"]
    B --> C["React State\nallItems"]
    C --> D[summarizeTransactions]
    D --> E["Aggregated Data:\nincome, expense,\ncatSpend, months"]
    E --> F[computeDisciplineScore]
    F --> G["Score + Breakdown\n+ saveRatio + discRatio"]
    C --> H[detectSubscriptions]
    H --> I["Subscription List\n+ Metrics"]
    G --> J[KPI Cards + Charts]
    G --> K[Score Breakdown Panel]
    G --> L[What-If Simulator]
    I --> M[Subscription Analyzer UI]
    G --> N[Spending Alerts]
    G --> O[Personalized Tips]
```

### 4.4 Subscription Detection Pipeline

```mermaid
flowchart TB
    A[All Transactions] --> B{"Starts with\n'Recurring Subscription:'?"}
    B -- Yes --> C["Path 1: Explicit Detection"]
    C --> D[Extract merchant name from prefix]
    D --> E[Group by merchant]
    E --> F["Set confidence = 100%\nfrequency = monthly"]
    B -- No --> G["Path 2: Heuristic Detection"]
    G --> H[Group by normalized merchant]
    H --> I[Sort dates and compute intervals]
    I --> J["Filter 0-day gaps"]
    J --> K["Classify frequency:\nMonthly / Quarterly / Yearly"]
    K --> L[Calculate consistency percent]
    L --> M{"Confidence >= 60%?"}
    M -- Yes --> N[Include in results]
    M -- No --> O[Discard]
    F --> P[Merge + Deduplicate]
    N --> P
    P --> Q[Sort by monthly equivalent]
    Q --> R[Final Subscription List]
    R --> S[getSubscriptionMetrics]
    S --> T["Active Count, Monthly Burn,\nYearly Cost, Duplicate Risk"]
```

### 4.5 Discipline Score Calculation Flow

```mermaid
flowchart TB
    A["Start: score = 100"] --> B{"For each category:\nmonthly avg > budget?"}
    B -- "Yes per category" --> C["score -= 8\nLog: category avg over budget"]
    B -- "All checked" --> D{"Savings Rate?"}
    C --> B
    D -- "Less than 0%" --> E["score -= 25\nNegative savings"]
    D -- "Less than 10%" --> F["score -= 20\nVery low savings"]
    D -- "Less than 20%" --> G["score -= 10\nBelow target"]
    D -- "20% to 30%" --> H["score += 5\nGood savings bonus"]
    D -- "30% to 50%" --> I["score += 10\nGreat savings bonus"]
    D -- "Greater than 50%" --> J["score += 15\nExceptional savings"]
    E & F & G & H & I & J --> K{"Discretionary Ratio?"}
    K -- "Greater than 70%" --> L["score -= 10\nVery high discretionary"]
    K -- "Greater than 50%" --> M["score -= 15\nHigh discretionary"]
    K -- "50% or below" --> N["No penalty"]
    L & M & N --> O["Final: clamp 0 to 100\nReturn score + breakdown array"]
```

### 4.6 Loan Eligibility Flow

```mermaid
flowchart LR
    A["User Inputs:\nAmount, Tenure,\nCredit Rating"] --> B[Determine Base Rate]
    B --> C{"Discipline Score?"}
    C -- "Above 80" --> D["rate -= 0.5%\nreward"]
    C -- "Below 50" --> E["rate += 1%\npenalty"]
    C -- "50 to 80" --> F["No adjustment"]
    D & E & F --> G["EMI = P x r x (1+r)^n\n/ ((1+r)^n - 1)"]
    G --> H["FOIR = EMI / Income x 100"]
    H --> I{"FOIR at most 60%?"}
    I -- "Yes" --> J["Verdict: Eligible"]
    I -- "No" --> K["Verdict: Rejected"]
    J & K --> L["Display Results +\nSave to MongoDB"]
```

### 4.7 React Component Tree

```mermaid
graph TB
    A["App.jsx\nAuthProvider + BrowserRouter"] --> B["AppRoutes"]
    B --> C["/login -> LoginPage"]
    B --> D["ProtectedRoute -> Layout"]
    D --> E["Sidebar Navigation\nSVG Icons"]
    D --> F["Outlet - Page Router"]
    F --> G["/dashboard -> DashboardPage"]
    F --> H["/transactions -> TransactionsPage"]
    F --> I["/insights -> InsightsPage"]
    F --> J["/loan -> LoanPage"]
    F --> K["/advisor -> AdvisorPage"]
    F --> L["/behaviour -> BehaviourPage"]
    F --> M["/reports -> ReportsPage"]
    F --> N["/influence -> InfluencePage"]
```

---

## 5. Project Structure

```
FinLens/
├── backend/
│   ├── models/
│   │   ├── User.js                  # User schema (auth)
│   │   ├── Transaction.js           # Transaction schema
│   │   └── Loan.js                  # Loan assessment schema
│   ├── server.js                    # Express API server (239 lines)
│   ├── seed.js                      # Database seeder (392 txns)
│   ├── seed_200.js                  # Additional 200 txns seeder
│   ├── seed_more.js                 # Extended seeder
│   ├── seed_subscriptions.js        # Subscription test data (50 txns)
│   ├── api_seed.js                  # API-based seeder
│   ├── package.json                 # Backend dependencies
│   └── .env                         # Environment variables
│
├── webpfinlens/                     # React Frontend (Vite)
│   ├── src/
│   │   ├── App.jsx                  # Root component + routes
│   │   ├── App.css                  # Global design system (26KB)
│   │   ├── index.css                # Base styles + CSS reset
│   │   ├── main.jsx                 # Vite entry point
│   │   │
│   │   ├── components/
│   │   │   └── Layout.jsx           # Sidebar + Outlet shell
│   │   │
│   │   ├── context/
│   │   │   └── AuthContext.jsx      # JWT auth state provider
│   │   │
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx        # Auth portal (9.5KB)
│   │   │   ├── DashboardPage.jsx    # Financial overview (10.8KB)
│   │   │   ├── TransactionsPage.jsx # Ledger management (31KB)
│   │   │   ├── InsightsPage.jsx     # Smart insights + subs (41KB)
│   │   │   ├── LoanPage.jsx         # Loan simulator (16.4KB)
│   │   │   ├── AdvisorPage.jsx      # AI chat (18.8KB)
│   │   │   ├── BehaviourPage.jsx    # Discipline analysis (27.8KB)
│   │   │   ├── ReportsPage.jsx      # Reports & audit (10.3KB)
│   │   │   └── InfluencePage.jsx    # Spending network (15.9KB)
│   │   │
│   │   ├── services/
│   │   │   ├── api.js               # Axios instance + interceptors
│   │   │   ├── authService.js       # Login/register API calls
│   │   │   ├── transactionService.js# CRUD transaction API
│   │   │   ├── loanService.js       # Loan assessment API
│   │   │   └── advisorService.js    # AI advisor API
│   │   │
│   │   └── utils/
│   │       ├── finance.js           # Scoring + budget utilities
│   │       ├── subscriptionAnalyzer.js # Dual-path subscription detection
│   │       └── csv.js               # CSV parsing helper
│   │
│   ├── vite.config.js               # Vite configuration
│   └── package.json                 # Frontend dependencies
│
├── 2_Year_FinLens_Transactions.csv  # Sample dataset
├── convert.py                       # Data conversion utility
└── README.md                        # Project documentation
```

---

## 6. Frontend Architecture (React SPA)

### 6.1 Routing (App.jsx)

The application uses **React Router v6** with a protected route wrapper:

```jsx
<AuthProvider>
  <BrowserRouter>
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/transactions" element={<TransactionsPage />} />
        <Route path="/insights" element={<InsightsPage />} />
        <Route path="/loan" element={<LoanPage />} />
        <Route path="/advisor" element={<AdvisorPage />} />
        <Route path="/behaviour" element={<BehaviourPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/influence" element={<InfluencePage />} />
      </Route>
    </Routes>
  </BrowserRouter>
</AuthProvider>
```

- **ProtectedRoute** checks `isAuthenticated` from AuthContext; redirects unauthenticated users to `/login`
- **Layout** renders a fixed sidebar (`<aside>`) plus `<Outlet />` for page content
- All routes are nested under the Layout component for consistent navigation

### 6.2 State Management (AuthContext)

Authentication uses React Context API with `localStorage` persistence:

```jsx
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  });

  const login = async (payload) => {
    const data = await loginUser(payload);
    setToken(data.token);
    setUser(data.user);
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
  };
  // register(), logout(), clearAuth()
}
```

### 6.3 Service Layer (Axios)

All API communication is centralized through an Axios instance with automatic JWT injection:

```javascript
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5001/api',
});

// Auto-attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auto-clear auth on 401 responses
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
    return Promise.reject(error);
  }
);
```

### 6.4 Navigation & Icon System (Layout.jsx)

The sidebar uses **inline SVG icons** rendered through a reusable wrapper component — no emoji dependencies:

```jsx
const S = ({ children }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
       stroke="currentColor" strokeWidth="2" strokeLinecap="round"
       strokeLinejoin="round">{children}</svg>
);

const navIcons = {
  dashboard: <S><rect x="3" y="3" width="7" height="7"/>
                 <rect x="14" y="3" width="7" height="7"/>
                 <rect x="14" y="14" width="7" height="7"/>
                 <rect x="3" y="14" width="7" height="7"/></S>,
  transactions: <S><line x1="17" y1="10" x2="3" y2="10"/>
                    <polyline points="11 4 3 10 11 16"/></S>,
  insights: <S><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></S>,
  // ... 8 icons total
};
```

---

## 7. Backend Architecture (Express REST API)

### 7.1 Server Configuration

```javascript
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('Connected to MongoDB successfully'));
```

### 7.2 Route Groups

| Group | Routes | Purpose |
|-------|--------|---------|
| **Auth** | `POST /api/register`, `POST /api/login` | User registration + JWT authentication |
| **Transactions** | `GET`, `POST`, `DELETE /api/transactions`, `POST /upload` | CRUD + CSV bulk import |
| **Loans** | `GET`, `POST /api/loans` | Loan assessment persistence |
| **Advisor** | `POST /api/advisor` | Gemini AI proxy with financial context injection |

### 7.3 AI Advisor Integration

The advisor endpoint proxies to Google Gemini API with injected financial context:

```javascript
app.post('/api/advisor', async (req, res) => {
  const { prompt, history, data } = req.body;

  const systemPrompt = `You are an expert AI financial advisor...
    User Context:
    - Total Income: ${data.income}
    - Total Expenses: ${data.expense}
    - Savings Rate: ${data.saveRatio.toFixed(1)}%
    - Discipline Score: ${data.score}/100`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash` +
    `:generateContent?key=${process.env.GEMINI_API_KEY}`,
    { method: 'POST', body: JSON.stringify({ systemInstruction, contents }) }
  );
  const aiData = await response.json();
  res.json({ response: aiData.candidates[0].content.parts[0].text });
});
```

---

## 8. Database Models

### 8.1 User Model

```javascript
const UserSchema = new mongoose.Schema({
  firstName: { type: String, required: true, trim: true },
  lastName:  { type: String, required: true, trim: true },
  email:     { type: String, required: true, unique: true, lowercase: true },
  password:  { type: String, required: true, minlength: 6 },
}, { timestamps: true });
```

### 8.2 Transaction Model

```javascript
const TransactionSchema = new mongoose.Schema({
  date:   { type: Date, required: true },
  desc:   { type: String, required: true, trim: true },
  cat:    { type: String, required: true,
            enum: ['Salary','Freelance','Food & Dining','Shopping',
                   'Travel','Entertainment','Healthcare','Education',
                   'Utilities','Other'] },
  type:   { type: String, required: true, enum: ['income','expense'] },
  amount: { type: Number, required: true, min: 0 },
}, { timestamps: true });
```

### 8.3 Loan Model

```javascript
const LoanSchema = new mongoose.Schema({
  amount:      { type: Number, required: true },
  rate:        { type: Number, required: true },
  tenure:      { type: Number, required: true },
  emi:         { type: Number, required: true },
  foir:        { type: Number, required: true },
  maxEligible: { type: Number, required: true },
  verdict:     { type: String, required: true,
                 enum: ['Approved','Conditional','Rejected'] },
  date:        { type: Date, default: Date.now },
}, { timestamps: true });
```

---

## 9. Core Algorithms

### 9.1 Transaction Summarization

Iterates all transactions to produce aggregate metrics:

```javascript
export function summarizeTransactions(items) {
  let income = 0, expense = 0, discretionary = 0;
  const catSpend = {}, monthSet = new Set();

  for (const t of items) {
    monthSet.add(`${d.getFullYear()}-${d.getMonth()}`);
    if (t.type === 'income') income += t.amount;
    else {
      expense += t.amount;
      if (DISC_CATEGORIES.has(t.cat)) discretionary += t.amount;
      catSpend[t.cat] = (catSpend[t.cat] || 0) + t.amount;
    }
  }
  return { income, expense, discretionary, catSpend, months: monthSet.size };
}
```

### 9.2 Discipline Score Calculation

A rule-based scoring engine starting at 100 points with a full audit trail:

| Rule | Condition | Delta |
|------|-----------|-------|
| Budget violation | Category monthly avg > budget | -8 pts per category |
| Negative savings | Savings rate < 0% | -25 pts |
| Very low savings | Savings rate < 10% | -20 pts |
| Below target savings | Savings rate < 20% | -10 pts |
| Good savings bonus | 20% < savings rate <= 30% | +5 pts |
| Great savings bonus | 30% < savings rate <= 50% | +10 pts |
| Exceptional savings | Savings rate > 50% | +15 pts |
| Very high discretionary | Discretionary ratio > 70% | -10 pts |
| High discretionary | Discretionary ratio > 50% | -15 pts |

Each rule logs to a `breakdown[]` array with `{ label, detail, delta, runningScore }` for the Score Breakdown UI.

### 9.3 Subscription Analyzer (Dual-Path Detection)

**Path 1 — Explicit Detection**: Any transaction prefixed with `"Recurring Subscription: X"` is detected at 100% confidence, bypassing interval math entirely.

**Path 2 — Heuristic Detection**: For unlabeled transactions:
1. Normalize merchant names (e.g., "Amazon" -> "amazon")
2. Group by merchant, sort by date
3. Compute inter-payment intervals (ignoring 0-day duplicates)
4. Classify frequency: Monthly (25-35d), Quarterly (85-95d), Yearly (350-375d)
5. Calculate consistency score and confidence percentage
6. Include only if confidence >= 60%

**Detection Parameters:**

| Parameter | Value |
|-----------|-------|
| Minimum occurrences | 2 payments |
| Monthly tolerance | +/-5 days (25-35 day cycle) |
| Quarterly tolerance | +/-7 days (85-95 day cycle) |
| Yearly tolerance | +/-15 days (350-375 day cycle) |
| Consistency threshold | >= 70% of intervals must match |
| Amount variation limit | < 25% deviation |
| Minimum confidence | >= 60% |

### 9.4 Loan EMI Calculation

```
EMI = [P * r * (1+r)^n] / [(1+r)^n - 1]

Where:
  P = Principal loan amount
  r = Monthly interest rate (annual rate / 12 / 100)
  n = Number of monthly installments (tenure)

Base rate determined by credit rating:
  Good  -> 9.5%    |  Average -> 11.5%   |  Poor -> 14.5%

Behaviour adjustment:
  Discipline Score > 80 -> rate -= 0.5% (reward)
  Discipline Score < 50 -> rate += 1.0% (penalty)

FOIR = (Monthly EMI / Monthly Income) x 100
  FOIR <= 60% -> Eligible
  FOIR > 60%  -> Rejected
```

### 9.5 Category Budget Thresholds

| Category | Monthly Budget |
|----------|---------------|
| Food & Dining | 12,000 |
| Shopping | 8,000 |
| Travel | 10,000 |
| Utilities | 4,000 |
| Entertainment | 3,000 |
| Healthcare | 5,000 |
| Education | 6,000 |
| Other | 4,000 |

---

## 10. Module Descriptions & Screenshots

> **Note:** Insert screenshots in the sections below where `[SCREENSHOT]` markers appear.

### 10.1 Login Page

**Path:** `/login`  
**Component:** `LoginPage.jsx` (9.5KB)

Features:
- Tabbed interface (Login / Register)
- Form validation with error messages
- Password confirmation for registration
- JWT token storage on success
- Automatic redirect to Dashboard

[SCREENSHOT: Login page]

---

### 10.2 Dashboard

**Path:** `/dashboard`  
**Component:** `DashboardPage.jsx` (10.8KB)

Features:
- 4 KPI cards: Total Income, Total Expense, Net Savings, Discipline Score
- Monthly income vs expenses bar chart
- Category spending doughnut chart
- Time period filters

[SCREENSHOT: Dashboard page]

---

### 10.3 Transactions

**Path:** `/transactions`  
**Component:** `TransactionsPage.jsx` (31KB)

Features:
- Sortable transaction table with date, description, category, type, amount
- Add new transaction form (inline)
- CSV file import with parsing and bulk insert
- Export to CSV
- Delete individual transactions
- Date range and category filters

[SCREENSHOT: Transactions page]

---

### 10.4 Smart Insights

**Path:** `/insights`  
**Component:** `InsightsPage.jsx` (41KB)

This is the most feature-rich page, containing 6 distinct sections:

#### 10.4.1 KPI Cards
4 metric cards showing Savings Rate, Discretionary Ratio, Discipline Score, and Top Category — each with an SVG icon badge.

[SCREENSHOT: Insights KPI cards]

#### 10.4.2 Charts
- **Spending Distribution**: Horizontal bar chart of top 6 categories
- **Financial Health Radar**: 5-axis radar (Savings Rate, Discipline, Consistency, Discretion Control, Budget Adherence)

[SCREENSHOT: Insights charts]

#### 10.4.3 Score Breakdown
Transparent step-by-step audit trail showing:
- Starting score (100 pts)
- Each deduction/bonus with description, amount details, and running total
- Final score prominently displayed
- Color-coded left borders (red for deductions, green for bonuses)

[SCREENSHOT: Score Breakdown panel]

#### 10.4.4 What-If Simulator
- Per-category spending sliders (0-50% cut range)
- Real-time "Total Extra Savings", "New Savings Rate", "Yearly Impact" tiles
- Current vs Projected progress bars
- Category monogram badges (SH, UT, FD, EN, etc.)

[SCREENSHOT: What-If Simulator]

#### 10.4.5 Subscription Analyzer
- 4 metric tiles: Active Subs, Monthly Burn, Yearly Cost, Duplicate Risk
- Subscription cards with: Merchant name, Active/Inactive status, Frequency tag, amount/period, payment count, next payment date, confidence %
- Expandable "View History" for each subscription showing full payment ledger and Total Spent badge
- Smart alerts: Duplicate streaming warning, premium subscription notice, optimization opportunity

[SCREENSHOT: Subscription Analyzer]

[SCREENSHOT: Expanded subscription history]

#### 10.4.6 Spending Alerts & Personalized Tips
- Category-specific over-budget alerts with progress bars
- Subscription spending concerns
- Contextual tips (Low Savings Rate, High Non-Essential Spending, Great Discipline recognition)

[SCREENSHOT: Spending Alerts and Tips]

---

### 10.5 Loan Eligibility Simulator

**Path:** `/loan`  
**Component:** `LoanPage.jsx` (16.4KB)

Features:
- Loan amount, tenure, and credit rating inputs
- Real-time EMI calculation
- FOIR percentage display
- Maximum eligible amount
- Verdict with color coding (Green/Amber/Red)
- Behaviour-adjusted interest rates
- Save assessment to database

[SCREENSHOT: Loan simulator]

---

### 10.6 AI Advisor

**Path:** `/advisor`  
**Component:** `AdvisorPage.jsx` (18.8KB)

Features:
- Chat interface with conversation history
- Context-aware responses using user's live financial data
- Suggested quick-prompt buttons
- Powered by Google Gemini API (server-side proxy)
- Clear conversation functionality

[SCREENSHOT: AI Advisor chat]

---

### 10.7 Behaviour Analysis

**Path:** `/behaviour`  
**Component:** `BehaviourPage.jsx` (27.8KB)

Features:
- Discipline score gauge (0-100) with grade (A/B/C/D)
- Grade card with contextual description
- Savings Rate and Discretionary Ratio cards
- Money Allocation doughnut (Essential/Discretionary/Savings)
- Score component breakdown (Savings Score, Discretion Control, Overall Discipline)
- Behaviour insights cards (Healthy/Low Savings, Good/High Spending Control)
- "What-If Simulator" tab: category sliders with projected score, savings, and comparison chart

[SCREENSHOT: Behaviour Analysis tab]

[SCREENSHOT: Behaviour What-If Simulator tab]

---

### 10.8 Influence Map

**Path:** `/influence`  
**Component:** `InfluencePage.jsx` (15.9KB)

Features:
- Interactive network graph of spending patterns
- Category relationship visualization
- Node exploration for spending triggers

[SCREENSHOT: Influence Map]

---

### 10.9 Reports

**Path:** `/reports`  
**Component:** `ReportsPage.jsx` (10.3KB)

Features:
- Monthly financial summary reports
- Income/expense breakdowns
- Loan assessment history
- Export functionality

[SCREENSHOT: Reports page]

---

## 11. API Reference

### Base URL
```
http://localhost:5001/api
```

### Endpoints

| Method | Endpoint | Description | Request Body |
|--------|----------|-------------|-------------|
| `POST` | `/register` | Register new user | `{ firstName, lastName, email, password }` |
| `POST` | `/login` | Authenticate user | `{ email, password }` |
| `GET` | `/transactions` | Get all transactions | — |
| `POST` | `/transactions` | Create transaction | `{ date, desc, cat, type, amount }` |
| `POST` | `/transactions/upload` | Bulk CSV import | `{ csvContent }` |
| `DELETE` | `/transactions/:id` | Delete transaction | — |
| `GET` | `/loans` | Get loan assessments | — |
| `POST` | `/loans` | Save loan assessment | `{ amount, rate, tenure, emi, foir, maxEligible, verdict }` |
| `POST` | `/advisor` | AI financial advice | `{ prompt, history, data }` |

---

## 12. Installation & Setup

### Prerequisites
- Node.js 18+
- MongoDB Atlas account (or local MongoDB)
- Google Gemini API key (for AI Advisor)

### Steps

```bash
# 1. Clone the repository
git clone <repository-url>
cd "Project in React"

# 2. Backend setup
cd backend
npm install
# Create .env file with:
#   MONGODB_URI=mongodb+srv://<user>:<pass>@cluster0.xxx.mongodb.net/finlens
#   GEMINI_API_KEY=<your-key>
#   PORT=5001

# 3. Seed the database (optional)
node seed.js              # Base 392 transactions
node seed_subscriptions.js # 50 subscription transactions

# 4. Start backend
node server.js

# 5. Frontend setup (new terminal)
cd webpfinlens
npm install
npm run dev               # Starts Vite dev server at localhost:5174

# 6. Open browser and navigate to http://localhost:5174
```

---

## 13. Data Format

### CSV Import Format
```csv
Date,Description,Category,Type,Amount
01-03-2024,Monthly Salary,Salary,Income,75000
05-03-2024,Grocery Shopping,Food & Dining,Expense,2500
07-03-2024,Recurring Subscription: Netflix,Entertainment,Expense,649
```

### Subscription Detection Labels
To ensure 100% detection confidence, prefix subscription descriptions with:
```
Recurring Subscription: <ServiceName>
```

Examples:
- `Recurring Subscription: Netflix`
- `Recurring Subscription: Spotify`
- `Recurring Subscription: Amazon Prime`

---

## 14. Security Considerations

| Concern | Implementation |
|---------|---------------|
| Password Storage | bcryptjs with 10 salt rounds (never stored in plaintext) |
| Authentication | JWT tokens with 1-day expiry |
| Token Storage | localStorage (client-side) with auto-cleanup on 401 |
| API Protection | Axios interceptor attaches Bearer token automatically |
| CORS | Enabled for frontend-backend cross-origin communication |
| AI Key Security | Gemini API key stored in server-side .env (never exposed to client) |
| Input Validation | Mongoose schema validation + Express JSON parsing |

---

## 15. Future Enhancements

1. **Multi-User Support**: Add JWT middleware to filter transactions per authenticated user
2. **Budget Management UI**: Allow users to customize category budget thresholds from a settings page
3. **Subscription Management**: Add "Cancel Subscription" links and usage tracking
4. **Global Date Normalization**: Standardize all date storage to ISO 8601 format
5. **Persistent What-If Scenarios**: Save simulator slider states to localStorage
6. **Price Increase Detection**: Alert users when subscription amounts rise over time
7. **Mobile Responsive**: Collapse sidebar to hamburger menu on small screens
8. **Export to PDF**: Generate downloadable PDF financial reports
9. **Dark Mode Toggle**: User-preference dark/light theme switching
10. **Real-Time Notifications**: Push alerts for upcoming subscription payments

---

*Document last updated: April 2026*
