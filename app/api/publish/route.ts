import { getDb } from '@/lib/db';
import { publish } from '@/lib/publish';

export const dynamic = 'force-dynamic';
export async function POST() {
  return Response.json({ publishedAt: publish(getDb()).publishedAt });
}
