export type CheckoutOrderStatus = 'pending' | 'approved' | 'failed';

export interface CheckoutDownloadFile {
  skillId: string;
  fileName: string;
  downloadUrl: string;
}

export interface SavedCheckoutOrder {
  orderId: string;
  claim: string;
  skillIds: string[];
  amountEgp: number;
  createdAt: string;
  lastStatus?: CheckoutOrderStatus;
}

export interface CheckoutStatusResponse {
  status: CheckoutOrderStatus;
  files: CheckoutDownloadFile[];
  accessCode?: string;
}

const CHECKOUT_STORAGE_KEY = 'khatwa_paymob_orders_v1';
const MAX_SAVED_ORDERS = 10;
const EGYPT_MOBILE_REGEX = /^01[0125]\d{8}$/;

export function normalizeEgyptPhone(raw: string): string {
  const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
  const persianDigits = '۰۱۲۳۴۵۶۷۸۹';
  const ascii = raw
    .replace(/[٠-٩]/g, (d) => String(arabicDigits.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(persianDigits.indexOf(d)));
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

export function isValidEgyptPhone(normalizedPhone: string): boolean {
  return EGYPT_MOBILE_REGEX.test(normalizedPhone);
}

export function isSafeHttpOrRelativeUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    (trimmed.startsWith('/') && !trimmed.startsWith('//'))
  );
}

function parseSavedOrders(raw: string | null): SavedCheckoutOrder[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const out: SavedCheckoutOrder[] = [];
    for (const item of parsed) {
      const orderId = typeof item?.orderId === 'string' ? item.orderId.trim() : '';
      const claim = typeof item?.claim === 'string' ? item.claim.trim() : '';
      if (!orderId || !claim || seen.has(orderId)) continue;
      seen.add(orderId);
      const lastStatus =
        item?.lastStatus === 'pending' ||
        item?.lastStatus === 'approved' ||
        item?.lastStatus === 'failed'
          ? item.lastStatus
          : undefined;
      out.push({
        orderId,
        claim,
        skillIds: Array.isArray(item?.skillIds)
          ? item.skillIds.filter((id: unknown): id is string => typeof id === 'string')
          : [],
        amountEgp:
          typeof item?.amountEgp === 'number' && Number.isFinite(item.amountEgp)
            ? item.amountEgp
            : 0,
        createdAt:
          typeof item?.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
        ...(lastStatus ? { lastStatus } : {}),
      });
      if (out.length >= MAX_SAVED_ORDERS) break;
    }
    return out;
  } catch {
    return [];
  }
}

export function getSavedCheckoutOrders(): SavedCheckoutOrder[] {
  if (typeof window === 'undefined') return [];
  let localOrders: SavedCheckoutOrder[] = [];
  let sessionOrders: SavedCheckoutOrder[] = [];
  try {
    localOrders = parseSavedOrders(window.localStorage.getItem(CHECKOUT_STORAGE_KEY));
  } catch {
    localOrders = [];
  }
  try {
    sessionOrders = parseSavedOrders(window.sessionStorage.getItem(CHECKOUT_STORAGE_KEY));
  } catch {
    sessionOrders = [];
  }
  if (sessionOrders.length === 0) return localOrders;
  if (localOrders.length === 0) return sessionOrders;

  const seen = new Set(localOrders.map((o) => o.orderId));
  const merged = [...localOrders];
  for (const order of sessionOrders) {
    if (!seen.has(order.orderId)) {
      seen.add(order.orderId);
      merged.push(order);
    }
  }
  return merged.slice(0, MAX_SAVED_ORDERS);
}

function writeSavedOrders(orders: SavedCheckoutOrder[]): boolean {
  if (typeof window === 'undefined') return false;
  const serialized = JSON.stringify(orders.slice(0, MAX_SAVED_ORDERS));
  let wroteLocal = false;
  try {
    window.localStorage.setItem(CHECKOUT_STORAGE_KEY, serialized);
    wroteLocal = true;
  } catch {
    wroteLocal = false;
  }
  try {
    window.sessionStorage.setItem(CHECKOUT_STORAGE_KEY, serialized);
  } catch {
    // Ignore secondary storage errors
  }
  return wroteLocal;
}

export function getSavedCheckoutOrder(orderId: string): SavedCheckoutOrder | null {
  const clean = orderId.trim();
  if (!clean) return null;
  return getSavedCheckoutOrders().find((item) => item.orderId === clean) ?? null;
}

export function saveCheckoutOrder(order: SavedCheckoutOrder): {
  orders: SavedCheckoutOrder[];
  persistedLocally: boolean;
} {
  const cleanOrderId = order.orderId.trim();
  const cleanClaim = order.claim.trim();
  const existing = getSavedCheckoutOrders().filter((item) => item.orderId !== cleanOrderId);
  const next: SavedCheckoutOrder[] = [
    {
      ...order,
      orderId: cleanOrderId,
      claim: cleanClaim,
    },
    ...existing,
  ].slice(0, MAX_SAVED_ORDERS);

  const persistedLocally = writeSavedOrders(next);
  return { orders: next, persistedLocally };
}

