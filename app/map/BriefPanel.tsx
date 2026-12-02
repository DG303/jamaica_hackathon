'use client';
import { useState } from 'react';

type Brief = { paragraphs: { text: string; metrics: { id: string; label: string; value: string }[] }[] };
const chip: React.CSSProperties = { display: 'inline-block', background: '#eef', borderRadius: 8, padding: '2px 8px', margin: '2px 6px 2px 0', fontSize: 12 };

export default function BriefPanel() {
  const [brief, setBrief] = useState<Brief | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  async function write() {
    setBusy(true); setErr(''); setBrief(null);
    try {
      const res = await fetch('/api/brief', { method: 'POST' }), j = await res.json();
      if (!res.ok || j.error) setErr(res.status === 409 ? 'Publish the map first.' : 'The brief could not be written. Try again.');
      else setBrief(j);
    } catch { setErr('The brief could not be written. Try again.'); } finally { setBusy(false); }
  }
  return (
    <section style={{ border: '1px solid #ccc', padding: 8, margin: '12px 0' }}>
      <button disabled={busy} style={{ padding: '6px 14px', cursor: 'pointer' }} onClick={write}>{busy ? 'Writing…' : 'Write deployment brief'}</button>
      {err && <p role="alert" style={{ color: '#a00' }}>{err}</p>}
      {brief && <>
        <h2 style={{ fontSize: 16 }}>Deployment brief <span style={{ ...chip, background: '#ffe9a8' }}>Claude-written; advisory</span></h2>
        {brief.paragraphs.map((p, i) => (
          <div key={i} style={{ marginBottom: 10 }}><p style={i === 0 ? { fontWeight: 600, fontSize: 17 } : undefined}>{p.text}</p>
            <div>{p.metrics.map(m => <span key={m.id} style={chip} title={`Source metric: ${m.id}`}>{m.label}: <b>{m.value}</b></span>)}</div></div>
        ))}
      </>}
    </section>
  );
}
