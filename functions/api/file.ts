import {
  getActiveBuyerSkillEntitlement,
  getTokenSecret,
  jsonResponse,
  resolveSkillStorageKey,
  verifyScopedFileParams,
  type PagesContext,
} from './_shared';

function sanitizeDownloadName(name: string, fallbackKey: string): string {
  const raw = (name || fallbackKey.split('/').pop() || 'khatwa-skill.skill').trim();
  return raw.replace(/[\r\n"\\;/]+/g, '_').slice(0, 140) || 'khatwa-skill.skill';
}

async function authorizeScopedFileRequest(
  context: PagesContext
): Promise<
  | {
      ok: true;
      verified: {
        purpose: 'download' | 'admin-download' | 'receipt';
        key: string;
        name: string;
        buyerId: string;
        skillId: string;
      };
    }
  | { ok: false; status: number; error: string }
> {
  const { DB, BUCKET } = context.env;
  const tokenSecret = getTokenSecret(context.env);
  if (!BUCKET || !tokenSecret) {
    return { ok: false, status: 503, error: 'التخزين غير مضبوط حالياً.' };
  }

  const url = new URL(context.request.url);
  const verified = await verifyScopedFileParams(
    url,
    ['download', 'admin-download', 'receipt'],
    tokenSecret
  );
  if (!verified) {
    return { ok: false, status: 403, error: 'الرابط غير صالح أو انتهت صلاحيته.' };
  }

  if (
    (verified.purpose === 'download' || verified.purpose === 'admin-download') &&
    !verified.key.startsWith('skills/')
  ) {
    return { ok: false, status: 403, error: 'مسار الملف غير مصرح به.' };
  }
  if (verified.purpose === 'receipt' && !verified.key.startsWith('receipts/')) {
    return { ok: false, status: 403, error: 'مسار الإيصال غير مصرح به.' };
  }

  // Recheck live DB entitlement & active status (handles revoke or entitlement loss immediately).
  if (verified.purpose === 'download') {
    if (!DB) {
      return { ok: false, status: 503, error: 'قاعدة البيانات غير متاحة حالياً.' };
    }
    const entitled = await getActiveBuyerSkillEntitlement(DB, verified.buyerId, verified.skillId);
    if (!entitled) {
      return { ok: false, status: 403, error: 'صلاحية تحميل المهارة غير مفعلة حالياً.' };
    }
    const expectedKey = resolveSkillStorageKey(entitled);
    if (expectedKey !== verified.key) {
      return { ok: false, status: 403, error: 'رابط الملف لم يعد مطابقاً للمهارة.' };
    }
  }

  return {
    ok: true,
    verified: {
      purpose: verified.purpose as 'download' | 'admin-download' | 'receipt',
      key: verified.key,
      name: verified.name,
      buyerId: verified.buyerId,
      skillId: verified.skillId,
    },
  };
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const auth = await authorizeScopedFileRequest(context);
  if (!auth.ok) {
    return jsonResponse({ ok: false, error: auth.error }, auth.status);
  }

  const { verified } = auth;
  const object = await context.env.BUCKET.get(verified.key);
  if (!object) {
    return jsonResponse({ ok: false, error: 'الملف غير موجود.' }, 404);
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  if (!headers.get('Content-Type')) {
    headers.set(
      'Content-Type',
      verified.purpose === 'receipt' ? 'image/jpeg' : 'application/octet-stream'
    );
  }
  headers.set('Cache-Control', 'private, no-store');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Content-Length', String(object.size));

  if (verified.purpose === 'download' || verified.purpose === 'admin-download') {
    const fileName = sanitizeDownloadName(verified.name, verified.key);
    headers.set('Content-Disposition', `attachment; filename="${fileName}"`);
  } else {
    headers.set('Content-Disposition', 'inline');
  }

  return new Response(object.body, { status: 200, headers });
}

export async function onRequestHead(context: PagesContext): Promise<Response> {
  const auth = await authorizeScopedFileRequest(context);
  if (!auth.ok) {
    return new Response(null, { status: auth.status });
  }

  const head = await context.env.BUCKET.head(auth.verified.key);
  if (!head) {
    return new Response(null, { status: 404 });
  }

  const headers = new Headers({
    'Cache-Control': 'private, no-store',
    'Content-Length': String(head.size),
    'X-Content-Type-Options': 'nosniff',
  });
  return new Response(null, { status: 200, headers });
}
