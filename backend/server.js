// backend/server.js
require('dotenv').config();
const express    = require('express');
const cors       = require('cors');
const http       = require('http');
const { Server } = require('socket.io');

const apiRoutes  = require('./routes/api');
const automata   = require('./automata');

// Crypto API fetchers
const btcApi = require('./apis/btc');
const ethApi = require('./apis/eth');
const solApi = require('./apis/sol');
const bnbApi = require('./apis/bnb');

const app    = express();
const server = http.createServer(app);
const io     = new Server(server, { cors: { origin: '*' } });

app.use(cors());
app.use(express.json());
app.use('/api', apiRoutes);

app.get('/health', (_, res) => res.json({ status: 'ok', ts: new Date() }));

// ─── WebSocket connection ────────────────────────────────────────────────────
io.on('connection', socket => {
  console.log('[WS] Client connected:', socket.id);
  socket.on('disconnect', () => console.log('[WS] Client disconnected:', socket.id));
});

// ─── Polling loop ────────────────────────────────────────────────────────────
const POLL_INTERVAL_MS = parseInt(process.env.POLL_INTERVAL_MS || '30000'); // 30s default

async function pollAndAnalyze() {
  console.log('[Poll] Fetching transactions from all chains...');

  const fetchers = [
    { name: 'BTC', fn: () => btcApi.fetchLatest(5) },
    { name: 'ETH', fn: () => ethApi.fetchLatest(5) },
    { name: 'SOL', fn: () => solApi.fetchLatest(3) },
    { name: 'BNB', fn: () => bnbApi.fetchLatest(5) },
  ];

  for (const { name, fn } of fetchers) {
    try {
      const txs = await fn();
      console.log(`[Poll] ${name}: ${txs.length} transactions fetched`);

      for (const tx of txs) {
        try {
          const result = await automata.process(tx);
          if (result) {
            // Broadcast new verdict to all connected dashboard clients
            io.emit('new_transaction', {
              txHash:             result.txHash,
              chain:              result.chain,
              from:               result.from,
              to:                 result.to,
              amount:             result.amount,
              verdict:            result.verdict,
              confidence:         result.confidence,
              authenticityScore:  result.authenticityScore,
              fraudScore:         result.fraudScore,
              reasoning:          result.reasoning,
              statesVisited:      result.statesVisited,
              timestamp:          result.timestamp,
              createdAt:          new Date().toISOString(),
            });
          }
        } catch (err) {
          console.error(`[Poll] Error analyzing tx ${tx.txHash?.slice(0,12)}:`, err.message);
        }

        // Brief pause between LLM calls to respect rate limits
        await new Promise(r => setTimeout(r, 1500));
      }
    } catch (err) {
       console.error(`[Poll] Error analyzing tx ${tx.txHash?.slice(0,12)}:`, err.message, err.stack);    }
  }
}

// Start polling after server starts
const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`\n🚀 Crypto Fraud Detector running on port ${PORT}`);
  console.log(`📡 Polling every ${POLL_INTERVAL_MS / 1000}s\n`);

  // Initial poll immediately, then on interval
  pollAndAnalyze().catch(console.error);
  setInterval(() => pollAndAnalyze().catch(console.error), POLL_INTERVAL_MS);
});

module.exports = { app, io };
