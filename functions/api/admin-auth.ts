import {
  constantTimeStringEquals,
  getTokenSecret,
  jsonResponse,
  readJsonBody,
  signToken,
  type PagesContext,
} from './_shared';

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const adminPassword = context.env.ADMIN_PASSWORD;
  const tokenSecret = getTokenSecret(context.env);

  if (!adminPassword || !tokenSecret) {
    return jsonResponse(
      {
        ok: false,
        error: 'لازم تضيف ADMIN_PASSWORD في إعدادات Cloudflare Pages الأول.',
      },
      503
    );
  }

  const body = await readJsonBody<{ password?: string }>(context.request);
  const provided = String(body.password || '');

  if (!provided || !(await constantTimeStringEquals(provided, adminPassword))) {
    return jsonResponse({ ok: false, error: 'كلمة السر غير صحيحة.' }, 401);
  }

  const token = await signToken(
    {
      role: 'admin',
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7, // 7 days
    },
    tokenSecret
  );

  return jsonResponse({ ok: true, token }, 200);
}
