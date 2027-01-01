import { jsonResponse, type PagesContext } from './_shared';

const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const { DB } = context.env;
  if (!DB) {
    return jsonResponse({ ok: false, error: 'متابعة الطلب غير متاحة حالياً.' }, 503);
  }

  const url = new URL(context.request.url);
  const requestId = String(url.searchParams.get('requestId') || '').trim();

  if (!UUID_V4_REGEX.test(requestId)) {
    return jsonResponse({ ok: false, error: 'معرّف متابعة الطلب غير صالح.' }, 400);
  }

  try {
    // Strictly select only non-PII status fields; never query or return phone, name, receipt, transfer_ref, buyer_id, notes, or access_code.
    const row = await DB.prepare(
      `SELECT id, status, amount_egp, payment_method, created_at, reviewed_at
       FROM payment_requests
       WHERE id = ?1
       LIMIT 1`
    )
      .bind(requestId)
      .first<{
        id: string;
        status: 'pending' | 'approved' | 'rejected';
        amount_egp: number;
        payment_method: 'vodafone_cash' | 'instapay';
        created_at: string;
        reviewed_at: string | null;
      }>();

    if (!row) {
      return jsonResponse({ ok: false, error: 'الطلب غير موجود.' }, 404);
    }

    const skillsRes = await DB.prepare(
      `SELECT prs.skill_id, s.short_title, s.title
       FROM payment_request_skills prs
       LEFT JOIN skills s ON s.id = prs.skill_id
       WHERE prs.payment_request_id = ?1
       ORDER BY s.sort_order ASC, prs.skill_id ASC`
    )
      .bind(row.id)
      .all<{ skill_id: string; short_title: string | null; title: string | null }>();

    const skillRows = skillsRes.results || [];

    return jsonResponse(
      {
        ok: true,
        request: {
          requestId: row.id,
          status: row.status,
          amountEgp: row.amount_egp,
          paymentMethod: row.payment_method,
          skillIds: skillRows.map((s) => s.skill_id),
          skillTitles: skillRows.map((s) => s.short_title || s.title || s.skill_id),
          createdAt: row.created_at,
          reviewedAt: row.reviewed_at || null,
        },
      },
      200
    );
  } catch {
    return jsonResponse({ ok: false, error: 'تعذّر قراءة حالة الطلب حالياً.' }, 500);
  }
}
