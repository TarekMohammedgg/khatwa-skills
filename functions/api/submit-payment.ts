import {
  decodeBase64ToBytes,
  jsonResponse,
  normalizeEgyptPhone,
  readJsonBody,
  type PagesContext,
} from './_shared';

const ALLOWED_MIMES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const { DB, BUCKET } = context.env;
  if (!DB) {
    return jsonResponse(
      {
        ok: false,
        error: 'خدمة رفع الإيصال لسه بتتفعل — ابعت الإيصال على واتساب وهنفعّلك فوراً.',
      },
      503
    );
  }

  const body = await readJsonBody<{
    fullName?: string;
    phone?: string;
    paymentMethod?: string;
    transferRef?: string;
    amountEgp?: number;
    receiptBase64?: string;
    receiptMime?: string;
  }>(context.request);

  const fullName = String(body.fullName || '').trim().slice(0, 120);
  const phone = normalizeEgyptPhone(String(body.phone || ''));
  const paymentMethod = body.paymentMethod === 'instapay' ? 'instapay' : 'vodafone_cash';
  const transferRef = String(body.transferRef || '').trim().slice(0, 100) || null;
  const amountEgp = [250, 400, 500].includes(Number(body.amountEgp))
    ? Number(body.amountEgp)
    : 250;

  if (fullName.length < 2) {
    return jsonResponse({ ok: false, error: 'اكتب اسمك بشكل صحيح.' }, 400);
  }
  if (phone.length < 10) {
    return jsonResponse(
      { ok: false, error: 'اكتب رقم الموبايل المصري بشكل صحيح (مثال: 010XXXXXXXX).' },
      400
    );
  }

  let receiptPath: string | null = null;

  try {
    if (body.receiptBase64 && body.receiptMime && BUCKET) {
      const mime = String(body.receiptMime).toLowerCase();
      const ext = ALLOWED_MIMES[mime];
      if (!ext) {
        return jsonResponse(
          { ok: false, error: 'نوع الصورة غير مدعوم — ارفع JPG أو PNG أو WebP.' },
          400
        );
      }

      const bytes = decodeBase64ToBytes(String(body.receiptBase64));
      if (bytes.length === 0 || bytes.length > 4 * 1024 * 1024) {
        return jsonResponse(
          { ok: false, error: 'حجم صورة الإيصال كبير جداً — جرّب صورة أصغر.' },
          400
        );
      }

      const dateFolder = new Date().toISOString().slice(0, 10);
      const r2Key = `receipts/${dateFolder}/${phone}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
      await BUCKET.put(r2Key, bytes, { httpMetadata: { contentType: mime } });
      receiptPath = r2Key;
    }

    const requestId = crypto.randomUUID();
    await DB.prepare(
      `INSERT INTO payment_requests (
        id, buyer_name, phone, payment_method, amount_egp,
        receipt_path, transfer_ref, source, status
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'website', 'pending')`
    )
      .bind(requestId, fullName, phone, paymentMethod, amountEgp, receiptPath, transferRef)
      .run();

    return jsonResponse({ ok: true, requestId, phone }, 200);
  } catch {
    return jsonResponse(
      {
        ok: false,
        error: 'حصل خطأ غير متوقع أثناء إرسال الإيصال — ابعتهولنا على واتساب وهنفعّلك فوراً.',
      },
      500
    );
  }
}
