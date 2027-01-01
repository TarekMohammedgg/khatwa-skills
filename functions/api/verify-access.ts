import {
  getBuyerOwnedSkillIds,
  getTokenSecret,
  jsonResponse,
  normalizeEgyptPhone,
  readJsonBody,
  signToken,
  verifyToken,
  type BuyerRow,
  type PagesContext,
} from './_shared';

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const { DB } = context.env;
  const tokenSecret = getTokenSecret(context.env);

  if (!DB || !tokenSecret) {
    return jsonResponse({ ok: false, error: 'التحقق غير متاح حالياً.' }, 503);
  }

  const auth = context.request.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) {
    return jsonResponse({ ok: false, error: 'انتهت جلسة التفعيل.' }, 401);
  }

  const token = auth.slice(7).trim();
  const payload = await verifyToken<{ buyerId?: string; exp?: number }>(token, tokenSecret);
  if (!payload?.buyerId) {
    return jsonResponse({ ok: false, error: 'انتهت جلسة التفعيل.' }, 401);
  }

  try {
    const buyer = await DB.prepare(
      `SELECT id, COALESCE((SELECT phone FROM checkout_orders WHERE id=buyers.id),phone) AS phone, plan, full_name FROM buyers
       WHERE id = ?1 AND status = 'active'
       LIMIT 1`
    )
      .bind(payload.buyerId)
      .first<Pick<BuyerRow, 'id' | 'phone' | 'plan' | 'full_name'>>();

    if (!buyer) {
      return jsonResponse(
        {
          ok: false,
          code: 'BUYER_REVOKED',
          error: 'الكود غير مفعل حالياً. تواصل معنا على واتساب للمساعدة.',
        },
        403
      );
    }

    const ownedSkillIds = await getBuyerOwnedSkillIds(DB, buyer.id);

    return jsonResponse(
      {
        ok: true,
        buyer: {
          phone: buyer.phone,
          plan: buyer.plan || 'selected-skills',
          fullName: buyer.full_name || null,
          ownedSkillIds,
        },
      },
      200
    );
  } catch {
    return jsonResponse({ ok: false, error: 'تعذّر تحديث صلاحيات حسابك حالياً.' }, 500);
  }
}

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
      `SELECT id, COALESCE((SELECT phone FROM checkout_orders WHERE id=buyers.id),phone) AS phone, plan, full_name FROM buyers
       WHERE (phone = ?1 OR id IN (SELECT id FROM checkout_orders WHERE phone=?1 AND paid_at IS NOT NULL)) AND access_code = ?2 AND status = 'active'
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

    const ownedSkillIds = await getBuyerOwnedSkillIds(DB, buyer.id);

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
          plan: buyer.plan || 'selected-skills',
          fullName: buyer.full_name || null,
          ownedSkillIds,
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
