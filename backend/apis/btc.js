// backend/apis/btc.js — Bitcoin via Blockchain.info mempool API
const axios = require('axios');

const BASE = 'https://blockchain.info';

async function fetchLatest(limit = 10) {
  try {
    const res = await axios.get(`${BASE}/unconfirmed-transactions?format=json`, {
      timeout: 10000,
    });
    const txs = (res.data.txs || []).slice(0, limit);
    return txs.map(normalize);
  } catch (err) {
    console.error('[BTC] fetch error:', err.message);
    return [];
  }
}

function normalize(raw) {
  const inputs  = raw.inputs  || [];
  const outputs = raw.out    || [];
  const from = inputs[0]?.prev_out?.addr || 'UNKNOWN';
  const to   = outputs[0]?.addr          || 'UNKNOWN';
  const satoshis = outputs.reduce((s, o) => s + (o.value || 0), 0);
  const btcAmount = satoshis / 1e8;

  return {
    txHash:      raw.hash,
    chain:       'BTC',
    from,
    to,
    amount:      btcAmount,
    amountUsd:   null,           // enrich with a price feed if needed
    blockNumber: null,           // unconfirmed — no block yet
    timestamp:   raw.time ? new Date(raw.time * 1000).toISOString() : new Date().toISOString(),
    rawData:     {
      inputCount:  inputs.length,
      outputCount: outputs.length,
      size:        raw.size,
      weight:      raw.weight,
      relayedBy:   raw.relayed_by,
    },
  };
}

module.exports = { fetchLatest };
