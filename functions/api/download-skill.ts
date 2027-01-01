import {
  getActiveBuyerSkillEntitlement,
  getTokenSecret,
  isSafeR2Key,
  jsonResponse,
  readJsonBody,
  resolveSkillStorageKey,
  signScopedFileUrl,
  verifyToken,
  type PagesContext,
} from './_shared';

interface BuyerTokenPayload {
  buyerId?: string;
  phone?: string;
  exp?: number;
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const { DB, BUCKET } = context.env;
  const tokenSecret = getTokenSecret(context.env);

  if (!DB || !BUCKET || !tokenSecret) {
    return jsonResponse(
      {
        ok: false,
        error: 'التحميل المباشر بيتفعل دلوقتي — تواصل معنا واتساب وهنبعتلك الملف فوراً.',
      },
      503
    );
  }

  const body = await readJsonBody<{
    token?: string;
    skillId?: string;
    fileName?: string;
  }>(context.request);

  const token = String(body.token || '').trim();
  const skillId = String(body.skillId || '').trim();
  const fallbackFileName = String(body.fileName || '').trim();

  const payload = await verifyToken<BuyerTokenPayload>(token, tokenSecret);
  if (!payload?.buyerId) {
    return jsonResponse(
      { ok: false, error: 'انتهت صلاحية الجلسة. ادخل رقمك وكود التفعيل مرة تانية.' },
      401
    );
  }

  if (!skillId && !fallbackFileName) {
    return jsonResponse({ ok: false, error: 'حدد المهارة المطلوب تحميلها.' }, 400);
  }

  try {
    const activeBuyer = await DB.prepare(
      `SELECT id FROM buyers WHERE id = ?1 AND status = 'active' LIMIT 1`
    )
      .bind(payload.buyerId)
      .first<{ id: string }>();

    if (!activeBuyer) {
      return jsonResponse(
        {
          ok: false,
          code: 'BUYER_REVOKED',
          error: 'الكود غير مفعل حالياً. تواصل معنا على واتساب للمساعدة.',
        },
        403
      );
    }

    // Resolve strictly from the skills table — never allow raw R2 filename fallback.
    const skill = skillId
      ? await DB.prepare(
          'SELECT id, file_name, storage_path FROM skills WHERE id = ?1 LIMIT 1'
        )
          .bind(skillId)
          .first<{ id: string; file_name: string; storage_path: string | null }>()
      : await DB.prepare(
          'SELECT id, file_name, storage_path FROM skills WHERE file_name = ?1 LIMIT 1'
        )
          .bind(fallbackFileName)
          .first<{ id: string; file_name: string; storage_path: string | null }>();

    if (!skill) {
      return jsonResponse(
        { ok: false, error: 'المهارة المطلوبة غير موجودة في الكتالوج.' },
        404
      );
    }

    // Enforce exact active buyer + DB skill entitlement.
    const entitled = await getActiveBuyerSkillEntitlement(DB, activeBuyer.id, skill.id);
    if (!entitled) {
      return jsonResponse(
        {
          ok: false,
          code: 'NOT_ENTITLED',
          error: 'المهارة دي مش ضمن باقتك الحالية — تقدر تطلبها من صفحة الدفع.',
        },
        403
      );
    }

    const objectPath = resolveSkillStorageKey(entitled);
    const downloadDisplayName = entitled.file_name || 'khatwa-skill.skill';

    if (!isSafeR2Key(objectPath) || !objectPath.startsWith('skills/')) {
      return jsonResponse({ ok: false, error: 'اسم الملف غير صالح.' }, 400);
    }

    const head = await BUCKET.head(objectPath);
    if (!head) {
      return jsonResponse(
        {
          ok: false,
          error: 'ملف المهارة لسه ماترَفعش على السيرفر — راسلنا على واتساب وهنبعتهولك فوراً.',
        },
        404
      );
    }

    const origin = new URL(context.request.url).origin;
    const downloadUrl = await signScopedFileUrl(
      origin,
      {
        purpose: 'download',
        key: objectPath,
        name: downloadDisplayName,
        ttlSeconds: 60,
        buyerId: activeBuyer.id,
        skillId: entitled.id,
      },
      tokenSecret
    );

    context.waitUntil(
      DB.prepare('INSERT INTO download_logs (id, buyer_id, file_name) VALUES (?1, ?2, ?3)')
        .bind(crypto.randomUUID(), activeBuyer.id, downloadDisplayName)
        .run()
        .catch(() => undefined)
    );

    return jsonResponse({ ok: true, downloadUrl }, 200);
  } catch {
    return jsonResponse(
      { ok: false, error: 'حصل خطأ أثناء تجهيز رابط التحميل. جرب تاني أو تواصل معنا واتساب.' },
      500
    );
  }
}
