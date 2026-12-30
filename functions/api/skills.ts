import {
  formatDbSkillForApi,
  jsonResponse,
  type DbSkillRow,
  type PagesContext,
} from './_shared';

export async function onRequestGet(context: PagesContext): Promise<Response> {
  if (!context.env.DB) {
    return jsonResponse({ ok: false, error: 'قاعدة البيانات D1 غير مربوطة.' }, 503);
  }

  try {
    const { results } = await context.env.DB.prepare(
      'SELECT * FROM skills ORDER BY sort_order ASC, created_at DESC'
    ).all<DbSkillRow>();

    const skills = (results || []).map(formatDbSkillForApi);
    return jsonResponse(
      { ok: true, skills },
      200,
      { 'Cache-Control': 'public, max-age=15, stale-while-revalidate=60' }
    );
  } catch {
    return jsonResponse({ ok: false, error: 'تعذّر تحميل المهارات حالياً.' }, 500);
  }
}
