# CryptoGuard-Automata-Based-Cryptocurrency-Fraud-Detection-System
CryptoGuard is an intelligent real-time cryptocurrency fraud detection system built on the theoretical foundation of Finite Automata. The system monitors live blockchain transactions across four major cryptocurrencies and uses three specialized AI agents to analyze, evaluate, and classify each transaction as Legitimate, Suspicious, or Fraudulent.

## Overview

CryptoGuard ingests raw blockchain transactions from a cryptocurrency API and routes each one through a two-stage LLM analysis pipeline before storing a final verdict in a database.

### How it works

1. **Transaction Intake** — Raw transactions (BTC, ETH, SOL) are pulled from the crypto API and written to the processing tape.
2. **Authenticity LLM** — Validates digital signatures, wallet address formats, blockchain origin, sender identity, and cross-references known wallets. Outputs an authenticity score.
3. **Fraud Detection LLM** — Scans for velocity anomalies, blacklisted addresses, unusual amounts, abnormal timing patterns, and coin mixing/tumbling behavior. Outputs a fraud risk score.
4. **Decision LLM** — Aggregates both scores and produces a final verdict: `LEGITIMATE`, `SUSPICIOUS`, or `FRAUDULENT`, along with a confidence percentage.
5. **Database Write** — The verdict is persisted to the database and the machine enters the accept state.

## Supported Chains
- Bitcoin (BTC)
- Ethereum (ETH)
- Solana (SOL)

## Verdict Labels
| Verdict | Meaning |
|---|---|
| ✅ LEGITIMATE | Transaction cleared by both LLMs |
| ⚠️ SUSPICIOUS | Inconclusive — flagged for review |
| 🚨 FRAUDULENT | High fraud risk detected |

## Tech Stack
- LLM pipeline: Claude (Anthropic)
- Blockchain data: Crypto transaction API
- Storage: Database (verdict + metadata)
- Architecture: Turing machine state model (q₀ → qₐ)

## Status
🚧 Active development — fraud detection scoring pipeline under refinement.
