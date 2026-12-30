import {
  getTokenSecret,
  jsonResponse,
  verifyScopedFileParams,
  type PagesContext,
} from './_shared';

function sanitizeDownloadName(name: string, fallbackKey: string): string {
  const raw = (name || fallbackKey.split('/').pop() || 'khatwa-skill.skill').trim();
  return raw.replace(/[\r\n"\\;/]+/g, '_').slice(0, 140) || 'khatwa-skill.skill';
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const { BUCKET } = context.env;
  const tokenSecret = getTokenSecret(context.env);
  if (!BUCKET || !tokenSecret) {
    return jsonResponse({ ok: false, error: 'التخزين غير مضبوط حالياً.' }, 503);
  }

  const url = new URL(context.request.url);
  const verified = await verifyScopedFileParams(url, ['download', 'receipt'], tokenSecret);
  if (!verified) {
    return jsonResponse({ ok: false, error: 'الرابط غير صالح أو انتهت صلاحيته.' }, 403);
  }

  if (verified.purpose === 'download' && !verified.key.startsWith('skills/')) {
    return jsonResponse({ ok: false, error: 'مسار الملف غير مصرح به.' }, 403);
  }
  if (verified.purpose === 'receipt' && !verified.key.startsWith('receipts/')) {
    return jsonResponse({ ok: false, error: 'مسار الإيصال غير مصرح به.' }, 403);
  }

  const object = await BUCKET.get(verified.key);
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

  if (verified.purpose === 'download') {
    const fileName = sanitizeDownloadName(verified.name, verified.key);
    headers.set('Content-Disposition', `attachment; filename="${fileName}"`);
  } else {
    headers.set('Content-Disposition', 'inline');
  }

  return new Response(object.body, { status: 200, headers });
}

export async function onRequestHead(context: PagesContext): Promise<Response> {
  const { BUCKET } = context.env;
  const tokenSecret = getTokenSecret(context.env);
  if (!BUCKET || !tokenSecret) {
    return new Response(null, { status: 503 });
  }

  const url = new URL(context.request.url);
  const verified = await verifyScopedFileParams(url, ['download', 'receipt'], tokenSecret);
  if (!verified) {
    return new Response(null, { status: 403 });
  }

  const head = await BUCKET.head(verified.key);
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
