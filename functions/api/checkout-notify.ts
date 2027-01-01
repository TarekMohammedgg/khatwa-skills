import { gateway } from './checkout';
import { jsonResponse, readJsonBody, type PagesContext } from './_shared';

interface Transaction {
  id: number;
  order: { id: number };
  amount_cents: number;
  created_at: string;
  currency: string;
  error_occured: boolean;
  has_parent_transaction: boolean;
  integration_id: number;
  is_3d_secure: boolean;
  is_auth: boolean;
  is_capture: boolean;
  is_refunded: boolean;
  is_standalone_payment: boolean;
  is_voided: boolean;
  owner: number;
  pending: boolean;
  source_data: { pan: string; sub_type: string; type: string };
  success: boolean;
}

// Paymob transaction processed callback. Only signed fields may determine fulfillment.
async function authentic(p: Transaction, hmac: string, secret: string) {
  if (!/^[a-f0-9]{128}$/i.test(hmac) || !p?.order?.id || !p.source_data) return false;
  const fields = [
    p.amount_cents,
    p.created_at,
    p.currency,
    p.error_occured,
    p.has_parent_transaction,
    p.id,
    p.integration_id,
    p.is_3d_secure,
    p.is_auth,
    p.is_capture,
    p.is_refunded,
    p.is_standalone_payment,
    p.is_voided,
    p.order.id,
    p.owner,
    p.pending,
    p.source_data.pan,
    p.source_data.sub_type,
    p.source_data.type,
    p.success,
  ];
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-512' },
    false,
    ['verify'],
  );
  return crypto.subtle.verify(
    'HMAC',
    key,
    Uint8Array.from(hmac.match(/../g)!, (x) => parseInt(x, 16)),
    enc.encode(fields.join('')),
  );
}

export async function onRequestPost({ env, request }: PagesContext) {
  const cfg = gateway(env);
  const db = env.DB;
  const url = new URL(request.url);
  const denied = jsonResponse({ ok: false }, 403);
  if (!cfg || cfg.origin !== url.origin) return denied;
  const { obj: p, type } = await readJsonBody<{ type: string; obj: Transaction }>(request);
  if (
    type !== 'TRANSACTION' ||
    !(await authentic(p, url.searchParams.get('hmac') || '', cfg.hmac)) ||
    !cfg.methods.includes(p.integration_id) ||
    p.currency !== 'EGP' ||
    !Number.isSafeInteger(p.id)
  )
    return denied;
  const order = await db
    .prepare('SELECT * FROM checkout_orders WHERE session_id=? AND merchant=? AND mode=?')
    .bind(String(p.order.id), cfg.merchant, cfg.mode)
    .first<{
      id: string;
      amount: number;
      skills: string;
      paid_at: string | null;
      provider_order: string | null;
    }>();
  if (!order || p.amount_cents !== order.amount * 100) return denied;
  const id = order.id;
  if (p.is_voided === true || p.is_refunded === true) {
    if (order.provider_order === String(p.id))
      await db
        .prepare("UPDATE buyers SET status='revoked' WHERE id=? AND plan='paymob'")
        .bind(id)
        .run();
    await db
      .prepare(
        "UPDATE checkout_orders SET provider_order='cancelled:'||id WHERE id=? AND paid_at IS NULL",
      )
      .bind(id)
      .run();
    return jsonResponse({ ok: true });
  }
  if (order.paid_at || p.pending !== false) return jsonResponse({ ok: true });
  if (
    p.success !== true ||
    p.error_occured !== false ||
    p.is_auth !== false ||
    p.is_voided !== false ||
    p.is_refunded !== false ||
    p.has_parent_transaction !== false ||
    p.is_standalone_payment !== true
  ) {
    await db
      .prepare(
        "UPDATE checkout_orders SET provider_order='failed:'||id WHERE id=? AND paid_at IS NULL AND provider_order IS NULL",
      )
      .bind(id)
      .run();
    return jsonResponse({ ok: true });
  }
  const eligible = "paid_at IS NULL AND (provider_order IS NULL OR provider_order LIKE 'failed:%')";
  const ids: string[] = JSON.parse(order.skills);
  if (!order.paid_at) {
    const code = 'KHATWA-' + crypto.randomUUID().replaceAll('-', '').slice(0, 20).toUpperCase();
    const batch = [
      db
        .prepare(
          `INSERT INTO buyers(id,phone,access_code,plan,notes) SELECT ?,?,?,'paymob',? WHERE EXISTS (SELECT 1 FROM checkout_orders WHERE id=? AND ${eligible})`,
        )
        .bind(id, 'order:' + id, code, 'Paymob ' + order.amount + ' EGP / ' + p.id, id),
      ...ids.map((skill) =>
        db
          .prepare(
            `INSERT INTO buyer_skills(buyer_id,skill_id) SELECT ?,? WHERE EXISTS (SELECT 1 FROM checkout_orders WHERE id=? AND ${eligible})`,
          )
          .bind(id, skill, id),
      ),
      db
        .prepare(
          `UPDATE checkout_orders SET paid_at=CURRENT_TIMESTAMP,provider_order=? WHERE id=? AND ${eligible}`,
        )
        .bind(String(p.id), id),
    ];
    await db.batch!(batch);
  }

  return jsonResponse({ ok: true });
}
