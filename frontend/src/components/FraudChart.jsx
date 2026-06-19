// frontend/src/components/FraudChart.jsx
import React from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';

export default function FraudChart({ data }) {
  const formatted = (data || []).map(row => ({
    hour: new Date(row.hour).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    Legitimate: parseInt(row.legitimate || 0),
    Suspicious: parseInt(row.suspicious || 0),
    Fraudulent: parseInt(row.fraudulent || 0),
  }));

  return (
    <div style={styles.wrap}>
      <h2 style={styles.title}>24-Hour Detection Timeline</h2>
      {formatted.length === 0 ? (
        <div style={styles.empty}>No data yet — transactions will appear here once analyzed</div>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={formatted} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="gLegit"  x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#10b981" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gSusp"   x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#f59e0b" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gFraud"  x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#ef4444" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#2d3748" />
            <XAxis dataKey="hour" tick={{ fill: '#4a5568', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: '#4a5568', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
            <Tooltip
              contentStyle={{ background: '#1a1f2e', border: '1px solid #2d3748', borderRadius: '8px', fontSize: '12px' }}
              labelStyle={{ color: '#94a3b8' }}
            />
            <Legend wrapperStyle={{ fontSize: '12px', color: '#8892aa', paddingTop: '8px' }} />
            <Area type="monotone" dataKey="Legitimate" stroke="#10b981" fill="url(#gLegit)" strokeWidth={2} />
            <Area type="monotone" dataKey="Suspicious"  stroke="#f59e0b" fill="url(#gSusp)"  strokeWidth={2} />
            <Area type="monotone" dataKey="Fraudulent"  stroke="#ef4444" fill="url(#gFraud)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

const styles = {
  wrap: { background: '#1a1f2e', borderRadius: '12px', padding: '1.25rem', marginBottom: '1.5rem' },
  title: { margin: '0 0 1rem', fontSize: '15px', fontWeight: '600', color: '#e2e8f0' },
  empty: { height: '220px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4a5568', fontSize: '13px' },
};
