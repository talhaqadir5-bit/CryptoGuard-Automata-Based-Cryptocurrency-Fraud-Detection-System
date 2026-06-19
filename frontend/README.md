# CryptoGuard — Automata-Based Crypto Fraud Detection

A finite automata system that analyzes live cryptocurrency transactions across 4 blockchains using 3 LLM agents in a defined state machine pipeline.

## Architecture

```
                    ┌─────────────────────────────────────┐
                    │         CRYPTO API LAYER             │
                    │  BTC  │  ETH  │  SOL  │  BNB        │
                    └──────────────┬──────────────────────┘
                                   │
                            ┌──────▼──────┐
                            │  q0  START  │
                            └──────┬──────┘
                                   │ transaction_received
                            ┌──────▼──────┐
                            │ q1 FETCHING │
                            └──────┬──────┘
                                   │ data_normalized
                           ┌───────▼────────┐
                           │ q2 NORMALIZING  │
                           └───────┬─────────┘
                          ┌────────┘────────┐
               ┌──────────▼──────┐  ┌───────▼──────────┐
               │ q3 AUTH LLM     │  │ q4 FRAUD LLM     │  ← NFA (parallel)
               │ Authenticity    │  │ Pattern detection │
               └──────────┬──────┘  └───────┬──────────┘
                          └────────┬─────────┘
                           ┌───────▼─────────┐
                           │  q5 DECISION LLM │
                           └───────┬──────────┘
                      ┌────────────┴────────────┐
               ┌──────▼──────┐          ┌───────▼──────┐
               │  q6 ACCEPT  │          │  q7 REJECT   │
               └──────┬──────┘          └───────┬──────┘
                      └────────────┬─────────────┘
                             ┌─────▼──────┐
                             │  DATABASE  │
                             └────────────┘
```

## Quick Start

### 1. Prerequisites
- Node.js 18+
- PostgreSQL 14+
- Anthropic API key (get at console.anthropic.com)

### 2. Database setup
```bash
createdb crypto_fraud
psql crypto_fraud -f backend/db/schema.sql
```

### 3. Backend setup
```bash
cd backend
cp .env.example .env
# Edit .env — add your ANTHROPIC_API_KEY, ETHERSCAN_API_KEY, BSCSCAN_API_KEY
npm install
npm start
```

### 4. Frontend setup
```bash
cd frontend
npm install
npm start
# Opens at http://localhost:3000
```

## API Keys Needed

| Service | URL | Cost |
|---------|-----|------|
| Anthropic | console.anthropic.com | Pay-per-use |
| Etherscan | etherscan.io/apis | Free tier available |
| BSCScan | bscscan.com/apis | Free tier available |
| Solana RPC | Mainnet beta is free | Free |
| Bitcoin | blockchain.info/api | Free, no key needed |

## Project Structure

```
crypto-fraud-detector/
├── backend/
│   ├── apis/
│   │   ├── btc.js          # Bitcoin (Blockchain.info)
│   │   ├── eth.js          # Ethereum (Etherscan)
│   │   ├── sol.js          # Solana (public RPC)
│   │   └── bnb.js          # BNB Chain (BSCScan)
│   ├── agents/
│   │   ├── authenticity.js # q3 — Authenticity LLM
│   │   ├── fraud.js        # q4 — Fraud Detection LLM
│   │   └── decision.js     # q5 — Decision LLM
│   ├── db/
│   │   ├── schema.sql      # PostgreSQL schema
│   │   └── index.js        # Query helpers
│   ├── routes/
│   │   └── api.js          # REST endpoints
│   ├── automata.js         # State machine orchestrator
│   ├── server.js           # Express + Socket.IO + polling
│   └── .env.example
│
└── frontend/
    └── src/
        ├── components/
        │   ├── StatsCards.jsx          # KPI overview
        │   ├── LiveFeed.jsx            # Real-time transaction table
        │   ├── TransactionModal.jsx    # Detail view + state trace
        │   ├── FraudChart.jsx          # 24h area chart
        │   └── ChainBreakdown.jsx      # Per-chain bar chart
        ├── utils/api.js
        └── App.jsx                     # Root with WebSocket
```

## Automata States

| State | ID | Description |
|-------|----|-------------|
| Start | q0 | Idle, waiting for input |
| Fetching | q1 | Pulling from crypto API |
| Normalizing | q2 | Mapping to standard schema |
| Auth Analysis | q3 | Authenticity LLM running |
| Fraud Analysis | q4 | Fraud LLM running (parallel with q3 — NFA) |
| Deciding | q5 | Decision LLM synthesizing both |
| Accept | q6 | Transaction stored as legitimate/suspicious |
| Reject | q7 | Transaction flagged as fraudulent |

## REST API

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/transactions` | GET | Paginated transactions (filter: `chain`, `verdict`) |
| `/api/stats` | GET | Dashboard summary statistics |
| `/api/chart` | GET | Hourly breakdown for last 24h |
| `/api/analyze` | POST | Manually submit a transaction |
| `/health` | GET | Server health check |

## WebSocket Events

Connect to `ws://localhost:3001` — the server emits `new_transaction` whenever a verdict is reached.
