export interface BuyerAccessSession {
  token: string;
  phone: string;
  plan: string;
  fullName?: string | null;
  ownedSkillIds: string[];
  verifiedAt: string;
}

const STORAGE_KEY = 'khatwa_buyer_access_v1';

export function getSavedAccess(): BuyerAccessSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<BuyerAccessSession>;
    if (!parsed?.token || !parsed?.phone) return null;
    return {
      token: parsed.token,
      phone: parsed.phone,
      plan: parsed.plan || 'selected-skills',
      fullName: parsed.fullName ?? null,
      ownedSkillIds: Array.isArray(parsed.ownedSkillIds)
        ? parsed.ownedSkillIds.filter((id): id is string => typeof id === 'string')
        : [],
      verifiedAt: parsed.verifiedAt || new Date().toISOString(),
    };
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
      buyer?: {
        phone: string;
        plan: string;
        fullName?: string | null;
        ownedSkillIds?: string[];
      };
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
      ownedSkillIds: Array.isArray(data.buyer.ownedSkillIds)
        ? data.buyer.ownedSkillIds
        : [],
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

export async function refreshBuyerAccess(
  current: BuyerAccessSession
): Promise<{ ok: true; session: BuyerAccessSession } | { ok: false; revokedOrExpired: boolean }> {
  try {
    const res = await fetch('/api/verify-access', {
      method: 'GET',
      headers: { Authorization: `Bearer ${current.token}` },
    });

    if (res.status === 401 || res.status === 403) {
      clearAccess();
      return { ok: false, revokedOrExpired: true };
    }

    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      buyer?: {
        phone: string;
        plan: string;
        fullName?: string | null;
        ownedSkillIds?: string[];
      };
    };

    if (!res.ok || !data.ok || !data.buyer) {
      return { ok: false, revokedOrExpired: false };
    }

    const next: BuyerAccessSession = {
      ...current,
      phone: data.buyer.phone,
      plan: data.buyer.plan,
      fullName: data.buyer.fullName ?? current.fullName ?? null,
      ownedSkillIds: Array.isArray(data.buyer.ownedSkillIds)
        ? data.buyer.ownedSkillIds
        : [],
      verifiedAt: new Date().toISOString(),
    };
    if (getSavedAccess()?.token !== current.token) {
      return { ok: false, revokedOrExpired: false };
    }
    saveAccess(next);
    return { ok: true, session: next };
  } catch {
    return { ok: false, revokedOrExpired: false };
  }
}

export async function requestSkillDownload(
  token: string,
  fileName: string,
  skillId?: string
): Promise<
  | { ok: true; downloadUrl: string }
  | { ok: false; error: string; expired?: boolean; notEntitled?: boolean }
> {
  try {
    const res = await fetch('/api/download-skill', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, fileName, skillId }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      code?: string;
      downloadUrl?: string;
      error?: string;
    };

    if (res.status === 403 && data.code === 'NOT_ENTITLED') {
      return {
        ok: false,
        notEntitled: true,
        error: data.error || 'المهارة دي مش ضمن باقتك الحالية.',
      };
    }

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
