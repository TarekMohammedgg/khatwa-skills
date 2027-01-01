import { digest, gateway } from './checkout';
import {
  constantTimeStringEquals,
  getActiveBuyerSkillEntitlement,
  getTokenSecret,
  jsonResponse,
  readJsonBody,
  resolveSkillStorageKey,
  signScopedFileUrl,
  type PagesContext,
} from './_shared';

interface Order {
  id: string;
  session_id: string;
  merchant: string;
  mode: string;
  amount: number;
  phone: string;
  skills: string;
  claim_hash: string;
  provider_order: string | null;
  paid_at: string | null;
}

export async function reconcile({ env, request }: PagesContext, id: string, claim: string) {
  const cfg = gateway(env);
  const db = env.DB;
  const denied = jsonResponse(
    { ok: false, error: 'افتح الطلب من نفس المتصفح اللي دفعت منه.' },
    403,
  );
  if (!cfg || cfg.origin !== new URL(request.url).origin || !/^[a-f0-9-]{36}$/.test(id))
    return denied;
  const order = await db
    .prepare('SELECT * FROM checkout_orders WHERE id=? AND merchant=? AND mode=?')
    .bind(id, cfg.merchant, cfg.mode)
    .first<Order>();
  if (!order || !(await constantTimeStringEquals(await digest(claim), order.claim_hash)))
    return denied;
  const ids: string[] = JSON.parse(order.skills);
  if (!order.paid_at)
    return jsonResponse({ ok: true, status: order.provider_order ? 'failed' : 'pending' });
  const buyer = await db
    .prepare("SELECT access_code FROM buyers WHERE id=? AND status='active'")
    .bind(id)
    .first<{ access_code: string }>();
  if (!buyer) return denied;
  const files = [];
  for (const skillId of ids) {
    const skill = await getActiveBuyerSkillEntitlement(db, id, skillId);
    if (!skill) return denied;
    const downloadUrl = await signScopedFileUrl(
      cfg.origin,
      {
        purpose: 'download',
        key: resolveSkillStorageKey(skill),
        name: skill.file_name,
        buyerId: id,
        skillId,
        ttlSeconds: 600,
      },
      getTokenSecret(env)!,
    );
    files.push({ skillId, fileName: skill.file_name, downloadUrl });
  }
  return jsonResponse({ ok: true, status: 'approved', files, accessCode: buyer.access_code });
}

export async function onRequestPost(ctx: PagesContext) {
  try {
    const body = await readJsonBody(ctx.request);
    return await reconcile(ctx, String(body.orderId || ''), String(body.claim || ''));
  } catch {
    return jsonResponse(
      { ok: false, error: 'تعذّر تأكيد الدفع دلوقتي. جرّب التحقق تاني من غير ما تدفع مرة تانية.' },
      503,
    );
  }
}
