import {
  getTokenSecret,
  isSafeR2Key,
  jsonResponse,
  readJsonBody,
  signScopedFileUrl,
  verifyToken,
  type PagesContext,
} from './_shared';

interface BuyerTokenPayload {
  buyerId?: string;
  phone?: string;
  plan?: string;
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

  try {
    const activeBuyer = await DB.prepare(
      `SELECT id FROM buyers WHERE id = ?1 AND status = 'active' LIMIT 1`
    )
      .bind(payload.buyerId)
      .first<{ id: string }>();

    if (!activeBuyer) {
      return jsonResponse(
        { ok: false, error: 'الكود غير مفعل حالياً. تواصل معنا على واتساب للمساعدة.' },
        403
      );
    }

    let objectPath = fallbackFileName ? `skills/${fallbackFileName}` : '';
    let downloadDisplayName = fallbackFileName || 'khatwa-skill.skill';

    if (skillId) {
      const skill = await DB.prepare(
        'SELECT id, file_name, storage_path FROM skills WHERE id = ?1 LIMIT 1'
      )
        .bind(skillId)
        .first<{ id: string; file_name: string; storage_path: string | null }>();

      if (skill) {
        downloadDisplayName = skill.file_name || downloadDisplayName;
        if (skill.storage_path) {
          objectPath = skill.storage_path.startsWith('skills/')
            ? skill.storage_path
            : `skills/${skill.storage_path}`;
        } else if (skill.file_name) {
          objectPath = `skills/${skill.file_name}`;
        }
      }
    }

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
      },
      tokenSecret
    );

    context.waitUntil(
      DB.prepare('INSERT INTO download_logs (id, buyer_id, file_name) VALUES (?1, ?2, ?3)')
        .bind(crypto.randomUUID(), payload.buyerId, downloadDisplayName)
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
