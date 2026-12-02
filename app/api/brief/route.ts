import { getDb } from '@/lib/db';
import { latestPublication } from '@/lib/publish';
import { generateBrief } from '@/lib/brief';

export const dynamic = 'force-dynamic';
export async function POST() {
  try {
    const pub = latestPublication(getDb());
    if (!pub) return Response.json({ error: 'not published' }, { status: 409 });
    const r = await generateBrief(pub);
    return Response.json(r, { status: 'error' in r ? 502 : 200 });
  } catch {
    console.error('brief failed');
    return Response.json({ error: 'unavailable' }, { status: 500 });
  }
}
