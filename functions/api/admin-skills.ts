import {
  formatDbSkillForAdmin,
  getTokenSecret,
  isSafeR2Key,
  jsonResponse,
  readJsonBody,
  resolveSkillStorageKey,
  signScopedFileUrl,
  verifyAdminRequest,
  type DbSkillRow,
  type PagesContext,
} from './_shared';

const VALID_TYPES = new Set(['skill', 'prompt', 'workflow', 'visual-kit', 'template']);
const VALID_CATEGORIES = new Set(['visual', 'motion', 'web', 'brand', 'content']);
const VALID_VARIANTS = new Set(['motion-reel', 'landing-craft', 'brand-system', 'ad-storyboard']);

const CATEGORY_LABELS: Record<string, string> = {
  visual: 'فيديو ومحتوى بصري',
  motion: 'موشن وإعلانات',
  web: 'صفحات هبوط',
  brand: 'هوية وبراند',
  content: 'محتوى وتسعير',
};

function sanitizeSlug(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || `asset-${crypto.randomUUID().slice(0, 8)}`;
}

function sanitizeFileName(raw: string, fallbackSlug: string): string {
  const base = raw
    .trim()
    .replace(/[/\\]+/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+/, '')
    .slice(0, 120);
  if (base && /\.[a-zA-Z0-9]{1,10}$/.test(base)) {
    return base;
  }
  return `${fallbackSlug}.skill`;
}

