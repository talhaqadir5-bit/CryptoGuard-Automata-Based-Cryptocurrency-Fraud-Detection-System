// backend/apis/eth.js — Ethereum via Etherscan API
const axios = require('axios');

const BASE = 'https://api.etherscan.io/v2/api';
const KEY  = process.env.ETHERSCAN_API_KEY || 'YourApiKeyToken';

// Monitored address pool — swap for any high-activity address or your own list
const WATCH_ADDRESSES = [
  '0xde0B295669a9FD93d5F28D9Ec85E40f4cb697BAe', // EF multisig
  '0xBE0eB53F46cd790Cd13851d5EFf43D12404d33E8', // Binance cold wallet
];

async function fetchLatest(limit = 10) {
  const results = [];
  for (const addr of WATCH_ADDRESSES.slice(0, 2)) {
    try {
      const res = await axios.get(BASE, {
        params: {
          chainid: 1,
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
      console.error('[ETH] fetch error:', err.message);
    }
  }
  return results.slice(0, limit);
}

function normalize(raw) {
  const weiToEth = v => parseFloat(v) / 1e18;
  return {
    txHash:      raw.hash,
    chain:       'ETH',
    from:        raw.from,
    to:          raw.to || 'CONTRACT_CREATE',
    amount:      weiToEth(raw.value),
    amountUsd:   null,
    blockNumber: parseInt(raw.blockNumber),
    timestamp:   new Date(parseInt(raw.timeStamp) * 1000).toISOString(),
    rawData: {
      gas:         raw.gas,
      gasUsed:     raw.gasUsed,
      gasPrice:    raw.gasPrice,
      isError:     raw.isError,
      txreceipt:   raw.txreceipt_status,
      methodId:    raw.methodId,
      contractAddr: raw.contractAddress,
    },
  };
}

module.exports = { fetchLatest };
