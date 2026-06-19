// frontend/src/components/TransactionModal.jsx
import React from 'react';

const STATE_LABELS = {
  q0_start:          { label: 'Start', color: '#6366f1' },
  q1_fetching:       { label: 'Fetch', color: '#06b6d4' },
  q2_normalizing:    { label: 'Normalize', color: '#8b5cf6' },
  q3_auth_analysis:  { label: 'Auth LLM', color: '#f59e0b' },
  q4_fraud_analysis: { label: 'Fraud LLM', color: '#f97316' },
  q5_deciding:       { label: 'Decision', color: '#ec4899' },
  q6_accept:         { label: 'Accept ✓', color: '#10b981' },
  q7_reject:         { label: 'Reject ✕', color: '#ef4444' },
};

const VERDICT_COLORS = {
  LEGITIMATE: '#10b981',
  SUSPICIOUS: '#f59e0b',
  FRAUDULENT: '#ef4444',
};

export default function TransactionModal({ tx, onClose }) {
  if (!tx) return null;

  const verdict       = tx.verdict;
  const verdictColor  = VERDICT_COLORS[verdict] || '#6366f1';
  const states        = tx.statesVisited || tx.states_visited || [];
  const authFlags     = tx.authenticityFlags || tx.authenticity_flags || [];
  const fraudFlags    = tx.fraudFlags || tx.fraud_flags || [];

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={{ ...styles.modalHeader, borderBottom: `2px solid ${verdictColor}22` }}>
          <div>
            <div style={{ fontSize: '12px', color: '#8892aa', marginBottom: '4px' }}>
              {tx.chain} Transaction
            </div>
            <div style={{ fontFamily: 'monospace', fontSize: '13px', color: '#94a3b8', wordBreak: 'break-all' }}>
              {tx.txHash || tx.tx_hash}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ ...styles.verdictBig, color: verdictColor, border: `1px solid ${verdictColor}44`, background: `${verdictColor}11` }}>
              {verdict}
            </span>
            <button style={styles.closeBtn} onClick={onClose}>✕</button>
          </div>
        </div>

        <div style={styles.body}>
          {/* Automata State Trace */}
          <section style={styles.section}>
            <h3 style={styles.sectionTitle}>Automata State Trace</h3>
            <div style={styles.stateTrace}>
              {states.map((s, i) => {
                const info = STATE_LABELS[s] || { label: s, color: '#6366f1' };
                return (
                  <React.Fragment key={i}>
                    <div style={{ ...styles.statePill, background: `${info.color}22`, color: info.color, border: `1px solid ${info.color}44` }}>
                      <span style={{ fontFamily: 'monospace', fontSize: '10px', opacity: 0.6 }}>{s.split('_')[0]}</span>
                      <span style={{ fontSize: '12px', fontWeight: '600' }}>{info.label}</span>
                    </div>
                    {i < states.length - 1 && <span style={styles.arrow}>→</span>}
                  </React.Fragment>
                );
              })}
            </div>
          </section>

          {/* Transaction details */}
          <section style={styles.section}>
            <h3 style={styles.sectionTitle}>Transaction Details</h3>
            <div style={styles.grid2}>
              <Field label="From" value={tx.from || tx.from_addr} mono />
              <Field label="To"   value={tx.to   || tx.to_addr}   mono />
              <Field label="Amount" value={`${parseFloat(tx.amount || 0).toFixed(6)} ${tx.chain}`} mono />
              <Field label="Block" value={tx.blockNumber || tx.block_number || 'unconfirmed'} mono />
              <Field label="Timestamp" value={tx.timestamp ? new Date(tx.timestamp).toLocaleString() : '—'} />
              <Field label="Confidence" value={`${tx.confidence ?? '—'}%`} />
            </div>
          </section>

          {/* LLM Scores */}
          <section style={styles.section}>
            <h3 style={styles.sectionTitle}>LLM Agent Scores</h3>
            <div style={styles.grid2}>
              <ScoreCard
                label="Authenticity Score"
                score={tx.authenticityScore || tx.authenticity_score}
                color="#10b981"
                flags={authFlags}
                description="Higher = more authentic-looking origin"
              />
              <ScoreCard
                label="Fraud Score"
                score={tx.fraudScore || tx.fraud_score}
                color="#ef4444"
                flags={fraudFlags}
                description="Higher = more suspicious patterns detected"
              />
            </div>
          </section>

          {/* Decision reasoning */}
          {tx.reasoning && (
            <section style={styles.section}>
              <h3 style={styles.sectionTitle}>Decision LLM Reasoning</h3>
              <div style={styles.reasoning}>{tx.reasoning}</div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, mono }) {
  return (
    <div style={{ marginBottom: '8px' }}>
      <div style={{ fontSize: '11px', color: '#4a5568', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '2px' }}>{label}</div>
      <div style={{ fontSize: '13px', color: '#e2e8f0', fontFamily: mono ? 'monospace' : 'inherit', wordBreak: 'break-all' }}>{value || '—'}</div>
    </div>
  );
}

function ScoreCard({ label, score, color, flags, description }) {
  const val = score ?? 0;
  return (
    <div style={{ background: '#141824', borderRadius: '10px', padding: '1rem' }}>
      <div style={{ fontSize: '12px', color: '#8892aa', marginBottom: '8px' }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
        <div style={{ flex: 1, height: '8px', background: '#2d3748', borderRadius: '4px', overflow: 'hidden' }}>
          <div style={{ width: `${val}%`, height: '100%', background: color, borderRadius: '4px', transition: 'width 0.5s' }} />
        </div>
        <span style={{ fontFamily: 'monospace', fontWeight: '700', color, fontSize: '16px', minWidth: '38px' }}>{Math.round(val)}</span>
      </div>
      <div style={{ fontSize: '11px', color: '#4a5568', marginBottom: '8px' }}>{description}</div>
      {flags && flags.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
          {flags.map(f => (
            <span key={f} style={{ background: `${color}22`, color, padding: '2px 7px', borderRadius: '4px', fontSize: '10px', fontWeight: '600', fontFamily: 'monospace' }}>{f}</span>
          ))}
        </div>
      )}
      {(!flags || flags.length === 0) && (
        <span style={{ fontSize: '11px', color: '#10b981' }}>No flags</span>
      )}
    </div>
  );
}

const styles = {
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' },
  modal: { background: '#1a1f2e', borderRadius: '14px', width: '100%', maxWidth: '780px', maxHeight: '90vh', overflow: 'auto', border: '1px solid #2d3748' },
  modalHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '1.25rem 1.5rem', gap: '1rem' },
  body: { padding: '1.25rem 1.5rem' },
  section: { marginBottom: '1.5rem' },
  sectionTitle: { fontSize: '12px', color: '#4a5568', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 10px', fontWeight: '600' },
  grid2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' },
  stateTrace: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' },
  statePill: { display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '6px 10px', borderRadius: '8px', lineHeight: 1.2 },
  arrow: { color: '#4a5568', fontSize: '16px' },
  verdictBig: { padding: '6px 14px', borderRadius: '8px', fontWeight: '700', fontSize: '14px', letterSpacing: '0.05em' },
  closeBtn: { background: 'transparent', border: 'none', color: '#4a5568', cursor: 'pointer', fontSize: '18px', padding: '4px', lineHeight: 1 },
  reasoning: { background: '#141824', borderRadius: '10px', padding: '1rem', fontSize: '14px', color: '#cbd5e0', lineHeight: '1.7', borderLeft: '3px solid #6366f1' },
};
