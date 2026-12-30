import {
  getTokenSecret,
  jsonResponse,
  normalizeEgyptPhone,
  readJsonBody,
  signToken,
  type BuyerRow,
  type PagesContext,
} from './_shared';

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const { DB } = context.env;
  const tokenSecret = getTokenSecret(context.env);

  if (!DB || !tokenSecret) {
    return jsonResponse(
      {
        ok: false,
        error: 'التحقق الأوتوماتيكي لسه بيتفعل — ابعتلنا على واتساب وهنفتحلك التحميل فوراً.',
      },
      503
    );
  }

  const body = await readJsonBody<{ phone?: string; accessCode?: string }>(context.request);
  const phone = normalizeEgyptPhone(String(body.phone || ''));
  const accessCode = String(body.accessCode || '').trim().toUpperCase();

  if (phone.length < 10 || accessCode.length < 4) {
    return jsonResponse(
      { ok: false, error: 'اكتب رقم الموبايل وكود التفعيل بشكل صحيح.' },
      400
    );
  }

  try {
    const buyer = await DB.prepare(
      `SELECT id, phone, plan, full_name FROM buyers
       WHERE phone = ?1 AND access_code = ?2 AND status = 'active'
       LIMIT 1`
    )
      .bind(phone, accessCode)
      .first<Pick<BuyerRow, 'id' | 'phone' | 'plan' | 'full_name'>>();

    if (!buyer) {
      return jsonResponse(
        {
          ok: false,
          error: 'الرقم أو كود التفعيل غير مطابق. تأكد من الكود اللي استلمته على واتساب.',
        },
        401
      );
    }

    context.waitUntil(
      DB.prepare('UPDATE buyers SET last_verified_at = ?1 WHERE id = ?2')
        .bind(new Date().toISOString(), buyer.id)
        .run()
        .catch(() => undefined)
    );

    const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 365;
    const token = await signToken(
      {
        buyerId: buyer.id,
        phone: buyer.phone,
        plan: buyer.plan || 'full-pack',
        exp,
      },
      tokenSecret
    );

    return jsonResponse(
      {
        ok: true,
        token,
        buyer: {
          phone: buyer.phone,
          plan: buyer.plan || 'full-pack',
          fullName: buyer.full_name || null,
        },
      },
      200
    );
  } catch {
    return jsonResponse(
      {
        ok: false,
        error: 'حصل خطأ غير متوقع أثناء التحقق. جرب تاني أو راسلنا على واتساب.',
      },
      500
    );
  }
}
