import {
  generateUniqueKhatwaCode,
  getAllowedPendingRequestPrices,
  getBuyerOwnedSkillIds,
  getTokenSecret,
  isValidEgyptPhone,
  jsonResponse,
  normalizeEgyptPhone,
  readJsonBody,
  signScopedFileUrl,
  validateAvailableSkillSelection,
  validateReceiptPayload,
  verifyAdminRequest,
  type BuyerRow,
  type PagesContext,
  type PaymentRequestRow,
} from './_shared';

function isUniqueConstraintError(err: unknown, fragment?: string): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  if (!/UNIQUE constraint|SQLITE_CONSTRAINT_UNIQUE/i.test(msg)) return false;
  return fragment ? msg.includes(fragment) : true;
}

function sameSkillSet(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const setA = new Set(a);
  return b.every((id) => setA.has(id));
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const { DB } = context.env;
  const tokenSecret = getTokenSecret(context.env);

  if (!DB || !tokenSecret) {
    return jsonResponse({ ok: false, error: 'قاعدة البيانات D1 غير مربوطة على Cloudflare Pages.' }, 503);
  }

  if (!(await verifyAdminRequest(context.request, context.env))) {
    return jsonResponse({ ok: false, error: 'جلسة الإدارة انتهت — سجّل دخول مرة تانية.' }, 401);
  }

  try {
    const [reqQuery, buyersQuery, reqSkillsQuery, buyerSkillsQuery] = await Promise.all([
      DB.prepare(
        `SELECT pr.*, b.access_code AS buyer_access_code
         FROM payment_requests pr
         LEFT JOIN buyers b ON b.id = pr.buyer_id
         WHERE pr.status = 'pending'
            OR pr.id IN (
              SELECT id FROM payment_requests
              WHERE status != 'pending'
              ORDER BY created_at DESC
              LIMIT 80
            )
         ORDER BY CASE WHEN pr.status = 'pending' THEN 0 ELSE 1 END ASC, pr.created_at DESC`
      ).all<PaymentRequestRow & { buyer_access_code: string | null }>(),
      DB.prepare('SELECT b.*,c.phone AS checkout_phone FROM buyers b LEFT JOIN checkout_orders c ON c.id=b.id ORDER BY b.created_at DESC LIMIT 150').all<BuyerRow>(),
      DB.prepare(
        `SELECT prs.payment_request_id, prs.skill_id, s.short_title, s.title
         FROM payment_request_skills prs
         LEFT JOIN skills s ON s.id = prs.skill_id
         ORDER BY s.sort_order ASC, prs.skill_id ASC`
      ).all<{
        payment_request_id: string;
        skill_id: string;
        short_title: string | null;
        title: string | null;
      }>(),
      DB.prepare(
        `SELECT bs.buyer_id, bs.skill_id, s.short_title, s.title
         FROM buyer_skills bs
         LEFT JOIN skills s ON s.id = bs.skill_id
         ORDER BY s.sort_order ASC, bs.granted_at ASC`
      ).all<{
        buyer_id: string;
        skill_id: string;
        short_title: string | null;
        title: string | null;
      }>(),
    ]);

    const requests = reqQuery.results || [];
    const buyers = (buyersQuery.results || []).map((b: BuyerRow & {checkout_phone?:string}) => ({...b,phone:b.checkout_phone || b.phone}));
    const origin = new URL(context.request.url).origin;

    const reqSkillIdsMap = new Map<string, string[]>();
    const reqSkillTitlesMap = new Map<string, string[]>();
    for (const row of reqSkillsQuery.results || []) {
      const ids = reqSkillIdsMap.get(row.payment_request_id) ?? [];
      ids.push(row.skill_id);
      reqSkillIdsMap.set(row.payment_request_id, ids);

      const titles = reqSkillTitlesMap.get(row.payment_request_id) ?? [];
      titles.push(row.short_title || row.title || row.skill_id);
      reqSkillTitlesMap.set(row.payment_request_id, titles);
    }

    const buyerSkillsMap = new Map<string, string[]>();
    const buyerSkillTitlesMap = new Map<string, string[]>();
    for (const row of buyerSkillsQuery.results || []) {
      const ids = buyerSkillsMap.get(row.buyer_id) ?? [];
      ids.push(row.skill_id);
      buyerSkillsMap.set(row.buyer_id, ids);

      const titles = buyerSkillTitlesMap.get(row.buyer_id) ?? [];
      titles.push(row.short_title || row.title || row.skill_id);
      buyerSkillTitlesMap.set(row.buyer_id, titles);
    }

    const enrichedRequests = await Promise.all(
      requests.map(async ({ buyer_access_code, ...r }) => {
        let receiptUrl: string | null = null;
        if (r.receipt_path) {
          const key = r.receipt_path.startsWith('receipts/')
            ? r.receipt_path
            : `receipts/${r.receipt_path}`;
          receiptUrl = await signScopedFileUrl(
            origin,
            { purpose: 'receipt', key, ttlSeconds: 300 },
            tokenSecret
          );
        }

        const skillIds = reqSkillIdsMap.get(r.id) ?? [];
        const skillTitles = reqSkillTitlesMap.get(r.id) ?? [];

        return {
          ...r,
          receipt_url: receiptUrl,
          access_code: buyer_access_code ?? null,
          skill_ids: skillIds,
          skill_titles: skillTitles,
          needs_skill_assignment: r.status === 'pending' && skillIds.length === 0,
        };
      })
    );

    const enrichedBuyers = buyers.map((b) => ({
      ...b,
      owned_skill_ids: buyerSkillsMap.get(b.id) ?? [],
      owned_skill_titles: buyerSkillTitlesMap.get(b.id) ?? [],
    }));

    return jsonResponse({ ok: true, requests: enrichedRequests, buyers: enrichedBuyers }, 200);
  } catch {
    return jsonResponse({ ok: false, error: 'تعذّر تحميل البيانات من Cloudflare D1.' }, 500);
  }
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const { DB, BUCKET } = context.env;
  const tokenSecret = getTokenSecret(context.env);

  if (!DB || !tokenSecret) {
    return jsonResponse({ ok: false, error: 'قاعدة البيانات D1 غير مربوطة على Cloudflare Pages.' }, 503);
  }

  if (!(await verifyAdminRequest(context.request, context.env))) {
    return jsonResponse({ ok: false, error: 'جلسة الإدارة انتهت — سجّل دخول مرة تانية.' }, 401);
  }

  const body = await readJsonBody<{
    action?: string;
    requestId?: string;
    buyerId?: string;
    status?: 'active' | 'revoked';
    fullName?: string;
    phone?: string;
    paymentMethod?: string;
    amountEgp?: number;
    skillIds?: unknown;
    transferRef?: string;
    transferVerified?: boolean;
    notes?: string;
    receiptBase64?: string;
    receiptMime?: string;
  }>(context.request);

  const getSkillTitlesByIds = async (ids: string[]): Promise<string[]> => {
    if (ids.length === 0) return [];
    const placeholders = ids.map((_, i) => `?${i + 1}`).join(', ');
    const res = await DB.prepare(
      `SELECT id, short_title, title FROM skills WHERE id IN (${placeholders})`
    )
      .bind(...ids)
      .all<{ id: string; short_title: string | null; title: string | null }>();
    const map = new Map((res.results || []).map((r) => [r.id, r.short_title || r.title || r.id]));
    return ids.map((id) => map.get(id) || id);
  };

  try {
    // 1) Approve a pending payment request -> grant ONLY its immutable selected skills
    if (body.action === 'approve_request' && body.requestId) {
      if (body.transferVerified !== true) {
        return jsonResponse(
          {
            ok: false,
            code: 'TRANSFER_VERIFICATION_REQUIRED',
            error: 'لازم تأكّد يدوي إنك راجعت وصول التحويل الفعلي على المحفظة أو إنستا باي قبل التفعيل.',
          },
          400
        );
      }

      const requestId = String(body.requestId).trim();
      const target = await DB.prepare('SELECT * FROM payment_requests WHERE id = ?1 LIMIT 1')
        .bind(requestId)
        .first<PaymentRequestRow>();

      if (!target) {
        return jsonResponse({ ok: false, error: 'الطلب غير موجود.' }, 404);
      }
      if (target.status !== 'pending') {
        return jsonResponse(
          {
            ok: false,
            error:
              target.status === 'approved'
                ? 'الطلب ده متفعّل بالفعل.'
                : 'الطلب ده مرفوض بالفعل ومينفعش يتفعّل.',
          },
          409
        );
      }

      const storedRes = await DB.prepare(
        `SELECT skill_id FROM payment_request_skills WHERE payment_request_id = ?1`
      )
        .bind(requestId)
        .all<{ skill_id: string }>();

      const storedSkillIds = (storedRes.results || []).map((r) => r.skill_id);
      const hasStoredSelection = storedSkillIds.length > 0;
      let skillIdsToGrant: string[] = [];

      if (hasStoredSelection) {
        // Prevent overriding immutable website selection during approval.
        if (body.skillIds !== undefined) {
          if (!Array.isArray(body.skillIds)) {
            return jsonResponse({ ok: false, error: 'لا يمكن تغيير المهارات المحفوظة للطلب.' }, 409);
          }
          const requestedIds = body.skillIds.map((id) => String(id || '').trim()).filter(Boolean);
          if (!sameSkillSet(storedSkillIds, requestedIds)) {
            return jsonResponse({ ok: false, error: 'لا يمكن تغيير المهارات المحفوظة للطلب.' }, 409);
          }
        }

        if (getAllowedPendingRequestPrices(storedSkillIds.length).length === 0) {
          return jsonResponse({ ok: false, error: 'اختيار المهارات المحفوظ في الطلب غير صالح.' }, 400);
        }

        const placeholders = storedSkillIds.map((_, i) => `?${i + 1}`).join(', ');
        const skillsCheck = await DB.prepare(
          `SELECT id, title, short_title, status FROM skills WHERE id IN (${placeholders})`
        )
          .bind(...storedSkillIds)
          .all<{ id: string; title: string; short_title: string | null; status: string }>();
        const rowById = new Map((skillsCheck.results || []).map((r) => [r.id, r]));
        for (const id of storedSkillIds) {
          const found = rowById.get(id);
          if (!found) {
            return jsonResponse({ ok: false, error: 'في مهارة مرتبطة بالطلب مش موجودة حالياً.' }, 400);
          }
          if (found.status !== 'available') {
            return jsonResponse(
              {
                ok: false,
                error: `المهارة «${found.short_title || found.title}» مش متاحة للشراء حالياً.`,
              },
              400
            );
          }
        }

        skillIdsToGrant = storedSkillIds;
      } else {
        // Preexisting pending request created before per-skill selections existed:
        // require explicit admin assignment of distinct available skills matching the request amount.
        if (body.skillIds === undefined) {
          return jsonResponse(
            {
              ok: false,
              code: 'NEEDS_SKILL_ASSIGNMENT',
              error: 'الطلب ده قديم ومفيهوش مهارات محددة — اختار المهارات المطابقة لسعر الطلب قبل الموافقة.',
            },
            400
          );
        }

        const assignment = await validateAvailableSkillSelection(DB, body.skillIds, 'legacy-assignment');
        if (!assignment.ok) {
          return jsonResponse({ ok: false, error: assignment.error }, assignment.status);
        }
        skillIdsToGrant = assignment.skillIds;
      }

      const allowedAmounts = getAllowedPendingRequestPrices(skillIdsToGrant.length);
      if (allowedAmounts.length === 0) {
        return jsonResponse({ ok: false, error: 'اختيار المهارات غير صالح.' }, 400);
      }
      const expectedAmount = allowedAmounts.find((amt) => Number(target.amount_egp) === amt);
      if (expectedAmount === undefined) {
        return jsonResponse(
          {
            ok: false,
            error: `المبلغ المسجل في الطلب (${target.amount_egp} ج.م) لا يطابق سعر ${skillIdsToGrant.length} مهارات (${allowedAmounts[0]} ج.م).`,
          },
          400
        );
      }

      if (typeof DB.batch !== 'function') {
        return jsonResponse({ ok: false, error: 'قاعدة البيانات D1 لا تدعم العمليات الذرية حالياً.' }, 503);
      }

      const normalizedPhone = normalizeEgyptPhone(target.phone);
      const reviewedAt = new Date().toISOString();
      const skillCount = skillIdsToGrant.length;
      const buyerPlaceholders = skillIdsToGrant.map((_, i) => `?${8 + i}`).join(', ');
      const reqSkillPlaceholders = skillIdsToGrant.map((_, i) => `?${4 + i}`).join(', ');
      const grantPlaceholders = skillIdsToGrant.map((_, i) => `?${5 + i}`).join(', ');
      const updatePlaceholders = skillIdsToGrant.map((_, i) => `?${6 + i}`).join(', ');

      let batchResults: Array<{ success?: boolean; meta?: Record<string, unknown> }> | null = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        const candidateBuyerId = crypto.randomUUID();
        const candidateAccessCode = await generateUniqueKhatwaCode(DB);

        const statements = [
          // 1) Insert buyer only while request is still pending, price matches, skills available, and no active buyer exists.
          DB.prepare(
            `INSERT INTO buyers (id, phone, access_code, full_name, plan, status, created_at)
             SELECT ?1, ?2, ?3, ?4, 'selected-skills', 'active', ?5
             WHERE EXISTS (
               SELECT 1 FROM payment_requests
               WHERE id = ?6 AND status = 'pending' AND amount_egp = ?7
             )
             AND NOT EXISTS (
               SELECT 1 FROM buyers
               WHERE phone = ?2 AND status = 'active'
             )
             ${
               !hasStoredSelection
                 ? `AND NOT EXISTS (
                      SELECT 1 FROM payment_request_skills
                      WHERE payment_request_id = ?6
                    )`
                 : ''
             }
             AND (
               SELECT COUNT(*) FROM skills
               WHERE id IN (${buyerPlaceholders}) AND status = 'available'
             ) = ?${8 + skillCount}`
          ).bind(
            candidateBuyerId,
            normalizedPhone,
            candidateAccessCode,
            target.buyer_name,
            reviewedAt,
            requestId,
            expectedAmount,
            ...skillIdsToGrant,
            skillCount
          ),
          // 2) For legacy pending requests, record assigned selection rows guarded by pending + price + availability.
          ...(!hasStoredSelection
            ? skillIdsToGrant.map((skillId) =>
                DB.prepare(
                  `INSERT OR IGNORE INTO payment_request_skills (payment_request_id, skill_id)
                   SELECT ?1, s.id
                   FROM skills s
                   WHERE s.id = ?2
                     AND s.status = 'available'
                     AND EXISTS (
                       SELECT 1 FROM payment_requests
                       WHERE id = ?1 AND status = 'pending' AND amount_egp = ?3
                     )
                     AND (
                       SELECT COUNT(*) FROM skills
                       WHERE id IN (${reqSkillPlaceholders}) AND status = 'available'
                     ) = ?${4 + skillCount}`
                ).bind(requestId, skillId, expectedAmount, ...skillIdsToGrant, skillCount)
              )
            : []),
          // 3) Grant entitlements conditionally against the active buyer while request is still pending.
          ...skillIdsToGrant.map((skillId) =>
            DB.prepare(
              `INSERT OR IGNORE INTO buyer_skills (buyer_id, skill_id, source_payment_id, grant_source)
               SELECT b.id, s.id, ?3, 'payment'
               FROM buyers b
               JOIN skills s ON s.id = ?2
               WHERE b.phone = ?1
                 AND b.status = 'active'
                 AND s.status = 'available'
                 AND EXISTS (
                   SELECT 1 FROM payment_requests
                   WHERE id = ?3 AND status = 'pending' AND amount_egp = ?4
                 )
                 AND (
                   SELECT COUNT(*) FROM skills
                   WHERE id IN (${grantPlaceholders}) AND status = 'available'
                 ) = ?${5 + skillCount}`
            ).bind(normalizedPhone, skillId, requestId, expectedAmount, ...skillIdsToGrant, skillCount)
          ),
          // 4) UPDATE payment_requests pending -> approved LAST inside the same atomic batch.
          DB.prepare(
            `UPDATE payment_requests
             SET status = 'approved',
                 buyer_id = (SELECT id FROM buyers WHERE phone = ?2 AND status = 'active' LIMIT 1),
                 reviewed_at = ?1
             WHERE id = ?3
               AND status = 'pending'
               AND amount_egp = ?4
               AND (SELECT id FROM buyers WHERE phone = ?2 AND status = 'active' LIMIT 1) IS NOT NULL
               AND (SELECT COUNT(*) FROM payment_request_skills WHERE payment_request_id = ?3) = ?5
               AND (
                 SELECT COUNT(*) FROM skills
                 WHERE id IN (${updatePlaceholders}) AND status = 'available'
               ) = ?5`
          ).bind(reviewedAt, normalizedPhone, requestId, expectedAmount, skillCount, ...skillIdsToGrant),
        ];

        try {
          batchResults = await DB.batch(statements);
          break;
        } catch (err) {
          if (attempt < 2 && isUniqueConstraintError(err, 'access_code')) {
            continue;
          }
          throw err;
        }
      }

      if (!batchResults) {
        return jsonResponse({ ok: false, error: 'تعذّر توليد كود تفعيل فريد — جرب تاني.' }, 500);
      }

      const updateResult = batchResults[batchResults.length - 1];
      if (Number(updateResult?.meta?.changes ?? 0) !== 1) {
        return jsonResponse(
          { ok: false, error: 'الطلب ده اتراجع بالفعل أو بياناته اتغيرت — حدّث الصفحة وجرّب تاني.' },
          409
        );
      }

      const alreadyExisted = Number(batchResults[0]?.meta?.changes ?? 0) !== 1;
      const buyer = await DB.prepare(
        `SELECT b.*
         FROM payment_requests pr
         JOIN buyers b ON b.id = pr.buyer_id
         WHERE pr.id = ?1
         LIMIT 1`
      )
        .bind(requestId)
        .first<BuyerRow>();

      if (!buyer) {
        throw new Error('Approved payment request missing linked buyer');
      }

      const ownedSkillIds = await getBuyerOwnedSkillIds(DB, buyer.id);
      const [grantedSkillTitles, ownedSkillTitles] = await Promise.all([
        getSkillTitlesByIds(skillIdsToGrant),
        getSkillTitlesByIds(ownedSkillIds),
      ]);

      return jsonResponse(
        {
          ok: true,
          buyer: {
            ...buyer,
            owned_skill_ids: ownedSkillIds,
            owned_skill_titles: ownedSkillTitles,
          },
          alreadyExisted,
          grantedSkillIds: skillIdsToGrant,
          grantedSkillTitles,
          ownedSkillIds,
          ownedSkillTitles,
        },
        200
      );
    }

    // 2) Reject a pending payment request (never grants skills; rejects duplicates)
    if (body.action === 'reject_request' && body.requestId) {
      const requestId = String(body.requestId).trim();
      const target = await DB.prepare('SELECT id, status FROM payment_requests WHERE id = ?1 LIMIT 1')
        .bind(requestId)
        .first<{ id: string; status: string }>();

      if (!target) {
        return jsonResponse({ ok: false, error: 'الطلب غير موجود.' }, 404);
      }
      if (target.status !== 'pending') {
        return jsonResponse(
          {
            ok: false,
            error:
              target.status === 'approved'
                ? 'مينفعش ترفض طلب متفعّل بالفعل.'
                : 'الطلب ده مرفوض بالفعل.',
          },
          409
        );
      }

      const res = await DB.prepare(
        `UPDATE payment_requests
         SET status = 'rejected', notes = ?1, reviewed_at = ?2
         WHERE id = ?3 AND status = 'pending'`
      )
        .bind(
          body.notes ? String(body.notes).slice(0, 200) : null,
          new Date().toISOString(),
          requestId
        )
        .run();

      if (Number(res.meta?.changes ?? 0) !== 1) {
        return jsonResponse({ ok: false, error: 'الطلب ده اتراجع بالفعل.' }, 409);
      }

      return jsonResponse({ ok: true }, 200);
    }

    // 3) Admin directly logs a transaction with a current bundle
    if (body.action === 'create_buyer') {
      if (body.transferVerified !== true) {
        return jsonResponse(
          {
            ok: false,
            code: 'TRANSFER_VERIFICATION_REQUIRED',
            error: 'لازم تأكّد يدوي إن التحويل الفعلي وصل على المحفظة أو إنستا باي قبل التفعيل.',
          },
          400
        );
      }

      const fullName = String(body.fullName || '').trim().slice(0, 120) || null;
      const phone = normalizeEgyptPhone(String(body.phone || ''));
      const paymentMethod = body.paymentMethod === 'instapay' ? 'instapay' : 'vodafone_cash';
      const transferRef = String(body.transferRef || '').trim().slice(0, 100) || null;

      if (!isValidEgyptPhone(phone)) {
        return jsonResponse(
          { ok: false, error: 'اكتب رقم الموبايل المصري بشكل صحيح (مثال: 010XXXXXXXX).' },
          400
        );
      }

      const selection = await validateAvailableSkillSelection(DB, body.skillIds);
      if (!selection.ok) {
        return jsonResponse({ ok: false, error: selection.error }, selection.status);
      }

      if (
        body.amountEgp !== undefined &&
        body.amountEgp !== null &&
        String(body.amountEgp).trim() !== '' &&
        Number(body.amountEgp) !== selection.canonicalAmount
      ) {
        return jsonResponse(
          {
            ok: false,
            error: `المبلغ المطلوب للمهارات المختارة هو ${selection.canonicalAmount} ج.م.`,
          },
          400
        );
      }

      const receiptCheck = validateReceiptPayload(body.receiptBase64, body.receiptMime, {
        required: false,
      });
      if (!receiptCheck.ok) {
        return jsonResponse({ ok: false, error: receiptCheck.error }, receiptCheck.status);
      }

      if (typeof DB.batch !== 'function') {
        return jsonResponse({ ok: false, error: 'قاعدة البيانات D1 لا تدعم العمليات الذرية حالياً.' }, 503);
      }

      let receiptPath: string | null = null;
      if (receiptCheck.receipt) {
        if (!BUCKET) {
          return jsonResponse({ ok: false, error: 'تخزين R2 غير مربوط لحفظ الإيصال.' }, 503);
        }
        const dateFolder = new Date().toISOString().slice(0, 10);
        const r2Key = `receipts/${dateFolder}/${phone}-${crypto.randomUUID().slice(0, 8)}.${receiptCheck.receipt.ext}`;
        await BUCKET.put(r2Key, receiptCheck.receipt.bytes, {
          httpMetadata: { contentType: receiptCheck.receipt.mime },
        });
        receiptPath = r2Key;
      }

      try {
        const requestId = crypto.randomUUID();
        const now = new Date().toISOString();
        const skillCount = selection.skillIds.length;
        const buyerPlaceholders = selection.skillIds.map((_, i) => `?${6 + i}`).join(', ');
        const reqPlaceholders = selection.skillIds.map((_, i) => `?${9 + i}`).join(', ');

        let batchResults: Array<{ success?: boolean; meta?: Record<string, unknown> }> | null = null;
        for (let attempt = 0; attempt < 3; attempt++) {
          const candidateBuyerId = crypto.randomUUID();
          const candidateAccessCode = await generateUniqueKhatwaCode(DB);

          const statements = [
            // 1) Insert buyer only if no active buyer exists for this phone and all skills are still available.
            DB.prepare(
              `INSERT INTO buyers (id, phone, access_code, full_name, plan, status, created_at)
               SELECT ?1, ?2, ?3, ?4, 'selected-skills', 'active', ?5
               WHERE NOT EXISTS (
                 SELECT 1 FROM buyers
                 WHERE phone = ?2 AND status = 'active'
               )
               AND (
                 SELECT COUNT(*) FROM skills
                 WHERE id IN (${buyerPlaceholders}) AND status = 'available'
               ) = ?${6 + skillCount}`
            ).bind(
              candidateBuyerId,
              phone,
              candidateAccessCode,
              fullName,
              now,
              ...selection.skillIds,
              skillCount
            ),
            // 2) Insert approved payment request linked to the active buyer (new or existing).
            DB.prepare(
              `INSERT INTO payment_requests (
                id, buyer_name, phone, payment_method, amount_egp,
                receipt_path, transfer_ref, source, status, buyer_id, created_at, reviewed_at
              )
              SELECT
                ?1, ?2, ?3, ?4, ?5,
                ?6, ?7, 'whatsapp', 'approved', b.id, ?8, ?8
              FROM buyers b
              WHERE b.phone = ?3 AND b.status = 'active'
                AND (
                  SELECT COUNT(*) FROM skills
                  WHERE id IN (${reqPlaceholders}) AND status = 'available'
                ) = ?${9 + skillCount}
              LIMIT 1`
            ).bind(
              requestId,
              fullName,
              phone,
              paymentMethod,
              selection.canonicalAmount,
              receiptPath,
              transferRef,
              now,
              ...selection.skillIds,
              skillCount
            ),
            // 3) Insert immutable request skill selection rows conditionally.
            ...selection.skillIds.map((skillId) =>
              DB.prepare(
                `INSERT INTO payment_request_skills (payment_request_id, skill_id)
                 SELECT ?1, s.id
                 FROM skills s
                 WHERE s.id = ?2
                   AND s.status = 'available'
                   AND EXISTS (SELECT 1 FROM payment_requests WHERE id = ?1)`
              ).bind(requestId, skillId)
            ),
            // 4) Preserve prior purchases when adding more skills for the same phone.
            ...selection.skillIds.map((skillId) =>
              DB.prepare(
                `INSERT OR IGNORE INTO buyer_skills (buyer_id, skill_id, source_payment_id, grant_source)
                 SELECT b.id, s.id, ?3, 'payment'
                 FROM buyers b
                 JOIN skills s ON s.id = ?2
                 WHERE b.phone = ?1
                   AND b.status = 'active'
                   AND s.status = 'available'
                   AND EXISTS (SELECT 1 FROM payment_requests WHERE id = ?3)`
              ).bind(phone, skillId, requestId)
            ),
          ];

          try {
            batchResults = await DB.batch(statements);
            break;
          } catch (err) {
            if (attempt < 2 && isUniqueConstraintError(err, 'access_code')) {
              continue;
            }
            throw err;
          }
        }

        if (!batchResults || Number(batchResults[1]?.meta?.changes ?? 0) !== 1) {
          if (receiptPath && BUCKET) {
            await BUCKET.delete(receiptPath).catch(() => undefined);
          }
          return jsonResponse(
            { ok: false, error: 'تعذّر تسجيل المعاملة — تأكد إن المهارات المختارة لسه متاحة.' },
            409
          );
        }

        const alreadyExisted = Number(batchResults[0]?.meta?.changes ?? 0) !== 1;
        const buyer = await DB.prepare(
          `SELECT b.*
           FROM payment_requests pr
           JOIN buyers b ON b.id = pr.buyer_id
           WHERE pr.id = ?1
           LIMIT 1`
        )
          .bind(requestId)
          .first<BuyerRow>();

        if (!buyer) {
          throw new Error('Created payment request missing linked buyer');
        }

        const ownedSkillIds = await getBuyerOwnedSkillIds(DB, buyer.id);
        const [grantedSkillTitles, ownedSkillTitles] = await Promise.all([
          getSkillTitlesByIds(selection.skillIds),
          getSkillTitlesByIds(ownedSkillIds),
        ]);

        return jsonResponse(
          {
            ok: true,
            buyer: {
              ...buyer,
              owned_skill_ids: ownedSkillIds,
              owned_skill_titles: ownedSkillTitles,
            },
            alreadyExisted,
            selectedSkillIds: selection.skillIds,
            grantedSkillIds: selection.skillIds,
            grantedSkillTitles,
            ownedSkillIds,
            ownedSkillTitles,
            amountEgp: selection.canonicalAmount,
          },
          200
        );
      } catch (err) {
        if (receiptPath && BUCKET) {
          await BUCKET.delete(receiptPath).catch(() => undefined);
        }
        throw err;
      }
    }

    // 4) Toggle buyer status (active <-> revoked)
    if (body.action === 'toggle_buyer_status' && body.buyerId) {
      const buyerId = String(body.buyerId).trim();
      const nextStatus = body.status === 'revoked' ? 'revoked' : 'active';

      const target = await DB.prepare('SELECT id, phone, status FROM buyers WHERE id = ?1 LIMIT 1')
        .bind(buyerId)
        .first<{ id: string; phone: string; status: string }>();

      if (!target) {
        return jsonResponse({ ok: false, error: 'العميل غير موجود.' }, 404);
      }

      if (nextStatus === 'active') {
        const conflict = await DB.prepare(
          `SELECT id FROM buyers WHERE phone = ?1 AND status = 'active' AND id != ?2 LIMIT 1`
        )
          .bind(target.phone, buyerId)
          .first<{ id: string }>();

        if (conflict) {
          return jsonResponse(
            {
              ok: false,
              error: 'فيه عميل تاني مفعّل بنفس رقم الموبايل بالفعل — أوقفه الأول قبل إعادة التفعيل.',
            },
            409
          );
        }
      }

      try {
        await DB.prepare('UPDATE buyers SET status = ?1 WHERE id = ?2')
          .bind(nextStatus, buyerId)
          .run();
      } catch (err) {
        if (isUniqueConstraintError(err, 'buyers_active_phone_uidx') || isUniqueConstraintError(err, 'buyers.phone')) {
          return jsonResponse(
            {
              ok: false,
              error: 'فيه عميل تاني مفعّل بنفس رقم الموبايل بالفعل — أوقفه الأول قبل إعادة التفعيل.',
            },
            409
          );
        }
        throw err;
      }

      return jsonResponse({ ok: true }, 200);
    }

    return jsonResponse({ ok: false, error: 'عملية غير معروفة.' }, 400);
  } catch {
    return jsonResponse({ ok: false, error: 'حصل خطأ في السيرفر أثناء تنفيذ العملية.' }, 500);
  }
}
