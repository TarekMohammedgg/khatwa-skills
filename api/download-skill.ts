import { createHmac, timingSafeEqual } from 'node:crypto';

interface VercelReq {
  method?: string;
  body?: unknown;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

interface TokenPayload {
  buyerId: string;
  phone: string;
  plan: string;
  exp: number;
}

const SAFE_SKILL_FILE = /^[a-z0-9][a-z0-9-]*\.skill$/;

function verifyAccessToken(token: string, secret: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  const expectedSig = createHmac('sha256', secret).update(encoded).digest('base64url');

  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!payload.buyerId || !payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const tokenSecret = process.env.ACCESS_TOKEN_SECRET || serviceKey;

  if (!supabaseUrl || !serviceKey || !tokenSecret) {
    return res.status(503).json({
      ok: false,
      error: 'التحميل المباشر بيتفعل دلوقتي — تواصل معنا واتساب وهنبعتلك الملف فوراً.',
    });
  }

  const body = (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}) as {
    token?: string;
    fileName?: string;
  };

  const token = String(body.token || '').trim();
  const fileName = String(body.fileName || '').trim();

  if (!SAFE_SKILL_FILE.test(fileName)) {
    return res.status(400).json({ ok: false, error: 'اسم الملف غير صالح.' });
  }

  const payload = verifyAccessToken(token, tokenSecret);
  if (!payload) {
    return res.status(401).json({
      ok: false,
      error: 'انتهت صلاحية الجلسة. ادخل رقمك وكود التفعيل مرة تانية.',
    });
  }

  try {
    // Re-check active buyer status so revoked codes lose access immediately
    const checkUrl = `${supabaseUrl}/rest/v1/buyers?id=eq.${encodeURIComponent(payload.buyerId)}&status=eq.active&select=id&limit=1`;
    const checkRes = await fetch(checkUrl, {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        Accept: 'application/json',
      },
    });

    if (!checkRes.ok) {
      return res.status(502).json({ ok: false, error: 'تعذّر التحقق من حالة الاشتراك حالياً.' });
    }

    const activeRows = (await checkRes.json()) as { id: string }[];
    if (activeRows.length === 0) {
      return res.status(403).json({
        ok: false,
        error: 'الكود غير مفعل حالياً. تواصل معنا على واتساب للمساعدة.',
      });
    }

    // Generate a 60-second signed download URL from private Supabase Storage bucket "skills"
    const signRes = await fetch(`${supabaseUrl}/storage/v1/object/sign/skills/${encodeURIComponent(fileName)}`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ expiresIn: 60 }),
    });

    if (!signRes.ok) {
      return res.status(404).json({
        ok: false,
        error: 'ملف المهارة بيتجهز للرفع حالياً — راسلنا على واتساب وهنبعتهولك فوراً.',
      });
    }

    const signedData = (await signRes.json()) as { signedURL?: string; signedUrl?: string };
    const signedPath = signedData.signedURL || signedData.signedUrl;

    if (!signedPath) {
      return res.status(500).json({ ok: false, error: 'تعذّر إنشاء رابط التحميل.' });
    }

    const fullUrl = signedPath.startsWith('http')
      ? signedPath
      : `${supabaseUrl}/storage/v1${signedPath}`;
    const separator = fullUrl.includes('?') ? '&' : '?';
    const downloadUrl = `${fullUrl}${separator}download=${encodeURIComponent(fileName)}`;

    // Best-effort download audit log
    fetch(`${supabaseUrl}/rest/v1/download_logs`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        buyer_id: payload.buyerId,
        file_name: fileName,
      }),
    }).catch(() => undefined);

    return res.status(200).json({ ok: true, downloadUrl });
  } catch {
    return res.status(500).json({
      ok: false,
      error: 'حصل خطأ أثناء تجهيز رابط التحميل. جرب تاني أو تواصل معنا واتساب.',
    });
  }
}