function cleanStringList(input: unknown): string[] {
  if (Array.isArray(input)) {
    return input.map((v) => String(v || '').trim()).filter(Boolean);
  }
  if (typeof input === 'string') {
    return input
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  }
  return [];
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const { DB } = context.env;
  if (!DB) {
    return jsonResponse({ ok: false, error: 'قاعدة البيانات D1 غير مربوطة على Cloudflare Pages.' }, 503);
  }

  if (!(await verifyAdminRequest(context.request, context.env))) {
    return jsonResponse({ ok: false, error: 'جلسة الإدارة انتهت — سجّل دخول مرة تانية.' }, 401);
  }

  try {
    const { results } = await DB.prepare(
      'SELECT * FROM skills ORDER BY sort_order ASC, created_at DESC'
    ).all<DbSkillRow>();

    const formatted = (results || []).map(formatDbSkillForAdmin);
    const skills = await Promise.all(
      formatted.map(async (skill) => {
        const key = resolveSkillStorageKey(skill);
        if (!context.env.BUCKET || !key || !isSafeR2Key(key)) {
          return { ...skill, r2_exists: false, file_size_bytes: null };
        }
        try {
          const head = await context.env.BUCKET.head(key);
          return {
            ...skill,
            r2_exists: Boolean(head),
            file_size_bytes: head ? head.size : null,
          };
        } catch {
          return {
            ...skill,
            r2_exists: Boolean(skill.storage_path),
            file_size_bytes: null,
          };
        }
      })
    );

    return jsonResponse({ ok: true, skills }, 200);
  } catch {
    return jsonResponse({ ok: false, error: 'تعذّر تحميل المهارات من Cloudflare D1.' }, 500);
  }
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const { DB, BUCKET } = context.env;
  const tokenSecret = getTokenSecret(context.env);

  if (!DB || !BUCKET || !tokenSecret) {
    return jsonResponse({ ok: false, error: 'إعدادات Cloudflare D1 أو R2 غير مكتملة.' }, 503);
  }

  if (!(await verifyAdminRequest(context.request, context.env))) {
    return jsonResponse({ ok: false, error: 'جلسة الإدارة انتهت — سجّل دخول مرة تانية.' }, 401);
  }

  const body = await readJsonBody<{
    action?: string;
    id?: string;
    originalId?: string;
    fileName?: string;
    title?: string;
    shortTitle?: string;
    itemType?: string;
    category?: string;
    status?: string;
    command?: string;
    version?: string;
    oneLiner?: string;
    summary?: string;
    deliverable?: string;
    demoVariant?: string;
    demoTagline?: string;
    demoSteps?: unknown;
    examplePrompt?: string;
    highlights?: unknown;
    packageFiles?: unknown;
    skillMdPreview?: unknown;
    storagePath?: string | null;
    sortOrder?: number;
  }>(context.request);

  try {
    // 1) Issue a 10-minute signed direct-upload URL to /api/admin-upload (stores into R2)
    if (body.action === 'sign_upload') {
      const slug = sanitizeSlug(String(body.id || 'asset'));
      const safeName = sanitizeFileName(String(body.fileName || ''), slug);
      const storagePath = `skills/uploads/${slug}-${Date.now()}-${safeName}`;
      const origin = new URL(context.request.url).origin;

      const uploadUrl = await signScopedFileUrl(
        origin,
        {
          purpose: 'upload',
          key: storagePath,
          name: safeName,
          ttlSeconds: 600,
        },
        tokenSecret
      );

      return jsonResponse({ ok: true, uploadUrl, storagePath, fileName: safeName }, 200);
    }

    // 2) Let admin test-download any uploaded skill file directly from R2
    if (body.action === 'sign_download' && body.id) {
      const row = await DB.prepare(
        'SELECT id, file_name, storage_path FROM skills WHERE id = ?1 LIMIT 1'
      )
        .bind(String(body.id).trim())
        .first<{ id: string; file_name: string; storage_path: string | null }>();

      if (!row) {
        return jsonResponse({ ok: false, error: 'المهارة غير موجودة.' }, 404);
      }

      const key = resolveSkillStorageKey(row);

      if (!key || !isSafeR2Key(key) || !(await BUCKET.head(key))) {
        return jsonResponse({ ok: false, error: 'الملف غير موجود داخل R2.' }, 404);
      }

      const origin = new URL(context.request.url).origin;
      const downloadUrl = await signScopedFileUrl(
        origin,
        { purpose: 'admin-download', key, name: row.file_name, ttlSeconds: 60 },
        tokenSecret
      );

      return jsonResponse({ ok: true, downloadUrl, fileName: row.file_name }, 200);
    }

    // 3) Create new skill OR update existing skill in Cloudflare D1
    if (body.action === 'save_skill') {
      const title = String(body.title || '').trim();
      if (title.length < 2) {
        return jsonResponse({ ok: false, error: 'اكتب عنوان المهارة أو البرومبت.' }, 400);
      }

      const isEdit = Boolean(body.originalId);
      const id = isEdit
        ? String(body.originalId).trim()
        : sanitizeSlug(String(body.id || body.command || body.fileName || title));

      const itemType = VALID_TYPES.has(String(body.itemType)) ? String(body.itemType) : 'skill';
      const category = VALID_CATEGORIES.has(String(body.category)) ? String(body.category) : 'visual';
      const categoryLabel = CATEGORY_LABELS[category] || 'فيديو ومحتوى بصري';
      const status = body.status === 'coming-soon' ? 'coming-soon' : 'available';
      const demoVariant = VALID_VARIANTS.has(String(body.demoVariant))
        ? String(body.demoVariant)
        : 'motion-reel';

      const fileName = sanitizeFileName(String(body.fileName || ''), id);
      const shortTitle = String(body.shortTitle || title).trim().slice(0, 60);
      const oneLiner = String(body.oneLiner || '').trim();
      const summary = String(body.summary || oneLiner).trim();
      const command = String(body.command || `/${id}`).trim();
      const version = String(body.version || 'v1.0').trim();
      const deliverable = String(body.deliverable || 'ملف جاهز للتحميل الفوري').trim();
      const demoTagline = String(body.demoTagline || oneLiner || title).trim();
      const rawSteps = cleanStringList(body.demoSteps);
      const demoSteps = [
        rawSteps[0] || 'ارفع الملف',
        rawSteps[1] || 'اكتب فكرتك',
        rawSteps[2] || 'استلم النتيجة',
      ];
      const examplePrompt = String(body.examplePrompt || '').trim();
      const highlights = cleanStringList(body.highlights);
      const packageFiles = cleanStringList(body.packageFiles);
      const skillMdPreview = cleanStringList(body.skillMdPreview);
      const sortOrder = Number.isFinite(Number(body.sortOrder))
        ? Math.round(Number(body.sortOrder))
        : 100;
      const now = new Date().toISOString();

      if (isEdit) {
        const existing = await DB.prepare('SELECT storage_path FROM skills WHERE id = ?1 LIMIT 1')
          .bind(id)
          .first<{ storage_path: string | null }>();

        if (!existing) {
          return jsonResponse({ ok: false, error: 'المهارة غير موجودة في قاعدة البيانات.' }, 404);
        }

        const nextStoragePath =
          body.storagePath !== undefined ? body.storagePath || null : existing.storage_path;

        try {
          await DB.prepare(
            `UPDATE skills SET
              title = ?1,
              short_title = ?2,
              item_type = ?3,
              category = ?4,
              category_label = ?5,
              status = ?6,
              file_name = ?7,
              storage_path = ?8,
              command = ?9,
              version = ?10,
              one_liner = ?11,
              summary = ?12,
              deliverable = ?13,
              demo_variant = ?14,
              demo_tagline = ?15,
              demo_steps = ?16,
              example_prompt = ?17,
              highlights = ?18,
              package_files = ?19,
              skill_md_preview = ?20,
              sort_order = ?21,
              updated_at = ?22
             WHERE id = ?23`
          )
            .bind(
              title,
              shortTitle,
              itemType,
              category,
              categoryLabel,
              status,
              fileName,
              nextStoragePath,
              command,
              version,
              oneLiner,
              summary,
              deliverable,
              demoVariant,
              demoTagline,
              JSON.stringify(demoSteps),
              examplePrompt,
              JSON.stringify(highlights),
              JSON.stringify(packageFiles.length > 0 ? packageFiles : [fileName]),
              JSON.stringify(skillMdPreview),
              sortOrder,
              now,
              id
            )
            .run();
        } catch (err) {
          const msg = err instanceof Error ? err.message : '';
          return jsonResponse(
            {
              ok: false,
              error: msg.includes('UNIQUE')
                ? 'اسم الملف مستخدم في مهارة تانية — اختار اسم ملف مختلف.'
                : 'تعذّر حفظ التعديلات في Cloudflare D1.',
            },
            400
          );
        }

        // Clean up replaced old upload in R2 if a brand-new file was uploaded
        if (
          body.storagePath &&
          existing.storage_path &&
          existing.storage_path !== body.storagePath &&
          isSafeR2Key(existing.storage_path)
        ) {
          context.waitUntil(BUCKET.delete(existing.storage_path).catch(() => undefined));
        }

        const updated = await DB.prepare('SELECT * FROM skills WHERE id = ?1 LIMIT 1')
          .bind(id)
          .first<DbSkillRow>();

        return jsonResponse(
          {
            ok: true,
            skill: updated ? formatDbSkillForAdmin(updated) : { id, title },
            mode: 'updated',
          },
          200
        );
      }

      // Create new skill
      const storagePath = body.storagePath || null;
      try {
        await DB.prepare(
          `INSERT INTO skills (
            id, item_type, demo_variant, status, category, category_label,
            file_name, storage_path, command, version, title, short_title,
            one_liner, summary, deliverable, demo_tagline, demo_steps,
            example_prompt, highlights, package_files, skill_md_preview,
            sort_order, created_at, updated_at
          ) VALUES (
            ?1, ?2, ?3, ?4, ?5, ?6,
            ?7, ?8, ?9, ?10, ?11, ?12,
            ?13, ?14, ?15, ?16, ?17,
            ?18, ?19, ?20, ?21,
            ?22, ?23, ?23
          )`
        )
          .bind(
            id,
            itemType,
            demoVariant,
            status,
            category,
            categoryLabel,
            fileName,
            storagePath,
            command,
            version,
            title,
            shortTitle,
            oneLiner,
            summary,
            deliverable,
            demoTagline,
            JSON.stringify(demoSteps),
            examplePrompt,
            JSON.stringify(highlights),
            JSON.stringify(packageFiles.length > 0 ? packageFiles : [fileName]),
            JSON.stringify(skillMdPreview),
            sortOrder,
            now
          )
          .run();
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        return jsonResponse(
          {
            ok: false,
            error: msg.includes('UNIQUE')
              ? 'فيه مهارة موجودة بنفس الـ ID أو اسم الملف — عدّل الاسم وجرّب تاني.'
              : 'تعذّر إضافة المهارة في Cloudflare D1.',
          },
          400
        );
      }

      const inserted = await DB.prepare('SELECT * FROM skills WHERE id = ?1 LIMIT 1')
        .bind(id)
        .first<DbSkillRow>();

      return jsonResponse(
        {
          ok: true,
          skill: inserted ? formatDbSkillForAdmin(inserted) : { id, title },
          mode: 'created',
        },
        200
      );
    }

    // 4) Delete a skill (and its stored file in R2 if present)
    if (body.action === 'delete_skill' && body.id) {
      const targetId = String(body.id).trim();
      const row = await DB.prepare('SELECT storage_path FROM skills WHERE id = ?1 LIMIT 1')
        .bind(targetId)
        .first<{ storage_path: string | null }>();

      try {
        await DB.prepare('DELETE FROM skills WHERE id = ?1').bind(targetId).run();
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg.includes('FOREIGN KEY') || msg.includes('CONSTRAINT')) {
          return jsonResponse(
            { ok: false, error: 'مينفعش تحذف مهارة مرتبطة بطلبات دفع أو عملاء — حوّل حالتها لقريب بدل الحذف.' },
            409
          );
        }
        throw err;
      }

      if (row?.storage_path) {
        const key = row.storage_path.startsWith('skills/')
          ? row.storage_path
          : `skills/${row.storage_path}`;
        if (isSafeR2Key(key)) {
          context.waitUntil(BUCKET.delete(key).catch(() => undefined));
        }
      }

      return jsonResponse({ ok: true }, 200);
    }

    return jsonResponse({ ok: false, error: 'عملية غير معروفة.' }, 400);
  } catch {
    return jsonResponse({ ok: false, error: 'حصل خطأ في السيرفر أثناء حفظ المهارة.' }, 500);
  }
}
