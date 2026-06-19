// backend/routes/api.js
const express  = require('express');
const router   = express.Router();
const db       = require('../db');
const automata = require('../automata');

// GET /api/transactions — paginated list with filters
router.get('/transactions', async (req, res) => {
  try {
    const { chain, verdict, limit = 50, offset = 0 } = req.query;
    const rows = await db.list({
      chain:   chain   || null,
      verdict: verdict || null,
      limit:   parseInt(limit),
      offset:  parseInt(offset),
    });
    res.json({ transactions: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/stats — dashboard summary stats
router.get('/stats', async (req, res) => {
  try {
    const stats = await db.stats();
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/chart — hourly breakdown for last 24h
router.get('/chart', async (req, res) => {
  try {
    const rows = await db.hourlyChart();
    res.json({ data: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/analyze — manually submit a transaction for analysis
router.post('/analyze', async (req, res) => {
  try {
    const tx = req.body;
    if (!tx.txHash || !tx.chain) {
      return res.status(400).json({ error: 'txHash and chain are required' });
    }
    const result = await automata.process(tx);
    if (!result) return res.status(409).json({ error: 'Transaction already analyzed' });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
