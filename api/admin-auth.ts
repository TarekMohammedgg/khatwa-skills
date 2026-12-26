import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

interface VercelReq {
  method?: string;
  body?: unknown;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

function constantTimeEquals(a: string, b: string): boolean {
  const hashA = createHash('sha256').update(a).digest();
  const hashB = createHash('sha256').update(b).digest();
  return timingSafeEqual(hashA, hashB);
}

function signAdminToken(secret: string): string {
  const payload = {
    role: 'admin',
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7, // 7 days
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const adminPassword = process.env.ADMIN_PASSWORD;
  const tokenSecret = process.env.ACCESS_TOKEN_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!adminPassword || !tokenSecret) {
    return res.status(503).json({
      ok: false,
      error: 'لازم تضيف ADMIN_PASSWORD في متغيرات Vercel Environment Variables الأول.',
    });
  }

  const body = (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}) as {
    password?: string;
  };

  const provided = String(body.password || '');
  if (!provided || !constantTimeEquals(provided, adminPassword)) {
    return res.status(401).json({
      ok: false,
      error: 'كلمة السر غير صحيحة.',
    });
  }

  const token = signAdminToken(tokenSecret);
  return res.status(200).json({ ok: true, token });
}
