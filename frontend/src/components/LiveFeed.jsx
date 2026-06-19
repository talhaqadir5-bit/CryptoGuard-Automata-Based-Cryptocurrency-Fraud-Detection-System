// frontend/src/components/LiveFeed.jsx
import React, { useState } from 'react';

const VERDICT_COLORS = {
  LEGITIMATE: { bg: '#064e3b', text: '#34d399', dot: '#10b981' },
  SUSPICIOUS:  { bg: '#451a03', text: '#fbbf24', dot: '#f59e0b' },
  FRAUDULENT:  { bg: '#450a0a', text: '#f87171', dot: '#ef4444' },
};

const CHAIN_COLORS = {
  BTC: '#f97316',
  ETH: '#818cf8',
  SOL: '#a78bfa',
  BNB: '#eab308',
};

function truncate(str, len = 12) {
  if (!str || str.length <= len) return str;
  return str.slice(0, 6) + '…' + str.slice(-4);
}

function formatAmount(amount, chain) {
  if (amount == null) return '—';
  return `${parseFloat(amount).toFixed(4)} ${chain}`;
}

export default function LiveFeed({ transactions, onSelect }) {
  const [filter, setFilter] = useState('ALL');

  const filtered = filter === 'ALL'
    ? transactions
    : transactions.filter(t => t.verdict === filter);

  return (
    <div style={styles.wrap}>
      <div style={styles.header}>
        <h2 style={styles.title}>
          <span style={styles.dot} />
          Live Transaction Feed
        </h2>
        <div style={styles.filters}>
          {['ALL', 'LEGITIMATE', 'SUSPICIOUS', 'FRAUDULENT'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              style={{
                ...styles.filterBtn,
                background: filter === f ? '#6366f1' : 'transparent',
                color: filter === f ? '#fff' : '#8892aa',
              }}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div style={styles.tableWrap}>
        <table style={styles.table}>
          <thead>
            <tr>
              {['Chain', 'Tx Hash', 'From', 'To', 'Amount', 'Auth', 'Fraud', 'Verdict', 'Conf.'].map(h => (
                <th key={h} style={styles.th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={9} style={{ ...styles.td, textAlign: 'center', color: '#8892aa', padding: '2rem' }}>
                  No transactions yet — waiting for live data…
                </td>
              </tr>
            )}
            {filtered.map(tx => {
              const vc = VERDICT_COLORS[tx.verdict] || VERDICT_COLORS.SUSPICIOUS;
              return (
                <tr
                  key={tx.txHash || tx.tx_hash}
                  style={styles.row}
                  onClick={() => onSelect(tx)}
                >
                  <td style={styles.td}>
                    <span style={{ ...styles.chainBadge, color: CHAIN_COLORS[tx.chain] || '#fff' }}>
                      {tx.chain}
                    </span>
                  </td>
                  <td style={{ ...styles.td, fontFamily: 'monospace', fontSize: '12px', color: '#94a3b8' }}>
                    {truncate(tx.txHash || tx.tx_hash, 16)}
                  </td>
                  <td style={{ ...styles.td, fontFamily: 'monospace', fontSize: '12px', color: '#94a3b8' }}>
                    {truncate(tx.from || tx.from_addr)}
                  </td>
                  <td style={{ ...styles.td, fontFamily: 'monospace', fontSize: '12px', color: '#94a3b8' }}>
                    {truncate(tx.to || tx.to_addr)}
                  </td>
                  <td style={{ ...styles.td, fontFamily: 'monospace', fontSize: '12px', color: '#e2e8f0' }}>
                    {formatAmount(tx.amount, tx.chain)}
                  </td>
                  <td style={styles.td}>
                    <ScoreBar value={tx.authenticityScore || tx.authenticity_score} color="#10b981" />
                  </td>
                  <td style={styles.td}>
                    <ScoreBar value={tx.fraudScore || tx.fraud_score} color="#ef4444" />
                  </td>
                  <td style={styles.td}>
                    <span style={{ ...styles.verdictBadge, background: vc.bg, color: vc.text }}>
                      <span style={{ ...styles.verdictDot, background: vc.dot }} />
                      {tx.verdict}
                    </span>
                  </td>
                  <td style={{ ...styles.td, fontFamily: 'monospace', fontSize: '12px', color: '#94a3b8' }}>
                    {tx.confidence ?? '—'}%
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ScoreBar({ value, color }) {
  if (value == null) return <span style={{ color: '#4a5568' }}>—</span>;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
      <div style={{ width: '50px', height: '6px', background: '#2d3748', borderRadius: '3px', overflow: 'hidden' }}>
        <div style={{ width: `${value}%`, height: '100%', background: color, borderRadius: '3px' }} />
      </div>
      <span style={{ fontSize: '11px', color: '#94a3b8', fontFamily: 'monospace' }}>{Math.round(value)}</span>
    </div>
  );
}

const styles = {
  wrap: { background: '#1a1f2e', borderRadius: '12px', overflow: 'hidden', marginBottom: '1.5rem' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.25rem', borderBottom: '1px solid #2d3748' },
  title: { margin: 0, fontSize: '15px', fontWeight: '600', color: '#e2e8f0', display: 'flex', alignItems: 'center', gap: '8px' },
  dot: { width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 6px #10b981', display: 'inline-block', animation: 'pulse 2s infinite' },
  filters: { display: 'flex', gap: '4px' },
  filterBtn: { padding: '4px 10px', borderRadius: '6px', border: 'none', cursor: 'pointer', fontSize: '11px', fontWeight: '500', transition: 'all 0.15s' },
  tableWrap: { overflowX: 'auto' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: '13px' },
  th: { padding: '10px 12px', textAlign: 'left', color: '#4a5568', fontSize: '11px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.06em', background: '#141824', borderBottom: '1px solid #2d3748' },
  td: { padding: '10px 12px', borderBottom: '1px solid #1e2535', color: '#cbd5e0', verticalAlign: 'middle' },
  row: { cursor: 'pointer', transition: 'background 0.1s' },
  chainBadge: { fontWeight: '700', fontSize: '12px', letterSpacing: '0.05em' },
  verdictBadge: { display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '3px 8px', borderRadius: '20px', fontSize: '11px', fontWeight: '600', letterSpacing: '0.03em' },
  verdictDot: { width: '6px', height: '6px', borderRadius: '50%' },
};
