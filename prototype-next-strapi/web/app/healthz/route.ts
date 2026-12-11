import { getProducts } from '../../lib/cms';

export const dynamic = 'force-dynamic';

export async function GET() {
  const headers = { 'Cache-Control': 'no-store' };
  try {
    await getProducts();
    return Response.json({ status: 'ok', release: process.env.ECLOSEN_RELEASE ?? 'local' }, { headers });
  } catch {
    return Response.json({ status: 'unavailable' }, { status: 503, headers });
  }
}
