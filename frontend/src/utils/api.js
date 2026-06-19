
const BASE = 'http://localhost:3001';

export async function fetchTransactions(params = {}) {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`${BASE}/api/transactions?${qs}`);
  if (!res.ok) throw new Error('Failed to fetch transactions');
  return res.json();
}

export async function fetchStats() {
  const res = await fetch(`${BASE}/api/stats`);
  if (!res.ok) throw new Error('Failed to fetch stats');
  return res.json();
}

export async function fetchChart() {
  const res = await fetch(`${BASE}/api/chart`);
  if (!res.ok) throw new Error('Failed to fetch chart data');
  return res.json();
}

export const WS_URL = 'http://localhost:3001';