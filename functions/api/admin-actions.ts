import {
  decodeBase64ToBytes,
  generateUniqueKhatwaCode,
  getTokenSecret,
  jsonResponse,
  normalizeEgyptPhone,
  readJsonBody,
  signScopedFileUrl,
  verifyAdminRequest,
  type BuyerRow,
  type D1Database,
  type PagesContext,
  type PaymentRequestRow,
} from './_shared';

const ALLOWED_MIMES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

async function upsertActiveBuyer(
  db: D1Database,
  phone: string,
  fullName: string | null
): Promise<{ buyer: BuyerRow; alreadyExisted: boolean }> {
  const existing = await db
    .prepare(`SELECT * FROM buyers WHERE phone = ?1 AND status = 'active' LIMIT 1`)
    .bind(phone)
    .first<BuyerRow>();

  if (existing) {
    return { buyer: existing, alreadyExisted: true };
  }

  const id = crypto.randomUUID();
  const accessCode = await generateUniqueKhatwaCode(db);
  const now = new Date().toISOString();

  await db
    .prepare(
      `INSERT INTO buyers (id, phone, access_code, full_name, plan, status, created_at)
       VALUES (?1, ?2, ?3, ?4, 'full-pack', 'active', ?5)`
    )
    .bind(id, phone, accessCode, fullName, now)
    .run();

  const created = await db
    .prepare('SELECT * FROM buyers WHERE id = ?1 LIMIT 1')
    .bind(id)
    .first<BuyerRow>();

  if (!created) {
    throw new Error('Failed to load created buyer from D1');
  }

  return { buyer: created, alreadyExisted: false };
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const { DB } = context.env;
  const tokenSecret = getTokenSecret(context.env);

  if (!DB || !tokenSecret) {
    return jsonResponse({ ok: false, error: 'قاعدة البيانات D1 غير مربوطة على Cloudflare Pages.' }, 503);
  }

  if (!(await verifyAdminRequest(context.request, context.env))) {
    return jsonResponse({ ok: false, error: 'جلسة الإدارة انتهت — سجّل دخول مرة تانية.' }, 401);
  }

  try {
    const [reqQuery, buyersQuery] = await Promise.all([
      DB.prepare('SELECT * FROM payment_requests ORDER BY created_at DESC LIMIT 80').all<PaymentRequestRow>(),
      DB.prepare('SELECT * FROM buyers ORDER BY created_at DESC LIMIT 150').all<BuyerRow>(),
    ]);

    const requests = reqQuery.results || [];
    const buyers = buyersQuery.results || [];
    const buyerById = new Map(buyers.map((b) => [b.id, b]));
    const origin = new URL(context.request.url).origin;

    const enrichedRequests = await Promise.all(
      requests.map(async (r) => {
        let receiptUrl: string | null = null;
        if (r.receipt_path) {
          const key = r.receipt_path.startsWith('receipts/')
            ? r.receipt_path
            : `receipts/${r.receipt_path}`;
          receiptUrl = await signScopedFileUrl(
            origin,
            { purpose: 'receipt', key, ttlSeconds: 300 },
            tokenSecret
          );
        }

        return {
          ...r,
          receipt_url: receiptUrl,
          access_code: r.buyer_id ? buyerById.get(r.buyer_id)?.access_code ?? null : null,
        };
      })
    );

    return jsonResponse({ ok: true, requests: enrichedRequests, buyers }, 200);
  } catch {
    return jsonResponse({ ok: false, error: 'تعذّر تحميل البيانات من Cloudflare D1.' }, 500);
  }
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const { DB, BUCKET } = context.env;
  const tokenSecret = getTokenSecret(context.env);

  if (!DB || !tokenSecret) {
    return jsonResponse({ ok: false, error: 'قاعدة البيانات D1 غير مربوطة على Cloudflare Pages.' }, 503);
  }

  if (!(await verifyAdminRequest(context.request, context.env))) {
    return jsonResponse({ ok: false, error: 'جلسة الإدارة انتهت — سجّل دخول مرة تانية.' }, 401);
  }

  const body = await readJsonBody<{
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
  }>(context.request);

  try {
    // 1) Approve a pending website payment request -> generate code & mark approved
    if (body.action === 'approve_request' && body.requestId) {
      const target = await DB.prepare('SELECT * FROM payment_requests WHERE id = ?1 LIMIT 1')
        .bind(String(body.requestId))
        .first<PaymentRequestRow>();

      if (!target) {
        return jsonResponse({ ok: false, error: 'الطلب غير موجود.' }, 404);
      }

      const normalizedPhone = normalizeEgyptPhone(target.phone);
      const { buyer, alreadyExisted } = await upsertActiveBuyer(DB, normalizedPhone, target.buyer_name);

      await DB.prepare(
        `UPDATE payment_requests
         SET status = 'approved', buyer_id = ?1, reviewed_at = ?2
         WHERE id = ?3`
      )
        .bind(buyer.id, new Date().toISOString(), target.id)
        .run();

      return jsonResponse({ ok: true, buyer, alreadyExisted }, 200);
    }

    // 2) Reject a pending payment request
    if (body.action === 'reject_request' && body.requestId) {
      await DB.prepare(
        `UPDATE payment_requests
         SET status = 'rejected', notes = ?1, reviewed_at = ?2
         WHERE id = ?3`
      )
        .bind(
          body.notes ? String(body.notes).slice(0, 200) : null,
          new Date().toISOString(),
          String(body.requestId)
        )
        .run();

      return jsonResponse({ ok: true }, 200);
    }

    // 3) Admin directly logs a transaction (Name + Phone + Method + optional Receipt) & generates code
    if (body.action === 'create_buyer') {
      const fullName = String(body.fullName || '').trim().slice(0, 120) || null;
      const phone = normalizeEgyptPhone(String(body.phone || ''));
      const paymentMethod = body.paymentMethod === 'instapay' ? 'instapay' : 'vodafone_cash';
      const amountEgp =
        Number.isFinite(Number(body.amountEgp)) && Number(body.amountEgp) > 0
          ? Math.round(Number(body.amountEgp))
          : 250;
      const transferRef = String(body.transferRef || '').trim().slice(0, 100) || null;

      if (phone.length < 10) {
        return jsonResponse({ ok: false, error: 'رقم الموبايل غير صحيح.' }, 400);
      }

      let receiptPath: string | null = null;
      if (body.receiptBase64 && body.receiptMime && BUCKET) {
        const mime = String(body.receiptMime).toLowerCase();
        const ext = ALLOWED_MIMES[mime];
        if (ext) {
          const bytes = decodeBase64ToBytes(String(body.receiptBase64));
          if (bytes.length > 0 && bytes.length <= 4 * 1024 * 1024) {
            const dateFolder = new Date().toISOString().slice(0, 10);
            const r2Key = `receipts/${dateFolder}/${phone}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
            await BUCKET.put(r2Key, bytes, { httpMetadata: { contentType: mime } });
            receiptPath = r2Key;
          }
        }
      }

      const { buyer, alreadyExisted } = await upsertActiveBuyer(DB, phone, fullName);
      const now = new Date().toISOString();

      await DB.prepare(
        `INSERT INTO payment_requests (
          id, buyer_name, phone, payment_method, amount_egp,
          receipt_path, transfer_ref, source, status, buyer_id, created_at, reviewed_at
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'whatsapp', 'approved', ?8, ?9, ?9)`
      )
        .bind(
          crypto.randomUUID(),
          fullName,
          phone,
          paymentMethod,
          amountEgp,
          receiptPath,
          transferRef,
          buyer.id,
          now
        )
        .run();

      return jsonResponse({ ok: true, buyer, alreadyExisted }, 200);
    }

    // 4) Toggle buyer status (active <-> revoked)
    if (body.action === 'toggle_buyer_status' && body.buyerId) {
      const nextStatus = body.status === 'revoked' ? 'revoked' : 'active';
      await DB.prepare('UPDATE buyers SET status = ?1 WHERE id = ?2')
        .bind(nextStatus, String(body.buyerId))
        .run();

      return jsonResponse({ ok: true }, 200);
    }

    return jsonResponse({ ok: false, error: 'عملية غير معروفة.' }, 400);
  } catch {
    return jsonResponse({ ok: false, error: 'حصل خطأ في السيرفر أثناء تنفيذ العملية.' }, 500);
  }
}
