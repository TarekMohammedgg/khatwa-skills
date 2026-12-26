import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

interface VercelReq {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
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
  access_code: string;
  full_name: string | null;
  plan: string;
  status: 'active' | 'revoked';
  created_at: string;
  last_verified_at: string | null;
}

interface PaymentRequestRow {
  id: string;
  buyer_name: string | null;
  phone: string;
  payment_method: 'vodafone_cash' | 'instapay';
  amount_egp: number;
  receipt_path: string | null;
  transfer_ref: string | null;
  source: 'whatsapp' | 'website';
  status: 'pending' | 'approved' | 'rejected';
  buyer_id: string | null;
  notes: string | null;
  created_at: string;
  reviewed_at: string | null;
}

const ALLOWED_MIMES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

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

function verifyAdminToken(authHeader: string | undefined, secret: string): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encoded, providedSig] = parts;
  const expectedSig = createHmac('sha256', secret).update(encoded).digest('base64url');
  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return payload.role === 'admin' && Boolean(payload.exp && payload.exp > Math.floor(Date.now() / 1000));
  } catch {
    return false;
  }
}

async function upsertActiveBuyer(
  supabaseUrl: string,
  serviceKey: string,
  phone: string,
  fullName: string | null
): Promise<{ buyer: BuyerRow; alreadyExisted: boolean }> {
  const existingRes = await fetch(
    `${supabaseUrl}/rest/v1/buyers?phone=eq.${encodeURIComponent(phone)}&status=eq.active&select=*&limit=1`,
    {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        Accept: 'application/json',
      },
    }
  );
  if (!existingRes.ok) {
    throw new Error(`Supabase buyers query failed (${existingRes.status})`);
  }
  const existingRows = (await existingRes.json()) as BuyerRow[];
  if (existingRows[0]) {
    return { buyer: existingRows[0], alreadyExisted: true };
  }

  const createRes = await fetch(`${supabaseUrl}/rest/v1/buyers`, {
    method: 'POST',
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify({
      phone,
      full_name: fullName,
      plan: 'full-pack',
      status: 'active',
    }),
  });

  if (!createRes.ok) {
    throw new Error(`Supabase buyer insert failed (${createRes.status})`);
  }

  const created = (await createRes.json()) as BuyerRow[];
  return { buyer: created[0], alreadyExisted: false };
}

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader('Cache-Control', 'no-store');

  const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const tokenSecret = process.env.ACCESS_TOKEN_SECRET || serviceKey;

  if (!supabaseUrl || !serviceKey || !tokenSecret) {
    return res.status(503).json({
      ok: false,
      error: 'متغيرات Supabase غير مضبوطة على Vercel.',
    });
  }

  const rawAuth = req.headers?.authorization;
  const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth;

  if (!verifyAdminToken(authHeader, tokenSecret)) {
    return res.status(401).json({
      ok: false,
      error: 'جلسة الإدارة انتهت — سجّل دخول مرة تانية.',
    });
  }

  const baseHeaders = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    Accept: 'application/json',
  };

  try {
    // GET -> list all payment requests (with signed receipt URLs) and buyers
    if (req.method === 'GET') {
      const [reqRes, buyersRes] = await Promise.all([
        fetch(`${supabaseUrl}/rest/v1/payment_requests?select=*&order=created_at.desc&limit=80`, {
          headers: baseHeaders,
        }),
        fetch(`${supabaseUrl}/rest/v1/buyers?select=*&order=created_at.desc&limit=150`, {
          headers: baseHeaders,
        }),
      ]);

      if (!reqRes.ok || !buyersRes.ok) {
        return res.status(502).json({ ok: false, error: 'تعذّر تحميل البيانات من Supabase.' });
      }

      const requests = (await reqRes.json()) as PaymentRequestRow[];
      const buyers = (await buyersRes.json()) as BuyerRow[];

      // Sign receipt preview URLs in batch (5 minutes expiry)
      const receiptPaths = requests
        .map((r) => r.receipt_path)
        .filter((p): p is string => Boolean(p));

      const signedMap = new Map<string, string>();
      if (receiptPaths.length > 0) {
        const signRes = await fetch(`${supabaseUrl}/storage/v1/object/sign/receipts`, {
          method: 'POST',
          headers: {
            ...baseHeaders,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ expiresIn: 300, paths: receiptPaths }),
        });

        if (signRes.ok) {
          const signedList = (await signRes.json()) as { path?: string; signedURL?: string }[];
          for (const item of signedList) {
            if (item.path && item.signedURL) {
              const full = item.signedURL.startsWith('http')
                ? item.signedURL
                : `${supabaseUrl}/storage/v1${item.signedURL}`;
              signedMap.set(item.path, full);
            }
          }
        }
      }

      const buyerById = new Map(buyers.map((b) => [b.id, b]));
      const enrichedRequests = requests.map((r) => ({
        ...r,
        receipt_url: r.receipt_path ? signedMap.get(r.receipt_path) ?? null : null,
        access_code: r.buyer_id ? buyerById.get(r.buyer_id)?.access_code ?? null : null,
      }));

      return res.status(200).json({
        ok: true,
        requests: enrichedRequests,
        buyers,
      });
    }

    if (req.method !== 'POST') {
      return res.status(405).json({ ok: false, error: 'Method not allowed' });
    }

    const body = (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}) as {
      action?: string;
      requestId?: string;
      buyerId?: string;
      status?: 'active' | 'revoked';
      fullName?: string;
      phone?: string;
      paymentMethod?: string;
      amountEgp?: number;
      transferRef?: string;
      notes?: string;
      receiptBase64?: string;
      receiptMime?: string;
    };

    // 1) Approve a pending website payment request -> generate code & mark approved
    if (body.action === 'approve_request' && body.requestId) {
      const fetchOne = await fetch(
        `${supabaseUrl}/rest/v1/payment_requests?id=eq.${encodeURIComponent(body.requestId)}&select=*&limit=1`,
        { headers: baseHeaders }
      );
      const rows = (await fetchOne.json()) as PaymentRequestRow[];
      const target = rows[0];
      if (!target) {
        return res.status(404).json({ ok: false, error: 'الطلب غير موجود.' });
      }

      const normalizedPhone = normalizeEgyptPhone(target.phone);
      const { buyer, alreadyExisted } = await upsertActiveBuyer(
        supabaseUrl,
        serviceKey,
        normalizedPhone,
        target.buyer_name
      );

      await fetch(
        `${supabaseUrl}/rest/v1/payment_requests?id=eq.${encodeURIComponent(target.id)}`,
        {
          method: 'PATCH',
          headers: {
            ...baseHeaders,
            'Content-Type': 'application/json',
            Prefer: 'return=minimal',
          },
          body: JSON.stringify({
            status: 'approved',
            buyer_id: buyer.id,
            reviewed_at: new Date().toISOString(),
          }),
        }
      );

      return res.status(200).json({ ok: true, buyer, alreadyExisted });
    }

    // 2) Reject a pending payment request
    if (body.action === 'reject_request' && body.requestId) {
      await fetch(
        `${supabaseUrl}/rest/v1/payment_requests?id=eq.${encodeURIComponent(body.requestId)}`,
        {
          method: 'PATCH',
          headers: {
            ...baseHeaders,
            'Content-Type': 'application/json',
            Prefer: 'return=minimal',
          },
          body: JSON.stringify({
            status: 'rejected',
            notes: body.notes ? String(body.notes).slice(0, 200) : null,
            reviewed_at: new Date().toISOString(),
          }),
        }
      );
      return res.status(200).json({ ok: true });
    }

    // 3) Admin directly logs a transaction (Name + Phone + Method + optional Receipt) & generates code
    if (body.action === 'create_buyer') {
      const fullName = String(body.fullName || '').trim().slice(0, 120) || null;
      const phone = normalizeEgyptPhone(String(body.phone || ''));
      const paymentMethod = body.paymentMethod === 'instapay' ? 'instapay' : 'vodafone_cash';
      const amountEgp = Number.isFinite(Number(body.amountEgp)) && Number(body.amountEgp) > 0
        ? Math.round(Number(body.amountEgp))
        : 500;
      const transferRef = String(body.transferRef || '').trim().slice(0, 100) || null;

      if (phone.length < 10) {
        return res.status(400).json({ ok: false, error: 'رقم الموبايل غير صحيح.' });
      }

      let receiptPath: string | null = null;
      if (body.receiptBase64 && body.receiptMime) {
        const ext = ALLOWED_MIMES[String(body.receiptMime).toLowerCase()];
        if (ext) {
          const rawBase64 = String(body.receiptBase64).replace(/^data:[^;]+;base64,/, '');
          const buffer = Buffer.from(rawBase64, 'base64');
          if (buffer.length > 0 && buffer.length <= 4 * 1024 * 1024) {
            const filePath = `${new Date().toISOString().slice(0, 10)}/${phone}-${randomUUID().slice(0, 8)}.${ext}`;
            const uploadRes = await fetch(`${supabaseUrl}/storage/v1/object/receipts/${filePath}`, {
              method: 'POST',
              headers: {
                ...baseHeaders,
                'Content-Type': String(body.receiptMime),
                'x-upsert': 'true',
              },
              body: buffer,
            });
            if (uploadRes.ok) {
              receiptPath = filePath;
            }
          }
        }
      }

      const { buyer, alreadyExisted } = await upsertActiveBuyer(
        supabaseUrl,
        serviceKey,
        phone,
        fullName
      );

      await fetch(`${supabaseUrl}/rest/v1/payment_requests`, {
        method: 'POST',
        headers: {
          ...baseHeaders,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          buyer_name: fullName,
          phone,
          payment_method: paymentMethod,
          amount_egp: amountEgp,
          receipt_path: receiptPath,
          transfer_ref: transferRef,
          source: 'whatsapp',
          status: 'approved',
          buyer_id: buyer.id,
          reviewed_at: new Date().toISOString(),
        }),
      });

      return res.status(200).json({ ok: true, buyer, alreadyExisted });
    }

    // 4) Toggle buyer status (active <-> revoked)
    if (body.action === 'toggle_buyer_status' && body.buyerId) {
      const nextStatus = body.status === 'revoked' ? 'revoked' : 'active';
      await fetch(
        `${supabaseUrl}/rest/v1/buyers?id=eq.${encodeURIComponent(body.buyerId)}`,
        {
          method: 'PATCH',
          headers: {
            ...baseHeaders,
            'Content-Type': 'application/json',
            Prefer: 'return=minimal',
          },
          body: JSON.stringify({ status: nextStatus }),
        }
      );
      return res.status(200).json({ ok: true });
    }

    return res.status(400).json({ ok: false, error: 'عملية غير معروفة.' });
  } catch {
    return res.status(500).json({ ok: false, error: 'حصل خطأ في السيرفر أثناء تنفيذ العملية.' });
  }
}
