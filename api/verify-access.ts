import { createHmac } from 'node:crypto';

interface VercelReq {
  method?: string;
  body?: unknown;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

interface BuyerRow {
  id: string;
  phone: string;
  plan: string;
  full_name: string | null;
}

function normalizeEgyptPhone(raw: string): string {
  const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
  const ascii = raw.replace(/[٠-٩]/g, (d) => String(arabicDigits.indexOf(d)));
  const digits = ascii.replace(/\D/g, '');

  if (digits.startsWith('0020') && digits.length === 14) {
    return digits.slice(3);
  }
  if (digits.startsWith('20') && digits.length === 12) {
    return `0${digits.slice(2)}`;
  }
  if (digits.length === 10 && digits.startsWith('1')) {
    return `0${digits}`;
  }
  return digits;
}

function signAccessToken(payload: { buyerId: string; phone: string; plan: string; exp: number }, secret: string): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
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
      error: 'التحقق الأوتوماتيكي لسه بيتفعل — ابعتلنا على واتساب وهنفتحلك التحميل فوراً.',
    });
  }

  const body = (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}) as {
    phone?: string;
    accessCode?: string;
  };

  const phone = normalizeEgyptPhone(String(body.phone || ''));
  const accessCode = String(body.accessCode || '').trim().toUpperCase();

  if (phone.length < 10 || accessCode.length < 4) {
    return res.status(400).json({
      ok: false,
      error: 'اكتب رقم الموبايل وكود التفعيل بشكل صحيح.',
    });
  }

  try {
    const query = new URLSearchParams({
      phone: `eq.${phone}`,
      access_code: `eq.${accessCode}`,
      status: 'eq.active',
      select: 'id,phone,plan,full_name',
      limit: '1',
    });

    const response = await fetch(`${supabaseUrl}/rest/v1/buyers?${query.toString()}`, {
      method: 'GET',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      return res.status(502).json({
        ok: false,
        error: 'حصلت مشكلة مؤقتة في التحقق. جرب تاني بعد ثواني أو تواصل معنا واتساب.',
      });
    }

    const rows = (await response.json()) as BuyerRow[];
    const buyer = rows[0];

    if (!buyer) {
      return res.status(401).json({
        ok: false,
        error: 'الرقم أو كود التفعيل غير مطابق. تأكد من الكود اللي استلمته على واتساب.',
      });
    }

    // Best-effort timestamp update
    fetch(`${supabaseUrl}/rest/v1/buyers?id=eq.${encodeURIComponent(buyer.id)}`, {
      method: 'PATCH',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({ last_verified_at: new Date().toISOString() }),
    }).catch(() => undefined);

    const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 365;
    const token = signAccessToken(
      {
        buyerId: buyer.id,
        phone: buyer.phone,
        plan: buyer.plan || 'full-pack',
        exp,
      },
      tokenSecret
    );

    return res.status(200).json({
      ok: true,
      token,
      buyer: {
        phone: buyer.phone,
        plan: buyer.plan || 'full-pack',
        fullName: buyer.full_name || null,
      },
    });
  } catch {
    return res.status(500).json({
      ok: false,
      error: 'حصل خطأ غير متوقع أثناء التحقق. جرب تاني أو راسلنا على واتساب.',
    });
  }
}
