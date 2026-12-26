export interface BuyerAccessSession {
  token: string;
  phone: string;
  plan: string;
  fullName?: string | null;
  verifiedAt: string;
}

const STORAGE_KEY = 'khatwa_buyer_access_v1';

export function getSavedAccess(): BuyerAccessSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as BuyerAccessSession;
    if (!parsed?.token || !parsed?.phone) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveAccess(session: BuyerAccessSession): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function clearAccess(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export async function verifyBuyerAccess(
  phone: string,
  accessCode: string
): Promise<{ ok: true; session: BuyerAccessSession } | { ok: false; error: string }> {
  try {
    const res = await fetch('/api/verify-access', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, accessCode }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      token?: string;
      buyer?: { phone: string; plan: string; fullName?: string | null };
      error?: string;
    };

    if (!res.ok || !data.ok || !data.token || !data.buyer) {
      return {
        ok: false,
        error: data.error || 'تعذّر التحقق من الكود. تأكد من البيانات وجرب تاني.',
      };
    }

    const session: BuyerAccessSession = {
      token: data.token,
      phone: data.buyer.phone,
      plan: data.buyer.plan,
      fullName: data.buyer.fullName ?? null,
      verifiedAt: new Date().toISOString(),
    };
    saveAccess(session);
    return { ok: true, session };
  } catch {
    return {
      ok: false,
      error: 'مفيش اتصال بخدمة التحقق دلوقتي — جرب تاني أو راسلنا على واتساب.',
    };
  }
}

export async function requestSkillDownload(
  token: string,
  fileName: string,
  skillId?: string
): Promise<{ ok: true; downloadUrl: string } | { ok: false; error: string; expired?: boolean }> {
  try {
    const res = await fetch('/api/download-skill', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, fileName, skillId }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      downloadUrl?: string;
      error?: string;
    };

    if (res.status === 401 || res.status === 403) {
      clearAccess();
      return {
        ok: false,
        expired: true,
        error: data.error || 'انتهت جلسة التفعيل — ادخل رقمك والكود مرة تانية.',
      };
    }

    if (!res.ok || !data.ok || !data.downloadUrl) {
      return {
        ok: false,
        error: data.error || 'تعذّر تجهيز ملف التحميل حالياً.',
      };
    }

    return { ok: true, downloadUrl: data.downloadUrl };
  } catch {
    return {
      ok: false,
      error: 'حصلت مشكلة في الاتصال أثناء التحميل — جرب تاني بعد لحظات.',
    };
  }
}
