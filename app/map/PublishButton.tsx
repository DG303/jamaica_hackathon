'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function PublishButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button disabled={busy} style={{ padding: '6px 14px', cursor: 'pointer' }} onClick={async () => {
      setBusy(true);
      try { await fetch('/api/publish', { method: 'POST' }); router.refresh(); } finally { setBusy(false); }
    }}>{busy ? 'Publishing…' : 'Publish now'}</button>
  );
}
