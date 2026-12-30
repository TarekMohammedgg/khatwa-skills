// Shared helpers & minimal Cloudflare Workers/Pages types for Khatwa Skills Functions

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[]; success: boolean }>;
  run(): Promise<{ success: boolean; meta: Record<string, unknown> }>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

export interface R2ObjectBody {
  body: ReadableStream;
  size: number;
  httpMetadata?: { contentType?: string; contentDisposition?: string };
  writeHttpMetadata(headers: Headers): void;
}

export interface R2Bucket {
  get(key: string): Promise<R2ObjectBody | null>;
  head(key: string): Promise<{ key: string; size: number } | null>;
  put(
    key: string,
    value: ReadableStream | ArrayBuffer | ArrayBufferView | string | null,
    options?: { httpMetadata?: { contentType?: string } }
  ): Promise<{ key: string; size: number } | null>;
  delete(key: string): Promise<void>;
}

export interface Env {
  DB: D1Database;
  BUCKET: R2Bucket;
  ADMIN_PASSWORD?: string;
  ACCESS_TOKEN_SECRET?: string;
}

export interface PagesContext {
  request: Request;
  env: Env;
  params: Record<string, string | string[]>;
  waitUntil(promise: Promise<unknown>): void;
}

export interface BuyerRow {
  id: string;
  phone: string;
  access_code: string;
  full_name: string | null;
  plan: string;
  status: 'active' | 'revoked';
  notes: string | null;
  created_at: string;
  last_verified_at: string | null;
}

export interface PaymentRequestRow {
  id: string;
  buyer_name: string | null;
  phone: string;
  payment_method: 'vodafone_cash' | 'instapay';
  amount_egp: number;
  receipt_path: string | null;
  transfer_ref: string | null;
  source: 'whatsapp' | 'website';
  status: 'pending' | 'approved' | 'rejected';
  buyer_id: string | null;
  notes: string | null;
  created_at: string;
  reviewed_at: string | null;
}

