import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

interface VercelReq {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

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

function verifyAdminToken(authHeader: string | undefined, secret: string): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encoded, providedSig] = parts;
  const expectedSig = createHmac('sha256', secret).update(encoded).digest('base64url');
  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return payload.role === 'admin' && Boolean(payload.exp && payload.exp > Math.floor(Date.now() / 1000));
  } catch {
    return false;
  }
}

function sanitizeSlug(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || `asset-${randomUUID().slice(0, 8)}`;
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

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader('Cache-Control', 'no-store');

  const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const tokenSecret = process.env.ACCESS_TOKEN_SECRET || serviceKey;

  if (!supabaseUrl || !serviceKey || !tokenSecret) {
    return res.status(503).json({ ok: false, error: 'متغيرات Supabase غير مضبوطة على Vercel.' });
  }

  const rawAuth = req.headers?.authorization;
  const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth;

  if (!verifyAdminToken(authHeader, tokenSecret)) {
    return res.status(401).json({ ok: false, error: 'جلسة الإدارة انتهت — سجّل دخول مرة تانية.' });
  }

  const baseHeaders = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    Accept: 'application/json',
  };

  try {
    // GET -> list all skills/prompts/assets for admin management
    if (req.method === 'GET') {
      const response = await fetch(
        `${supabaseUrl}/rest/v1/skills?select=*&order=sort_order.asc,created_at.desc`,
        { headers: baseHeaders }
      );
      if (!response.ok) {
        return res.status(502).json({ ok: false, error: 'تعذّر تحميل المهارات من Supabase.' });
      }
      const rows = await response.json();
      return res.status(200).json({ ok: true, skills: rows });
    }

    if (req.method !== 'POST') {
      return res.status(405).json({ ok: false, error: 'Method not allowed' });
    }

    const body = (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}) as {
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
    };

    // 1) Issue a signed direct-upload URL to Supabase Storage bucket "skills" (supports up to 50MB)
    if (body.action === 'sign_upload') {
      const slug = sanitizeSlug(String(body.id || 'asset'));
      const safeName = sanitizeFileName(String(body.fileName || ''), slug);
      const storagePath = `uploads/${slug}-${Date.now()}-${safeName}`;

      const signRes = await fetch(
        `${supabaseUrl}/storage/v1/object/upload/sign/skills/${encodeURIComponent(storagePath).replace(/%2F/g, '/')}`,
        {
          method: 'POST',
          headers: {
            ...baseHeaders,
            'Content-Type': 'application/json',
            'x-upsert': 'true',
          },
          body: '{}',
        }
      );

      if (!signRes.ok) {
        return res.status(502).json({
          ok: false,
          error: 'تعذّر تجهيز رابط رفع الملف في Supabase Storage.',
        });
      }

      const signed = (await signRes.json()) as { url?: string; token?: string };
      if (!signed.url) {
        return res.status(500).json({ ok: false, error: 'لم يتم إنشاء رابط الرفع.' });
      }

      const uploadUrl = signed.url.startsWith('http')
        ? signed.url
        : `${supabaseUrl}/storage/v1${signed.url}`;

      return res.status(200).json({
        ok: true,
        uploadUrl,
        storagePath,
        fileName: safeName,
      });
    }

    // 2) Create new skill OR update existing skill
    if (body.action === 'save_skill') {
      const title = String(body.title || '').trim();
      if (title.length < 2) {
        return res.status(400).json({ ok: false, error: 'اكتب عنوان المهارة أو البرومبت.' });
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
      const sortOrder = Number.isFinite(Number(body.sortOrder)) ? Math.round(Number(body.sortOrder)) : 100;

      const payload: Record<string, unknown> = {
        id,
        title,
        short_title: shortTitle,
        item_type: itemType,
        category,
        category_label: categoryLabel,
        status,
        file_name: fileName,
        command,
        version,
        one_liner: oneLiner,
        summary,
        deliverable,
        demo_variant: demoVariant,
        demo_tagline: demoTagline,
        demo_steps: demoSteps,
        example_prompt: examplePrompt,
        highlights,
        package_files: packageFiles.length > 0 ? packageFiles : [fileName],
        skill_md_preview: skillMdPreview,
        sort_order: sortOrder,
        updated_at: new Date().toISOString(),
      };

      if (body.storagePath !== undefined) {
        payload.storage_path = body.storagePath || null;
      }

      if (isEdit) {
        const updateRes = await fetch(
          `${supabaseUrl}/rest/v1/skills?id=eq.${encodeURIComponent(id)}`,
          {
            method: 'PATCH',
            headers: {
              ...baseHeaders,
              'Content-Type': 'application/json',
              Prefer: 'return=representation',
            },
            body: JSON.stringify(payload),
          }
        );

        if (!updateRes.ok) {
          const errText = await updateRes.text().catch(() => '');
          return res.status(400).json({
            ok: false,
            error: errText.includes('duplicate')
              ? 'اسم الملف مستخدم في مهارة تانية — اختار اسم ملف مختلف.'
              : 'تعذّر حفظ التعديلات في Supabase.',
          });
        }

        const updated = await updateRes.json();
        return res.status(200).json({ ok: true, skill: updated[0] ?? payload, mode: 'updated' });
      }

      // Create new skill
      const insertRes = await fetch(`${supabaseUrl}/rest/v1/skills`, {
        method: 'POST',
        headers: {
          ...baseHeaders,
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
        },
        body: JSON.stringify(payload),
      });

      if (!insertRes.ok) {
        const errText = await insertRes.text().catch(() => '');
        return res.status(400).json({
          ok: false,
          error: errText.includes('duplicate')
            ? 'فيه مهارة موجودة بنفس الـ ID أو اسم الملف — عدّل الاسم وجرّب تاني.'
            : 'تعذّر إضافة المهارة في Supabase.',
        });
      }

      const inserted = await insertRes.json();
      return res.status(200).json({ ok: true, skill: inserted[0] ?? payload, mode: 'created' });
    }

    // 3) Delete a skill (and its stored file if present)
    if (body.action === 'delete_skill' && body.id) {
      const targetId = String(body.id).trim();
      const getRes = await fetch(
        `${supabaseUrl}/rest/v1/skills?id=eq.${encodeURIComponent(targetId)}&select=storage_path&limit=1`,
        { headers: baseHeaders }
      );
      const rows = (getRes.ok ? await getRes.json() : []) as { storage_path?: string | null }[];
      const storagePath = rows[0]?.storage_path;

      const delRes = await fetch(
        `${supabaseUrl}/rest/v1/skills?id=eq.${encodeURIComponent(targetId)}`,
        {
          method: 'DELETE',
          headers: baseHeaders,
        }
      );

      if (!delRes.ok) {
        return res.status(502).json({ ok: false, error: 'تعذّر حذف المهارة حالياً.' });
      }

      if (storagePath) {
        fetch(
          `${supabaseUrl}/storage/v1/object/skills/${encodeURIComponent(storagePath).replace(/%2F/g, '/')}`,
          {
            method: 'DELETE',
            headers: baseHeaders,
          }
        ).catch(() => undefined);
      }

      return res.status(200).json({ ok: true });
    }

    return res.status(400).json({ ok: false, error: 'عملية غير معروفة.' });
  } catch {
    return res.status(500).json({ ok: false, error: 'حصل خطأ في السيرفر أثناء حفظ المهارة.' });
  }
}
