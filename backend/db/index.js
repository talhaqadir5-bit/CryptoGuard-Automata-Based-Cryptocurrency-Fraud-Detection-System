// backend/db/index.js
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://localhost:5432/crypto_fraud',
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

const db = {
  async insert(tx) {
    const q = `
      INSERT INTO transactions
        (tx_hash, chain, from_addr, to_addr, amount, amount_usd, block_number,
         timestamp, authenticity_score, authenticity_flags, fraud_score, fraud_flags,
         verdict, confidence, reasoning, states_visited, raw_data)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
      ON CONFLICT (tx_hash) DO NOTHING
      RETURNING id`;
    const values = [
      tx.txHash, tx.chain, tx.from, tx.to, tx.amount, tx.amountUsd,
      tx.blockNumber, tx.timestamp,
      tx.authenticityScore, JSON.stringify(tx.authenticityFlags),
      tx.fraudScore, JSON.stringify(tx.fraudFlags),
      tx.verdict, tx.confidence, tx.reasoning,
      JSON.stringify(tx.statesVisited), JSON.stringify(tx.rawData),
    ];
    const result = await pool.query(q, values);
    return result.rows[0];
  },

  async list({ limit = 50, offset = 0, chain, verdict } = {}) {
    let where = [];
    let vals = [];
    let i = 1;
    if (chain)   { where.push(`chain = $${i++}`);   vals.push(chain); }
    if (verdict) { where.push(`verdict = $${i++}`); vals.push(verdict); }
    const whereClause = where.length ? 'WHERE ' + where.join(' AND ') : '';
    vals.push(limit, offset);
    const q = `
      SELECT * FROM transactions ${whereClause}
      ORDER BY created_at DESC
      LIMIT $${i++} OFFSET $${i}`;
    const result = await pool.query(q, vals);
    return result.rows;
  },

  async stats() {
    const result = await pool.query('SELECT * FROM transaction_stats');
    return result.rows[0];
  },

  async hourlyChart() {
    const q = `
      SELECT
        date_trunc('hour', created_at) AS hour,
        COUNT(*) FILTER (WHERE verdict='LEGITIMATE')  AS legitimate,
        COUNT(*) FILTER (WHERE verdict='SUSPICIOUS')  AS suspicious,
        COUNT(*) FILTER (WHERE verdict='FRAUDULENT')  AS fraudulent
      FROM transactions
      WHERE created_at > NOW() - INTERVAL '24 hours'
      GROUP BY 1 ORDER BY 1`;
    const result = await pool.query(q);
    return result.rows;
  },

  async exists(txHash) {
    const result = await pool.query('SELECT 1 FROM transactions WHERE tx_hash=$1', [txHash]);
    return result.rowCount > 0;
  },
};

module.exports = db;
