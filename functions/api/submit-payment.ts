import {
  isValidEgyptPhone,
  jsonResponse,
  normalizeEgyptPhone,
  readJsonBody,
  runStatements,
  validateAvailableSkillSelection,
  validateReceiptPayload,
  type PagesContext,
} from './_shared';

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const { DB, BUCKET } = context.env;
  if (!DB || !BUCKET) {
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
    skillIds?: unknown;
    receiptBase64?: string;
    receiptMime?: string;
  }>(context.request);

  const fullName = String(body.fullName || '').trim().slice(0, 120);
  const phone = normalizeEgyptPhone(String(body.phone || ''));
  const paymentMethod = body.paymentMethod === 'instapay' ? 'instapay' : 'vodafone_cash';
  const transferRef = String(body.transferRef || '').trim().slice(0, 100) || null;

  if (fullName.length < 2) {
    return jsonResponse({ ok: false, error: 'اكتب اسمك بشكل صحيح.' }, 400);
  }
  if (!isValidEgyptPhone(phone)) {
    return jsonResponse(
      { ok: false, error: 'اكتب رقم الموبايل المصري بشكل صحيح (مثال: 010XXXXXXXX).' },
      400
    );
  }

  const receiptCheck = validateReceiptPayload(body.receiptBase64, body.receiptMime, {
    required: true,
  });
  if (!receiptCheck.ok) {
    return jsonResponse({ ok: false, error: receiptCheck.error }, receiptCheck.status);
  }
  const receipt = receiptCheck.receipt!;

  let uploadedReceiptKey: string | null = null;

  try {
    const selection = await validateAvailableSkillSelection(DB, body.skillIds);
    if (!selection.ok) {
      return jsonResponse({ ok: false, error: selection.error }, selection.status);
    }

    if (
      body.amountEgp !== undefined &&
      body.amountEgp !== null &&
      Number(body.amountEgp) !== selection.canonicalAmount
    ) {
      return jsonResponse(
        {
          ok: false,
          error: `المبلغ المطلوب للمهارات المختارة هو ${selection.canonicalAmount} ج.م.`,
        },
        400
      );
    }

    const dateFolder = new Date().toISOString().slice(0, 10);
    const r2Key = `receipts/${dateFolder}/${phone}-${crypto.randomUUID().slice(0, 8)}.${receipt.ext}`;
    await BUCKET.put(r2Key, receipt.bytes, { httpMetadata: { contentType: receipt.mime } });
    uploadedReceiptKey = r2Key;

    const requestId = crypto.randomUUID();
    const statements = [
      DB.prepare(
        `INSERT INTO payment_requests (
          id, buyer_name, phone, payment_method, amount_egp,
          receipt_path, transfer_ref, source, status
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'website', 'pending')`
      ).bind(
        requestId,
        fullName,
        phone,
        paymentMethod,
        selection.canonicalAmount,
        uploadedReceiptKey,
        transferRef
      ),
      ...selection.skillIds.map((skillId) =>
        DB.prepare(
          `INSERT INTO payment_request_skills (payment_request_id, skill_id)
           VALUES (?1, ?2)`
        ).bind(requestId, skillId)
      ),
    ];

    await runStatements(DB, statements);

    return jsonResponse(
      {
        ok: true,
        requestId,
        phone,
        amountEgp: selection.canonicalAmount,
        skillIds: selection.skillIds,
      },
      200
    );
  } catch {
    if (uploadedReceiptKey) {
      await BUCKET.delete(uploadedReceiptKey).catch(() => undefined);
    }
    return jsonResponse(
      {
        ok: false,
        error: 'حصل خطأ غير متوقع أثناء إرسال الإيصال — ابعتهولنا على واتساب وهنفعّلك فوراً.',
      },
      500
    );
  }
}