export interface DbSkillRow {
  id: string;
  item_type: string | null;
  demo_variant: string | null;
  status: string | null;
  category: string | null;
  category_label: string | null;
  file_name: string;
  storage_path: string | null;
  command: string | null;
  version: string | null;
  title: string;
  short_title: string | null;
  one_liner: string | null;
  summary: string | null;
  deliverable: string | null;
  demo_tagline: string | null;
  demo_steps: string | null;
  example_prompt: string | null;
  highlights: string | null;
  package_files: string | null;
  skill_md_preview: string | null;
  video_src: string | null;
  video_poster: string | null;
  sort_order: number | null;
  created_at: string | null;
  updated_at: string | null;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function jsonResponse(
  payload: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

export async function readJsonBody<T = Record<string, unknown>>(request: Request): Promise<T> {
  try {
    const text = await request.text();
    if (!text.trim()) return {} as T;
    return JSON.parse(text) as T;
  } catch {
    return {} as T;
  }
}

export function normalizeEgyptPhone(raw: string): string {
  const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
  const ascii = raw.replace(/[٠-٩]/g, (d) => String(arabicDigits.indexOf(d)));
  const digits = ascii.replace(/\D/g, '');

  if (digits.startsWith('0020') && digits.length === 14) {
    return digits.slice(3);
  }
  if (digits.startsWith('20') && digits.length === 12) {
    return `0${digits.slice(2)}`;
  }
  if (digits.length === 10 && digits.startsWith('1')) {
    return `0${digits}`;
  }
  return digits;
}

export function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function fromBase64Url(input: string): Uint8Array<ArrayBuffer> {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function decodeBase64ToBytes(rawBase64: string): Uint8Array<ArrayBuffer> {
  const cleaned = rawBase64.replace(/^data:[^;]+;base64,/, '').replace(/\s+/g, '');
  const binary = atob(cleaned);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function signHmac(message: string, secret: string): Promise<string> {
  const key = await importHmacKey(secret);
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return toBase64Url(new Uint8Array(sig));
}

export async function verifyHmac(
  message: string,
  providedSig: string,
  secret: string
): Promise<boolean> {
  try {
    const key = await importHmacKey(secret);
    const sigBytes = fromBase64Url(providedSig);
    return await crypto.subtle.verify('HMAC', key, sigBytes, encoder.encode(message));
  } catch {
    return false;
  }
}

export async function constantTimeStringEquals(a: string, b: string): Promise<boolean> {
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(a)),
    crypto.subtle.digest('SHA-256', encoder.encode(b)),
  ]);
  const bytesA = new Uint8Array(hashA);
  const bytesB = new Uint8Array(hashB);
  let diff = 0;
  for (let i = 0; i < bytesA.length; i++) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}

export async function signToken(payload: Record<string, unknown>, secret: string): Promise<string> {
  const encoded = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const sig = await signHmac(encoded, secret);
  return `${encoded}.${sig}`;
}

export async function verifyToken<T extends { exp?: number }>(
  token: string,
  secret: string
): Promise<T | null> {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  const ok = await verifyHmac(encoded, providedSig, secret);
  if (!ok) return null;

  try {
    const payload = JSON.parse(decoder.decode(fromBase64Url(encoded))) as T;
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export async function verifyAdminRequest(request: Request, env: Env): Promise<boolean> {
  const secret = env.ACCESS_TOKEN_SECRET || env.ADMIN_PASSWORD;
  if (!secret) return false;
  const auth = request.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) return false;
  const token = auth.slice(7).trim();
  const payload = await verifyToken<{ role?: string; exp?: number }>(token, secret);
  return payload?.role === 'admin';
}

export function getTokenSecret(env: Env): string | null {
  return env.ACCESS_TOKEN_SECRET || env.ADMIN_PASSWORD || null;
}

export async function signScopedFileUrl(
  origin: string,
  params: { purpose: 'download' | 'receipt' | 'upload'; key: string; name?: string; ttlSeconds: number },
  secret: string
): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + params.ttlSeconds;
  const name = params.name || '';
  const canonical = `${params.purpose}:${params.key}:${name}:${exp}`;
  const sig = await signHmac(canonical, secret);

  const path = params.purpose === 'upload' ? '/api/admin-upload' : '/api/file';
  const qs = new URLSearchParams({
    purpose: params.purpose,
    key: params.key,
    exp: String(exp),
    sig,
  });
  if (name) qs.set('name', name);
  return `${origin}${path}?${qs.toString()}`;
}

export async function verifyScopedFileParams(
  url: URL,
  expectedPurposes: Array<'download' | 'receipt' | 'upload'>,
  secret: string
): Promise<{ purpose: 'download' | 'receipt' | 'upload'; key: string; name: string } | null> {
  const purpose = url.searchParams.get('purpose') as 'download' | 'receipt' | 'upload' | null;
  const key = url.searchParams.get('key') || '';
  const name = url.searchParams.get('name') || '';
  const expStr = url.searchParams.get('exp') || '';
  const sig = url.searchParams.get('sig') || '';

  if (!purpose || !expectedPurposes.includes(purpose)) return null;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return null;
  if (!isSafeR2Key(key)) return null;

  const canonical = `${purpose}:${key}:${name}:${exp}`;
  const ok = await verifyHmac(canonical, sig, secret);
  if (!ok) return null;

  return { purpose, key, name };
}

export function isSafeR2Key(key: string): boolean {
  if (!key || key.length > 260) return false;
  if (key.includes('..') || key.startsWith('/') || key.includes('\\')) return false;
  return key.startsWith('skills/') || key.startsWith('receipts/');
}

export async function generateUniqueKhatwaCode(db: D1Database): Promise<string> {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const randomBytes = new Uint8Array(8);

  for (let attempt = 0; attempt < 20; attempt++) {
    crypto.getRandomValues(randomBytes);
    let code = 'KHATWA-';
    for (let i = 0; i < 4; i++) {
      code += chars[randomBytes[i] % chars.length];
    }
    const exists = await db
      .prepare('SELECT id FROM buyers WHERE access_code = ?1 LIMIT 1')
      .bind(code)
      .first();
    if (!exists) return code;
  }
  return `KHATWA-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
}

export function parseJsonStringArray(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((item) => String(item || '').trim()).filter(Boolean);
  }
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item || '').trim()).filter(Boolean);
      }
    } catch {
      return raw
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
    }
  }
  return [];
}

export function asStepsTuple(raw: unknown): [string, string, string] {
  const arr = parseJsonStringArray(raw);
  return [
    arr[0] || 'ارفع الملف',
    arr[1] || 'اكتب فكرتك',
    arr[2] || 'استلم النتيجة',
  ];
}

export function formatDbSkillForApi(row: DbSkillRow) {
  return {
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
    highlights: parseJsonStringArray(row.highlights),
    demoTagline: row.demo_tagline || row.one_liner || '',
    demoSteps: asStepsTuple(row.demo_steps),
    examplePrompt: row.example_prompt || '',
    packageFiles: parseJsonStringArray(row.package_files),
    skillMdPreview: parseJsonStringArray(row.skill_md_preview),
    videoSrc: row.video_src || undefined,
    videoPoster: row.video_poster || undefined,
    sortOrder: typeof row.sort_order === 'number' ? row.sort_order : 100,
  };
}

export function formatDbSkillForAdmin(row: DbSkillRow) {
  return {
    ...row,
    demo_steps: asStepsTuple(row.demo_steps),
    highlights: parseJsonStringArray(row.highlights),
    package_files: parseJsonStringArray(row.package_files),
    skill_md_preview: parseJsonStringArray(row.skill_md_preview),
  };
}
