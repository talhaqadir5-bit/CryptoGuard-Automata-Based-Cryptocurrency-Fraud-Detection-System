// frontend/src/components/ChainBreakdown.jsx
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const CHAIN_COLORS = { BTC: '#f97316', ETH: '#818cf8', SOL: '#a78bfa', BNB: '#eab308' };

export default function ChainBreakdown({ stats }) {
  if (!stats) return null;

  const data = [
    { chain: 'BTC', count: parseInt(stats.btc_count || 0) },
    { chain: 'ETH', count: parseInt(stats.eth_count || 0) },
    { chain: 'SOL', count: parseInt(stats.sol_count || 0) },
    { chain: 'BNB', count: parseInt(stats.bnb_count || 0) },
  ];

  return (
    <div style={styles.wrap}>
      <h2 style={styles.title}>Transactions by Chain</h2>
      <ResponsiveContainer width="100%" height={160}>
        <BarChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
          <XAxis dataKey="chain" tick={{ fill: '#8892aa', fontSize: 12, fontWeight: 600 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: '#4a5568', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
          <Tooltip
            contentStyle={{ background: '#1a1f2e', border: '1px solid #2d3748', borderRadius: '8px', fontSize: '12px' }}
            cursor={{ fill: '#ffffff08' }}
          />
          <Bar dataKey="count" radius={[6, 6, 0, 0]}>
            {data.map(entry => (
              <Cell key={entry.chain} fill={CHAIN_COLORS[entry.chain]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const styles = {
  wrap: { background: '#1a1f2e', borderRadius: '12px', padding: '1.25rem' },
  title: { margin: '0 0 1rem', fontSize: '15px', fontWeight: '600', color: '#e2e8f0' },
};
