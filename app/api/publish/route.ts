import { getDb } from '@/lib/db';
import { publish } from '@/lib/publish';

export const dynamic = 'force-dynamic';
export async function POST() {
  try {
    return Response.json({ publishedAt: publish(getDb()).publishedAt });
  } catch {
    console.error('publish failed');
    return Response.json({ error: 'unavailable' }, { status: 500 });
  }
}
