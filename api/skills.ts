interface VercelReq {
  method?: string;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

interface DbSkillRow {
  id: string;
  item_type?: string | null;
  demo_variant?: string | null;
  status?: string | null;
  category?: string | null;
  category_label?: string | null;
  file_name: string;
  storage_path?: string | null;
  command?: string | null;
  version?: string | null;
  title: string;
  short_title?: string | null;
  one_liner?: string | null;
  summary?: string | null;
  deliverable?: string | null;
  highlights?: unknown;
  demo_tagline?: string | null;
  demo_steps?: unknown;
  example_prompt?: string | null;
  package_files?: unknown;
  skill_md_preview?: unknown;
  sort_order?: number | null;
}

function asStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val.map((item) => String(item || '').trim()).filter(Boolean);
}

function asStepsTuple(val: unknown): [string, string, string] {
  const arr = asStringArray(val);
  return [
    arr[0] || 'ارفع الملف',
    arr[1] || 'اكتب فكرتك',
    arr[2] || 'استلم النتيجة',
  ];
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    return res.status(503).json({ ok: false, error: 'Supabase not configured' });
  }

  try {
    const response = await fetch(
      `${supabaseUrl}/rest/v1/skills?select=*&order=sort_order.asc,created_at.desc`,
      {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          Accept: 'application/json',
        },
      }
    );

    if (!response.ok) {
      return res.status(502).json({ ok: false, error: 'Failed to load skills' });
    }

    const rows = (await response.json()) as DbSkillRow[];
    const skills = rows.map((row) => ({
      id: row.id,
      itemType: row.item_type || 'skill',
      demoVariant: row.demo_variant || 'motion-reel',
      status: row.status === 'coming-soon' ? 'coming-soon' : 'available',
      category: row.category || 'motion',
      categoryLabel: row.category_label || 'موشن وإعلانات',
      fileName: row.file_name,
      storagePath: row.storage_path || null,
      command: row.command || '/khatwa',
      version: row.version || 'v1.0',
      bundleSummary: row.deliverable || row.file_name,
      title: row.title,
      shortTitle: row.short_title || row.title,
      oneLiner: row.one_liner || row.summary || '',
      summary: row.summary || row.one_liner || '',
      deliverable: row.deliverable || 'ملف جاهز للتحميل الفوري',
      highlights: asStringArray(row.highlights),
      demoTagline: row.demo_tagline || row.one_liner || '',
      demoSteps: asStepsTuple(row.demo_steps),
      examplePrompt: row.example_prompt || '',
      packageFiles: asStringArray(row.package_files),
      skillMdPreview: asStringArray(row.skill_md_preview),
      sortOrder: typeof row.sort_order === 'number' ? row.sort_order : 100,
    }));

    res.setHeader('Cache-Control', 's-maxage=15, stale-while-revalidate=60');
    return res.status(200).json({ ok: true, skills });
  } catch {
    return res.status(500).json({ ok: false, error: 'Unexpected error loading skills' });
  }
}
