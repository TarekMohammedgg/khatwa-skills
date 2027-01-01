import {
  getTokenSecret,
  isSafeR2Key,
  isValidEgyptPhone,
  jsonResponse,
  normalizeEgyptPhone,
  readJsonBody,
  resolveSkillStorageKey,
  toBase64Url,
  validateAvailableSkillSelection,
  type Env,
  type PagesContext,
} from './_shared';

export function gateway(env: Env) {
  const {
    PAYMOB_MODE: mode,
    PAYMOB_SECRET_KEY: secret,
    PAYMOB_PUBLIC_KEY: key,
    PAYMOB_HMAC_SECRET: hmac,
    PAYMOB_INTEGRATION_IDS: ids,
    CHECKOUT_ORIGIN: origin,
  } = env;
  if (
    !origin ||
    !/^https:\/\/[a-z0-9.-]+$/i.test(origin) ||
    !getTokenSecret(env) ||
    !ids ||
    !/^\d+(,\d+)*$/.test(ids) ||
    !hmac ||
    !mode ||
    !['live', 'test'].includes(mode) ||
    (!secret?.startsWith('egy_sk_' + mode + '_') && !secret?.startsWith('sk_' + mode + '_')) ||
    (!key?.startsWith('egy_pk_' + mode + '_') && !key?.startsWith('pk_' + mode + '_'))
  )
    return null;
  if (mode === 'test' && origin === 'https://khatwa-skills.pages.dev') return null;
  return {
    mode,
    origin,
    key,
    hmac,
    merchant: 'paymob',
    methods: ids.split(',').map(Number),
    headers: { Authorization: 'Token ' + secret, 'Content-Type': 'application/json' },
    api: 'https://accept.paymob.com/v1/intention/',
  };
}

export async function digest(value: string) {
  return toBase64Url(
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))),
  );
}

export function onRequestGet({ env, request }: PagesContext) {
  return jsonResponse({ enabled: gateway(env)?.origin === new URL(request.url).origin });
}

export async function onRequestPost({ env, request }: PagesContext) {
  const cfg = gateway(env);
  if (!cfg || cfg.origin !== new URL(request.url).origin)
    return jsonResponse({ ok: false, error: 'الدفع الإلكتروني غير متاح حاليًا.' }, 503);
  try {
    const body = await readJsonBody(request);
    const name = String(body.fullName || '').trim().split(/\s+/);
    if(name.length<2 || name.join(' ').length>100)
      return jsonResponse({ok:false,error:'اكتب الاسم الأول واسم العائلة.'},400);
    const phone = normalizeEgyptPhone(String(body.phone || ''));
    if (!isValidEgyptPhone(phone))
      return jsonResponse({ ok: false, error: 'اكتب رقم موبايل مصري صحيح.' }, 400);
    const selection = await validateAvailableSkillSelection(env.DB, body.skillIds);
    if (!selection.ok) return jsonResponse({ ok: false, error: selection.error }, selection.status);
    const amount = selection.canonicalAmount;
    if (body.amountEgp !== amount)
      return jsonResponse({ ok: false, error: 'راجع سعر الباقة.' }, 400);
    for (const id of selection.skillIds) {
      const skill = await env.DB.prepare('SELECT storage_path,file_name FROM skills WHERE id=?')
        .bind(id)
        .first<{ file_name: string; storage_path: string | null }>();
      const key = skill && resolveSkillStorageKey(skill);
      if (!key || !isSafeR2Key(key) || !key.startsWith('skills/') || !(await env.BUCKET.head(key)))
        return jsonResponse(
          { ok: false, error: 'ملف المهارة غير متاح دلوقتي. متمّش خصم أي مبلغ.' },
          409,
        );
    }
    const orderId = crypto.randomUUID();
    const claim = toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
    const response = await fetch(cfg.api, {
      method: 'POST',
      headers: cfg.headers,
      redirect: 'error',
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        amount: amount * 100,
        currency: 'EGP',
        payment_methods: cfg.methods,
        items: [
          {
            name: 'Khatwa Skills',
            amount: amount * 100,
            quantity: 1,
            description: selection.skillIds.join(', '),
          },
        ],
        billing_data: { first_name: name[0], last_name: name.slice(1).join(' '), phone_number: '+2' + phone, country: 'EG' },
        special_reference: orderId,
        notification_url: cfg.origin + '/api/checkout-notify',
        redirection_url: cfg.origin + '/?checkout=' + orderId,
        expiration: 1800,
      }),
    });
    if (!response.ok) throw Error();
    const result = (await response.json()) as { intention_order_id: number; client_secret: string };
    if (!Number.isSafeInteger(result.intention_order_id) || !result.client_secret) throw Error();
    const sessionId = String(result.intention_order_id);
    const url = new URL('https://accept.paymob.com/unifiedcheckout/');
    url.searchParams.set('publicKey', cfg.key);
    url.searchParams.set('clientSecret', result.client_secret);
    await env.DB.prepare(
      'INSERT INTO checkout_orders(id,session_id,mode,merchant,phone,amount,skills,claim_hash) VALUES (?,?,?,?,?,?,?,?)',
    )
      .bind(
        orderId,
        sessionId,
        cfg.mode,
        cfg.merchant,
        phone,
        amount,
        JSON.stringify(selection.skillIds),
        await digest(claim),
      )
      .run();
    return jsonResponse({ ok: true, orderId, claim, url: url.href });
  } catch {
    return jsonResponse({ ok: false, error: 'تعذّر فتح صفحة الدفع. حاول تاني بعد شوية.' }, 502);
  }
}
