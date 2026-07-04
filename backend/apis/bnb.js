// backend/apis/bnb.js — BNB Smart Chain via BSCScan API
const axios = require('axios');

const BASE = 'https://api.etherscan.io/v2/api';
const KEY  = process.env.ETHERSCAN_API_KEY || 'YourApiKeyToken';

const WATCH_ADDRESSES = [
  '0x8894E0a0c962CB723c1976a4421c95949bE2D4E3', // Binance BSC Hot Wallet
];

async function fetchLatest(limit = 10) {
  const results = [];
  for (const addr of WATCH_ADDRESSES) {
    try {
      const res = await axios.get(BASE, {
        params: {
          chainid: 56,
          module: 'account',
          action: 'txlist',
          address: addr,
          startblock: 0,
          endblock: 99999999,
          page: 1,
          offset: limit,
          sort: 'desc',
          apikey: KEY,
        },
        timeout: 10000,
      });
      if (res.data.status === '1') {
        res.data.result.forEach(tx => results.push(normalize(tx)));
      }
    } catch (err) {
      console.error('[BNB] fetch error:', err.message);
    }
  }
  return results.slice(0, limit);
}

function normalize(raw) {
  const weiToBnb = v => parseFloat(v) / 1e18;
  return {
    txHash:      raw.hash,
    chain:       'BNB',
    from:        raw.from,
    to:          raw.to || 'CONTRACT_CREATE',
    amount:      weiToBnb(raw.value),
    amountUsd:   null,
    blockNumber: parseInt(raw.blockNumber),
    timestamp:   new Date(parseInt(raw.timeStamp) * 1000).toISOString(),
    rawData: {
      gas:          raw.gas,
      gasUsed:      raw.gasUsed,
      gasPrice:     raw.gasPrice,
      isError:      raw.isError,
      methodId:     raw.methodId,
      contractAddr: raw.contractAddress,
      txFee:        (parseFloat(raw.gasUsed) * parseFloat(raw.gasPrice) / 1e18).toFixed(6),
    },
  };
}

module.exports = { fetchLatest };
