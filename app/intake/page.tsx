'use client';
import { useState, useEffect, useRef } from 'react';

type Msg = { from: 'me' | 'bot'; text: string };

// crypto.randomUUID needs a secure context; fall back to getRandomValues v4.
const uuid = () => typeof crypto.randomUUID === 'function' ? crypto.randomUUID()
  : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (+c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> +c / 4).toString(16));

export default function Intake() {
  const [sessionId, setSessionId] = useState('');
  useEffect(() => { setSessionId(uuid()); }, []); // client-only: crypto in render breaks prerender
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [msgs, busy]); // braces: scrollIntoView may return a Promise, which React would call as cleanup

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (!t || !sessionId || busy || done) return;
    setText(''); setBusy(true);
    setMsgs(m => [...m, { from: 'me', text: t }]);
    let reply = 'Sorry, something went wrong. Please try again.';
    try {
      const r = await fetch('/api/intake', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId, text: t }) });
      if (r.ok) { const j = await r.json(); reply = j.reply; setDone(j.done); }
    } catch {}
    setMsgs(m => [...m, { from: 'bot', text: reply }]);
    setBusy(false);
    setTimeout(() => input.current?.focus(), 0);
  }

  function reset() { setSessionId(uuid()); setMsgs([]); setDone(false); }

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', height: '100dvh', display: 'flex', flexDirection: 'column', background: '#ece5dd', fontFamily: 'system-ui, sans-serif' }}>
      <header style={{ background: '#075e54', color: '#fff', padding: '14px 16px', fontWeight: 600 }}>DBJ Help</header>
      <main aria-live="polite" style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
        {msgs.map((m, i) => (
          <div key={i} style={{ alignSelf: m.from === 'me' ? 'flex-end' : 'flex-start', background: m.from === 'me' ? '#dcf8c6' : '#fff', color: '#111', padding: '8px 12px', borderRadius: 8, maxWidth: '80%', whiteSpace: 'pre-wrap' }}>{linkify(m.text)}</div>
        ))}
        {busy && <div style={{ alignSelf: 'flex-start', color: '#666' }}>typing…</div>}
        <div ref={end} />
      </main>
      {done ? (
        <button onClick={reset} style={{ margin: 8, padding: 12, background: '#25d366', color: '#fff', border: 0, borderRadius: 8, fontWeight: 600 }}>New conversation</button>
      ) : (
        <form onSubmit={send} style={{ display: 'flex', gap: 8, padding: 8, background: '#f0f0f0' }}>
          <input ref={input} aria-label="Message" value={text} onChange={e => setText(e.target.value)} placeholder="Type a message" maxLength={2000} style={{ flex: 1, padding: 10, borderRadius: 20, border: '1px solid #ccc', color: '#111' }} />
          <button disabled={busy} style={{ padding: '0 16px', background: '#075e54', color: '#fff', border: 0, borderRadius: 20 }}>Send</button>
        </form>
      )}
      <footer style={{ fontSize: 11, color: '#888', textAlign: 'center', padding: 6 }}>Demo · invented personas only · messages are not stored</footer>
    </div>
  );
}

// Bot replies carry programme URLs; make them clickable like WhatsApp does.
function linkify(s: string) {
  return s.split(/(https:\/\/\S+)/).map((part, i) => i % 2 ? <a key={i} href={part} target="_blank" rel="noreferrer" style={{ color: '#0b57d0', textDecoration: 'underline' }}>{part}</a> : part);
}
