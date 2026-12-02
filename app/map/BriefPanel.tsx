'use client';
import { useState } from 'react';

type Brief = { paragraphs: { text: string; metrics: { id: string; value: string }[] }[] };
const chip: React.CSSProperties = { display: 'inline-block', background: '#eef', borderRadius: 8, padding: '1px 6px', margin: 2, fontSize: 12 };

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
      <button disabled={busy} className="btn btn-primary" onClick={write}>{busy ? 'Writing…' : 'Write deployment brief'}</button>
      {err && <p role="alert" style={{ color: '#a00' }}>{err}</p>}
      {brief && <>
        <h2 style={{ fontSize: 16 }}>Deployment brief <span className="tag tag-demo">Claude-written; advisory</span></h2>
        {brief.paragraphs.map((p, i) => (
          <div key={i}><p>{p.text}</p>
            <div>{p.metrics.map(m => <span key={m.id} style={chip}>{m.id} → {m.value}</span>)}</div></div>
        ))}
      </>}
    </section>
  );
}
