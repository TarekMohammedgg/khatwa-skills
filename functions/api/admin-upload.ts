import {
  getTokenSecret,
  jsonResponse,
  verifyScopedFileParams,
  type PagesContext,
} from './_shared';

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB

export async function onRequestPut(context: PagesContext): Promise<Response> {
  const { BUCKET } = context.env;
  const tokenSecret = getTokenSecret(context.env);

  if (!BUCKET || !tokenSecret) {
    return jsonResponse({ ok: false, error: 'التخزين R2 غير مضبوط حالياً.' }, 503);
  }

  const url = new URL(context.request.url);
  const verified = await verifyScopedFileParams(url, ['upload'], tokenSecret);
  if (!verified || !verified.key.startsWith('skills/')) {
    return jsonResponse({ ok: false, error: 'رابط الرفع غير صالح أو انتهت صلاحيته.' }, 403);
  }

  const declaredLen = Number(context.request.headers.get('Content-Length') || '0');
  if (declaredLen > MAX_UPLOAD_BYTES) {
    return jsonResponse({ ok: false, error: 'حجم الملف أكبر من الحد المسموح (50MB).' }, 413);
  }

  try {
    const buffer = await context.request.arrayBuffer();
    if (buffer.byteLength === 0) {
      return jsonResponse({ ok: false, error: 'الملف فاضي.' }, 400);
    }
    if (buffer.byteLength > MAX_UPLOAD_BYTES) {
      return jsonResponse({ ok: false, error: 'حجم الملف أكبر من الحد المسموح (50MB).' }, 413);
    }

    const contentType =
      context.request.headers.get('Content-Type') || 'application/octet-stream';

    await BUCKET.put(verified.key, buffer, {
      httpMetadata: { contentType },
    });

    return jsonResponse(
      { ok: true, storagePath: verified.key, size: buffer.byteLength },
      200
    );
  } catch {
    return jsonResponse({ ok: false, error: 'فشل حفظ الملف على Cloudflare R2.' }, 500);
  }
}
