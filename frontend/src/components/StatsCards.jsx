// frontend/src/components/StatsCards.jsx
import React from 'react';

const CARDS = [
  { key: 'total',         label: 'Total Analyzed',   color: '#6366f1', icon: '⬡' },
  { key: 'legitimate',    label: 'Legitimate',        color: '#10b981', icon: '✓' },
  { key: 'suspicious',    label: 'Suspicious',        color: '#f59e0b', icon: '⚠' },
  { key: 'fraudulent',    label: 'Fraudulent',        color: '#ef4444', icon: '✕' },
];

export default function StatsCards({ stats }) {
  if (!stats) return null;

  return (
    <div style={styles.grid}>
      {CARDS.map(card => (
        <div key={card.key} style={{ ...styles.card, borderTop: `3px solid ${card.color}` }}>
          <div style={{ ...styles.icon, color: card.color }}>{card.icon}</div>
          <div style={styles.value}>{stats[card.key] ?? '—'}</div>
          <div style={styles.label}>{card.label}</div>
        </div>
      ))}

      <div style={{ ...styles.card, borderTop: '3px solid #8b5cf6' }}>
        <div style={{ ...styles.icon, color: '#8b5cf6' }}>⊕</div>
        <div style={styles.value}>{stats.fraud_rate_pct ?? '—'}%</div>
        <div style={styles.label}>Fraud Rate</div>
      </div>

      <div style={{ ...styles.card, borderTop: '3px solid #06b6d4' }}>
        <div style={{ ...styles.icon, color: '#06b6d4' }}>◎</div>
        <div style={styles.value}>{stats.avg_confidence ?? '—'}%</div>
        <div style={styles.label}>Avg Confidence</div>
      </div>
    </div>
  );
}

const styles = {
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: '1rem',
    marginBottom: '1.5rem',
  },
  card: {
    background: '#1a1f2e',
    borderRadius: '10px',
    padding: '1.25rem 1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  icon: { fontSize: '20px', marginBottom: '4px' },
  value: { fontSize: '28px', fontWeight: '700', color: '#f0f0f5', fontFamily: 'monospace' },
  label: { fontSize: '12px', color: '#8892aa', textTransform: 'uppercase', letterSpacing: '0.05em' },
};
