-- Crypto Fraud Detection System — Database Schema

CREATE TABLE IF NOT EXISTS transactions (
  id              SERIAL PRIMARY KEY,
  tx_hash         VARCHAR(128) UNIQUE NOT NULL,
  chain           VARCHAR(20)  NOT NULL,  -- BTC | ETH | SOL | BNB
  from_addr       TEXT,
  to_addr         TEXT,
  amount          NUMERIC(30, 10),
  amount_usd      NUMERIC(20, 4),
  block_number    BIGINT,
  timestamp       TIMESTAMPTZ,

  -- LLM analysis results
  authenticity_score   NUMERIC(5,2),  -- 0-100
  authenticity_flags   JSONB DEFAULT '[]',
  fraud_score          NUMERIC(5,2),  -- 0-100 (higher = more suspicious)
  fraud_flags          JSONB DEFAULT '[]',

  -- Final decision
  verdict         VARCHAR(20) CHECK (verdict IN ('LEGITIMATE','SUSPICIOUS','FRAUDULENT')),
  confidence      NUMERIC(5,2),
  reasoning       TEXT,

  -- Automata state trace
  states_visited  JSONB DEFAULT '[]',

  raw_data        JSONB,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tx_chain   ON transactions(chain);
CREATE INDEX IF NOT EXISTS idx_tx_verdict ON transactions(verdict);
CREATE INDEX IF NOT EXISTS idx_tx_created ON transactions(created_at DESC);

-- Stats summary view
CREATE OR REPLACE VIEW transaction_stats AS
SELECT
  COUNT(*)                                          AS total,
  COUNT(*) FILTER (WHERE verdict = 'LEGITIMATE')   AS legitimate,
  COUNT(*) FILTER (WHERE verdict = 'SUSPICIOUS')   AS suspicious,
  COUNT(*) FILTER (WHERE verdict = 'FRAUDULENT')   AS fraudulent,
  ROUND(AVG(confidence)::numeric, 2)               AS avg_confidence,
  ROUND(
    100.0 * COUNT(*) FILTER (WHERE verdict = 'FRAUDULENT') / NULLIF(COUNT(*),0), 2
  )                                                AS fraud_rate_pct,
  COUNT(*) FILTER (WHERE chain = 'BTC')            AS btc_count,
  COUNT(*) FILTER (WHERE chain = 'ETH')            AS eth_count,
  COUNT(*) FILTER (WHERE chain = 'SOL')            AS sol_count,
  COUNT(*) FILTER (WHERE chain = 'BNB')            AS bnb_count
FROM transactions;
