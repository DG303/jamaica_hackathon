'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function PublishButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  return (
    <><button disabled={busy} style={{ padding: '6px 14px', cursor: 'pointer' }} onClick={async () => {
      setBusy(true);
      try { const res = await fetch('/api/publish', { method: 'POST' }); setErr(!res.ok); if (res.ok) router.refresh(); } catch { setErr(true); }
      finally{ setBusy(false); }
    }}>{busy ? 'Publishing…' : 'Publish now'}</button>{err && <span role="alert" style={{ color: '#b00', marginLeft: 8 }}>Publish failed. Try again.</span>}</>
  );
}
