// backend/apis/sol.js — Solana via public RPC
const axios = require('axios');

const RPC = process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';

// A high-activity Solana wallet to monitor (Jupiter aggregator program)
const WATCH_ADDRESS = 'JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4';

async function fetchLatest(limit = 10) {
  try {
    // Step 1: Get recent signatures
    const sigRes = await axios.post(RPC, {
      jsonrpc: '2.0',
      id: 1,
      method: 'getSignaturesForAddress',
      params: [WATCH_ADDRESS, { limit }],
    }, { timeout: 10000 });

    const sigs = sigRes.data?.result || [];
    const results = [];

    // Step 2: Fetch each transaction (batch of 3 to avoid rate limits)
    for (const sig of sigs.slice(0, 3)) {
      try {
        const txRes = await axios.post(RPC, {
          jsonrpc: '2.0',
          id: 2,
          method: 'getTransaction',
          params: [sig.signature, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 0 }],
        }, { timeout: 8000 });

        const tx = txRes.data?.result;
        if (tx) results.push(normalize(tx, sig.signature));
      } catch { /* skip individual tx fetch errors */ }
    }

    return results;
  } catch (err) {
    console.error('[SOL] fetch error:', err.message);
    return [];
  }
}

function normalize(raw, signature) {
  const meta      = raw.meta || {};
  const msg       = raw.transaction?.message || {};
  const accounts  = msg.accountKeys || [];
  const from      = accounts[0]?.pubkey || 'UNKNOWN';
  const to        = accounts[1]?.pubkey || 'UNKNOWN';

  // Estimate SOL transferred from pre/post balances
  const preBalances  = meta.preBalances  || [];
  const postBalances = meta.postBalances || [];
  const lamports     = Math.abs((postBalances[1] || 0) - (preBalances[1] || 0));
  const solAmount    = lamports / 1e9;

  return {
    txHash:      signature,
    chain:       'SOL',
    from,
    to,
    amount:      solAmount,
    amountUsd:   null,
    blockNumber: raw.slot,
    timestamp:   raw.blockTime
      ? new Date(raw.blockTime * 1000).toISOString()
      : new Date().toISOString(),
    rawData: {
      fee:              meta.fee,
      innerInstructions: (meta.innerInstructions || []).length,
      logMessages:      (meta.logMessages || []).slice(0, 3),
      err:              meta.err,
    },
  };
}

module.exports = { fetchLatest };