export function updateSavedCheckoutOrderStatus(
  orderId: string,
  status: CheckoutOrderStatus
): SavedCheckoutOrder[] {
  const clean = orderId.trim();
  const existing = getSavedCheckoutOrders();
  let changed = false;
  const next = existing.map((item) => {
    if (item.orderId !== clean) return item;
    if (item.lastStatus === status) return item;
    changed = true;
    return { ...item, lastStatus: status };
  });
  if (changed) {
    writeSavedOrders(next);
  }
  return next;
}

export function removeSavedCheckoutOrder(orderId: string): SavedCheckoutOrder[] {
  const clean = orderId.trim();
  const next = getSavedCheckoutOrders().filter((item) => item.orderId !== clean);
  writeSavedOrders(next);
  return next;
}

export function getCheckoutOrderIdFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const value = params.get('checkout')?.trim();
    return value ? value : null;
  } catch {
    return null;
  }
}

export function setCheckoutOrderIdInUrl(orderId: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (orderId && orderId.trim()) {
      url.searchParams.set('checkout', orderId.trim());
    } else {
      url.searchParams.delete('checkout');
    }
    const nextUrl = `${url.pathname}${url.search}${url.hash}`;
    window.history.replaceState(null, '', nextUrl);
  } catch {
    // Ignore History API errors
  }
}

export async function fetchCheckoutAvailability(): Promise<boolean> {
  try {
    const res = await fetch('/api/checkout', {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) return false;
    const data = (await res.json().catch(() => null)) as { enabled?: unknown } | null;
    return data?.enabled === true;
  } catch {
    return false;
  }
}

export async function createGatewayCheckout(payload: {
  fullName: string;
  phone: string;
  skillIds: string[];
  amountEgp: number;
}): Promise<
  | { ok: true; url: string; orderId: string; claim: string }
  | { ok: false; error: string }
> {
  try {
    const res = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      url?: unknown;
      orderId?: unknown;
      claim?: unknown;
      error?: unknown;
    };

    const url = typeof data.url === 'string' ? data.url.trim() : '';
    const orderId = typeof data.orderId === 'string' ? data.orderId.trim() : '';
    const claim = typeof data.claim === 'string' ? data.claim.trim() : '';

    if (!res.ok || data.ok !== true || !url.startsWith('https://accept.paymob.com/unifiedcheckout/?') || !orderId || !claim) {
      return {
        ok: false,
        error:
          typeof data.error === 'string' && data.error.trim()
            ? data.error.trim()
            : 'تعذّر بدء عملية الدفع حالياً — جرب تاني بعد لحظات.',
      };
    }

    return { ok: true, url, orderId, claim };
  } catch {
    return {
      ok: false,
      error: 'مفيش اتصال بالسيرفر حالياً — تأكد من الإنترنت وجرب تاني.',
    };
  }
}

export async function fetchCheckoutStatus(
  orderId: string,
  claim: string,
  signal?: AbortSignal
): Promise<
  | { ok: true; data: CheckoutStatusResponse }
  | { ok: false; error: string }
> {
  try {
    const res = await fetch('/api/checkout-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      signal,
      body: JSON.stringify({ orderId, claim }),
    });
    const raw = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      status?: unknown;
      files?: unknown;
      accessCode?: unknown;
      error?: unknown;
    };

    const status =
      raw.status === 'pending' || raw.status === 'approved' || raw.status === 'failed'
        ? raw.status
        : null;

    if (!res.ok || raw.ok !== true || !status) {
      return {
        ok: false,
        error:
          typeof raw.error === 'string' && raw.error.trim()
            ? raw.error.trim()
            : 'تعذّر التحقق من حالة الدفع حالياً — اضغط إعادة المحاولة.',
      };
    }

    const files: CheckoutDownloadFile[] = Array.isArray(raw.files)
      ? raw.files
          .filter(
            (item): item is { skillId: string; fileName: string; downloadUrl: string } =>
              Boolean(item) &&
              typeof item.skillId === 'string' &&
              typeof item.fileName === 'string' &&
              isSafeHttpOrRelativeUrl(item.downloadUrl)
          )
          .map((item) => ({
            skillId: item.skillId.trim(),
            fileName: item.fileName.trim(),
            downloadUrl: item.downloadUrl.trim(),
          }))
      : [];

    const accessCode =
      typeof raw.accessCode === 'string' && raw.accessCode.trim()
        ? raw.accessCode.trim()
        : undefined;

    return {
      ok: true,
      data: {
        status,
        files,
        ...(accessCode ? { accessCode } : {}),
      },
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { ok: false, error: '' };
    }
    return {
      ok: false,
      error: 'تعذّر الاتصال لتحديث حالة الدفع — اضغط إعادة المحاولة.',
    };
  }
}
