import { getDb } from '@/lib/db';
import { latestPublication } from '@/lib/publish';
import { generateBrief } from '@/lib/brief';

export const dynamic = 'force-dynamic';
export async function POST() {
  try {
    const pub = latestPublication(getDb());
    if (!pub) return Response.json({ error: 'not published' }, { status: 409 });
    const r = await generateBrief(pub);
    if ('error' in r) { console.error('brief invalid'); return Response.json({ error: 'unavailable' }, { status: 500 }); }
    return Response.json(r);
  } catch {
    console.error('brief failed');
    return Response.json({ error: 'unavailable' }, { status: 500 });
  }
}
