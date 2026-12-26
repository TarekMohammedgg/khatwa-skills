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

interface SkillLookupRow {
  id: string;
  file_name: string;
  storage_path: string | null;
}

const SAFE_ASSET_FILE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,120}\.[a-zA-Z0-9]{1,10}$/;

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
    skillId?: string;
    fileName?: string;
  };

  const token = String(body.token || '').trim();
  const skillId = String(body.skillId || '').trim();
  const fallbackFileName = String(body.fileName || '').trim();

  const payload = verifyAccessToken(token, tokenSecret);
  if (!payload) {
    return res.status(401).json({
      ok: false,
      error: 'انتهت صلاحية الجلسة. ادخل رقمك وكود التفعيل مرة تانية.',
    });
  }

  const baseHeaders = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    Accept: 'application/json',
  };

  try {
    // 1) Re-check active buyer status
    const checkUrl = `${supabaseUrl}/rest/v1/buyers?id=eq.${encodeURIComponent(payload.buyerId)}&status=eq.active&select=id&limit=1`;
    const checkRes = await fetch(checkUrl, { headers: baseHeaders });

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

    // 2) Resolve storage_path & download display name from public.skills
    let objectPath = fallbackFileName;
    let downloadDisplayName = fallbackFileName;

    if (skillId) {
      const skillRes = await fetch(
        `${supabaseUrl}/rest/v1/skills?id=eq.${encodeURIComponent(skillId)}&select=id,file_name,storage_path&limit=1`,
        { headers: baseHeaders }
      );
      if (skillRes.ok) {
        const rows = (await skillRes.json()) as SkillLookupRow[];
        if (rows[0]) {
          downloadDisplayName = rows[0].file_name || fallbackFileName;
          objectPath = rows[0].storage_path || rows[0].file_name || fallbackFileName;
        }
      }
    }

    if (!objectPath || (!objectPath.includes('/') && !SAFE_ASSET_FILE.test(objectPath))) {
      return res.status(400).json({ ok: false, error: 'اسم الملف غير صالح.' });
    }

    // 3) Generate a 60-second signed download URL from private Supabase Storage bucket "skills"
    const encodedPath = encodeURIComponent(objectPath).replace(/%2F/g, '/');
    const signRes = await fetch(`${supabaseUrl}/storage/v1/object/sign/skills/${encodedPath}`, {
      method: 'POST',
      headers: {
        ...baseHeaders,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ expiresIn: 60 }),
    });

    if (!signRes.ok) {
      return res.status(404).json({
        ok: false,
        error: 'ملف المهارة لسه ماترَفعش على السيرفر — راسلنا على واتساب وهنبعتهولك فوراً.',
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
    const downloadUrl = `${fullUrl}${separator}download=${encodeURIComponent(downloadDisplayName || 'khatwa-asset')}`;

    // Best-effort download audit log
    fetch(`${supabaseUrl}/rest/v1/download_logs`, {
      method: 'POST',
      headers: {
        ...baseHeaders,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        buyer_id: payload.buyerId,
        file_name: downloadDisplayName || objectPath,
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
