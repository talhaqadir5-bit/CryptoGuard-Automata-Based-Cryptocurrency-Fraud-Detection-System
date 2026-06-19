// frontend/src/App.jsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { io } from 'socket.io-client';
import StatsCards        from './components/StatsCards';
import LiveFeed          from './components/LiveFeed';
import TransactionModal  from './components/TransactionModal';
import FraudChart        from './components/FraudChart';
import ChainBreakdown    from './components/ChainBreakdown';
import { fetchTransactions, fetchStats, fetchChart, WS_URL } from './utils/api';

const MAX_LIVE = 200; // keep last N transactions in memory

export default function App() {
  const [transactions, setTransactions] = useState([]);
  const [stats,        setStats]        = useState(null);
  const [chartData,    setChartData]    = useState([]);
  const [selected,     setSelected]     = useState(null);
  const [wsStatus,     setWsStatus]     = useState('connecting');
  const [loading,      setLoading]      = useState(true);
  const socketRef = useRef(null);

  // Load initial data from REST API
 const loadInitial = useCallback(async () => {
    try {
      const [txRes, statsRes, chartRes] = await Promise.all([
        fetchTransactions({ limit: 50 }),
        fetchStats(),
        fetchChart(),
      ]);
      setTransactions(txRes.transactions || []);
      setStats(statsRes);
      setChartData(chartRes.data || []);
    } catch (err) {
      console.error('Failed to load initial data:', err);
    } finally {
      setLoading(false);
    }

    // Keep refreshing transactions every 10 seconds
    setInterval(async () => {
      try {
        const txRes = await fetchTransactions({ limit: 50 });
        setTransactions(txRes.transactions || []);
      } catch {}
    }, 10000);
  }, []);
  // Refresh stats periodically
  const refreshStats = useCallback(async () => {
    try {
      const [statsRes, chartRes] = await Promise.all([fetchStats(), fetchChart()]);
      setStats(statsRes);
      setChartData(chartRes.data || []);
    } catch {}
  }, []);

  useEffect(() => {
    loadInitial();
    const interval = setInterval(refreshStats, 15000);
    return () => clearInterval(interval);
  }, [loadInitial, refreshStats]);

  // WebSocket connection for live updates
  useEffect(() => {
    const socket = io('http://localhost:3001', { 
  transports: ['websocket', 'polling'],
  reconnection: true,
  reconnectionAttempts: 10,
  reconnectionDelay: 2000,});
    socketRef.current = socket;

    socket.on('connect',    () => setWsStatus('live'));
    socket.on('disconnect', () => setWsStatus('disconnected'));

    socket.on('new_transaction', (tx) => {
      setTransactions(prev => [tx, ...prev].slice(0, MAX_LIVE));
      setStats(prev => {
        if (!prev) return prev;
        const updated = { ...prev, total: (parseInt(prev.total) + 1).toString() };
        if (tx.verdict === 'LEGITIMATE') updated.legitimate = (parseInt(prev.legitimate || 0) + 1).toString();
        if (tx.verdict === 'SUSPICIOUS') updated.suspicious = (parseInt(prev.suspicious || 0) + 1).toString();
        if (tx.verdict === 'FRAUDULENT') updated.fraudulent = (parseInt(prev.fraudulent || 0) + 1).toString();
        return updated;
      });
    });

    return () => socket.disconnect();
  }, []);

  const wsColor = { live: '#10b981', connecting: '#f59e0b', disconnected: '#ef4444' }[wsStatus];

  return (
    <div style={styles.app}>
      {/* Keyframe animation for pulsing dot */}
      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        tr:hover { background: #ffffff06 !important; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: #141824; }
        ::-webkit-scrollbar-thumb { background: #2d3748; border-radius: 3px; }
      `}</style>

      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerLeft}>
          <div style={styles.logo}>
            <span style={styles.logoIcon}>⬡</span>
            <div>
              <div style={styles.logoTitle}>CryptoGuard</div>
              <div style={styles.logoSub}>Automata-Based Fraud Detection</div>
            </div>
          </div>
        </div>
        <div style={styles.headerRight}>
          <div style={styles.wsIndicator}>
            <div style={{ ...styles.wsDot, background: wsColor, boxShadow: `0 0 6px ${wsColor}` }} />
            <span style={{ color: wsColor, fontSize: '12px', fontWeight: '600' }}>
              {wsStatus === 'live' ? 'Live' : wsStatus === 'connecting' ? 'Connecting…' : 'Offline'}
            </span>
          </div>
          <div style={styles.headerBadge}>3 LLM Agents Active</div>
        </div>
      </header>

      {/* Main content */}
      <main style={styles.main}>
        {loading ? (
          <div style={styles.loadingWrap}>
            <div style={styles.loadingText}>Initializing fraud detection system…</div>
          </div>
        ) : (
          <>
            {/* Stats row */}
            <StatsCards stats={stats} />

            {/* Charts row */}
            <div style={styles.chartsRow}>
              <div style={{ flex: 2 }}>
                <FraudChart data={chartData} />
              </div>
              <div style={{ flex: 1 }}>
                <ChainBreakdown stats={stats} />
              </div>
            </div>

            {/* Automata pipeline visualization */}
            <div style={styles.pipelineWrap}>
              <div style={styles.pipelineTitle}>Automata Pipeline</div>
              <div style={styles.pipeline}>
                {[
                  { q: 'q0', label: 'Start',      color: '#6366f1' },
                  { q: 'q1', label: 'Fetch API',  color: '#06b6d4' },
                  { q: 'q2', label: 'Normalize',  color: '#8b5cf6' },
                  { q: 'q3', label: 'Auth LLM',   color: '#f59e0b', parallel: true },
                  { q: 'q4', label: 'Fraud LLM',  color: '#f97316', parallel: true },
                  { q: 'q5', label: 'Decision',   color: '#ec4899' },
                  { q: 'q6', label: 'Accept',     color: '#10b981' },
                  { q: 'q7', label: 'Reject',     color: '#ef4444' },
                ].map((s, i, arr) => (
                  <React.Fragment key={s.q}>
                    <div style={{ ...styles.stateBox, borderColor: s.color, color: s.color }}>
                      <div style={{ fontSize: '10px', opacity: 0.6, fontFamily: 'monospace' }}>{s.q}</div>
                      <div style={{ fontSize: '12px', fontWeight: '600' }}>{s.label}</div>
                      {s.parallel && <div style={{ fontSize: '9px', opacity: 0.5 }}>‖ parallel</div>}
                    </div>
                    {i < arr.length - 1 && (
                      <div style={styles.pipelineArrow}>→</div>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* Live feed */}
            <LiveFeed transactions={transactions} onSelect={setSelected} />
          </>
        )}
      </main>

      {/* Modal */}
      {selected && <TransactionModal tx={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

const styles = {
  app: { minHeight: '100vh', background: '#0f1320', fontFamily: "'Inter', 'Segoe UI', sans-serif", color: '#e2e8f0' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.5rem', background: '#141824', borderBottom: '1px solid #1e2535', position: 'sticky', top: 0, zIndex: 100 },
  headerLeft: { display: 'flex', alignItems: 'center' },
  logo: { display: 'flex', alignItems: 'center', gap: '12px' },
  logoIcon: { fontSize: '28px', color: '#6366f1', filter: 'drop-shadow(0 0 8px #6366f144)' },
  logoTitle: { fontSize: '18px', fontWeight: '700', color: '#f0f0f5', letterSpacing: '-0.02em' },
  logoSub: { fontSize: '11px', color: '#4a5568', marginTop: '1px' },
  headerRight: { display: 'flex', alignItems: 'center', gap: '12px' },
  wsIndicator: { display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', background: '#1a1f2e', borderRadius: '20px', border: '1px solid #2d3748' },
  wsDot: { width: '7px', height: '7px', borderRadius: '50%' },
  headerBadge: { padding: '6px 12px', background: '#6366f122', color: '#818cf8', borderRadius: '20px', fontSize: '12px', fontWeight: '500', border: '1px solid #6366f133' },
  main: { padding: '1.5rem', maxWidth: '1400px', margin: '0 auto' },
  chartsRow: { display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' },
  loadingWrap: { display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' },
  loadingText: { color: '#4a5568', fontSize: '14px' },
  pipelineWrap: { background: '#1a1f2e', borderRadius: '12px', padding: '1rem 1.25rem', marginBottom: '1.5rem' },
  pipelineTitle: { fontSize: '12px', color: '#4a5568', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '10px', fontWeight: '600' },
  pipeline: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px' },
  stateBox: { padding: '6px 10px', borderRadius: '8px', border: '1px solid', display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: '64px', textAlign: 'center' },
  pipelineArrow: { color: '#2d3748', fontSize: '16px', padding: '0 2px' },
};
