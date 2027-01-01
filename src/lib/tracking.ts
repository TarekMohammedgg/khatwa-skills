export type TrackedPaymentStatus = 'pending' | 'approved' | 'rejected';

export interface SavedTrackedRequest {
  requestId: string;
  savedAt: string;
}

export interface PaymentStatusSnapshot {
  requestId: string;
  status: TrackedPaymentStatus;
  amountEgp: number;
  paymentMethod: 'vodafone_cash' | 'instapay';
  skillIds: string[];
  skillTitles: string[];
  createdAt: string;
  reviewedAt: string | null;
}

const TRACKING_STORAGE_KEY = 'khatwa_payment_requests_v1';
const MAX_SAVED_REQUESTS = 10;
const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidTrackingRequestId(value: unknown): value is string {
  return typeof value === 'string' && UUID_V4_REGEX.test(value.trim());
}

export function getSavedTrackedRequests(): SavedTrackedRequest[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(TRACKING_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const out: SavedTrackedRequest[] = [];
    for (const item of parsed) {
      const id = typeof item?.requestId === 'string' ? item.requestId.trim() : '';
      if (!isValidTrackingRequestId(id) || seen.has(id)) continue;
      seen.add(id);
      out.push({
        requestId: id,
        savedAt: typeof item?.savedAt === 'string' ? item.savedAt : new Date().toISOString(),
      });
      if (out.length >= MAX_SAVED_REQUESTS) break;
    }
    return out;
  } catch {
    return [];
  }
}

export function saveTrackedRequest(requestId: string): SavedTrackedRequest[] {
  const cleanId = requestId.trim();
  if (!isValidTrackingRequestId(cleanId)) {
    return getSavedTrackedRequests();
  }
  const existing = getSavedTrackedRequests().filter((item) => item.requestId !== cleanId);
  const next: SavedTrackedRequest[] = [
    { requestId: cleanId, savedAt: new Date().toISOString() },
    ...existing,
  ].slice(0, MAX_SAVED_REQUESTS);

  if (typeof window !== 'undefined') {
    try {
      // Save strictly random request UUID + timestamp — no phone, name, transfer ref, or access code.
      window.localStorage.setItem(TRACKING_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota / private mode failures
    }
  }
  return next;
}

export function removeTrackedRequest(requestId: string): SavedTrackedRequest[] {
  const cleanId = requestId.trim();
  const next = getSavedTrackedRequests().filter((item) => item.requestId !== cleanId);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(TRACKING_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  }
  return next;
}

export async function fetchPaymentStatus(
  requestId: string
): Promise<
  | { ok: true; request: PaymentStatusSnapshot }
  | { ok: false; notFound?: boolean; error: string }
> {
  const cleanId = requestId.trim();
  if (!isValidTrackingRequestId(cleanId)) {
    return { ok: false, error: 'معرّف متابعة الطلب غير صالح.' };
  }

  try {
    const res = await fetch(
      `/api/payment-status?requestId=${encodeURIComponent(cleanId)}`,
      { method: 'GET', cache: 'no-store' }
    );
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      request?: PaymentStatusSnapshot;
      error?: string;
    };

    if (res.status === 404) {
      return { ok: false, notFound: true, error: data.error || 'الطلب غير موجود.' };
    }

    if (!res.ok || !data.ok || !data.request) {
      return {
        ok: false,
        error: data.error || 'تعذّر تحديث حالة الطلب حالياً.',
      };
    }

    return { ok: true, request: data.request };
  } catch {
    return {
      ok: false,
      error: 'تعذّر الاتصال لتحديث حالة الطلب.',
    };
  }
}
