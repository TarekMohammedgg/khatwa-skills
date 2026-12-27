import { randomUUID } from 'node:crypto';

interface VercelReq {
  method?: string;
  body?: unknown;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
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

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    return res.status(503).json({
      ok: false,
      error: 'خدمة رفع الإيصال لسه بتتفعل — ابعت الإيصال على واتساب وهنفعّلك فوراً.',
    });
  }

  const body = (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}) as {
    fullName?: string;
    phone?: string;
    paymentMethod?: string;
    transferRef?: string;
    amountEgp?: number;
    receiptBase64?: string;
    receiptMime?: string;
  };

  const fullName = String(body.fullName || '').trim().slice(0, 120);
  const phone = normalizeEgyptPhone(String(body.phone || ''));
  const paymentMethod = body.paymentMethod === 'instapay' ? 'instapay' : 'vodafone_cash';
  const transferRef = String(body.transferRef || '').trim().slice(0, 100) || null;
  // Bundle prices: 1 skill = 250, 2 skills = 400, 4 skills = 600 EGP
  const amountEgp = [250, 400, 600].includes(Number(body.amountEgp)) ? Number(body.amountEgp) : 250;

  if (fullName.length < 2) {
    return res.status(400).json({ ok: false, error: 'اكتب اسمك بشكل صحيح.' });
  }
  if (phone.length < 10) {
    return res.status(400).json({ ok: false, error: 'اكتب رقم الموبايل المصري بشكل صحيح (مثال: 010XXXXXXXX).' });
  }

  let receiptPath: string | null = null;

  try {
    if (body.receiptBase64 && body.receiptMime) {
      const ext = ALLOWED_MIMES[String(body.receiptMime).toLowerCase()];
      if (!ext) {
        return res.status(400).json({ ok: false, error: 'نوع الصورة غير مدعوم — ارفع JPG أو PNG أو WebP.' });
      }

      const rawBase64 = String(body.receiptBase64).replace(/^data:[^;]+;base64,/, '');
      const buffer = Buffer.from(rawBase64, 'base64');

      if (buffer.length === 0 || buffer.length > 4 * 1024 * 1024) {
        return res.status(400).json({ ok: false, error: 'حجم صورة الإيصال كبير جداً — جرّب صورة أصغر.' });
      }

      const filePath = `${new Date().toISOString().slice(0, 10)}/${phone}-${randomUUID().slice(0, 8)}.${ext}`;
      const uploadRes = await fetch(`${supabaseUrl}/storage/v1/object/receipts/${filePath}`, {
        method: 'POST',
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          'Content-Type': String(body.receiptMime),
          'x-upsert': 'true',
        },
        body: buffer,
      });

      if (!uploadRes.ok) {
        return res.status(502).json({
          ok: false,
          error: 'تعذّر رفع صورة الإيصال حالياً — ابعته على واتساب وهنفعّلك فوراً.',
        });
      }

      receiptPath = filePath;
    }

    const insertRes = await fetch(`${supabaseUrl}/rest/v1/payment_requests`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      },
      body: JSON.stringify({
        buyer_name: fullName,
        phone,
        payment_method: paymentMethod,
        amount_egp: amountEgp,
        receipt_path: receiptPath,
        transfer_ref: transferRef,
        source: 'website',
        status: 'pending',
      }),
    });

    if (!insertRes.ok) {
      return res.status(502).json({
        ok: false,
        error: 'تعذّر تسجيل الطلب حالياً — راسلنا على واتساب وهنفعّلك في ثواني.',
      });
    }

    const inserted = (await insertRes.json()) as { id: string }[];
    return res.status(200).json({
      ok: true,
      requestId: inserted[0]?.id ?? null,
      phone,
    });
  } catch {
    return res.status(500).json({
      ok: false,
      error: 'حصل خطأ غير متوقع أثناء إرسال الإيصال — ابعتهولنا على واتساب وهنفعّلك فوراً.',
    });
  }
}
