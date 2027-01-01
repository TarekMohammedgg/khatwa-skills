import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import '../styles/admin.css';
import { getBundlePriceEgp, MAX_BUNDLE_SIZE, SITE_CONFIG } from '../config/site';
import { buildBuyerCodeWhatsappUrl, compressReceiptImage } from '../lib/imageUpload';
import {
  ArrowIcon,
  CheckIcon,
  CloseIcon,
  CopyIcon,
  InstaPayLogo,
  LockIcon,
  LogOutIcon,
  RefreshIcon,
  SearchIcon,
  UnlockIcon,
  VodafoneCashLogo,
  WhatsAppIcon,
} from './Icons';
import { AdminSkillsTab, type DbSkillRecord } from './AdminSkillsTab';

interface PaymentRequestItem {
  id: string;
  buyer_name: string | null;
  phone: string;
  payment_method: 'vodafone_cash' | 'instapay';
  amount_egp: number;
  receipt_path: string | null;
  receipt_url: string | null;
  transfer_ref: string | null;
  source: 'whatsapp' | 'website';
  status: 'pending' | 'approved' | 'rejected';
  buyer_id: string | null;
  access_code: string | null;
  skill_ids: string[];
  skill_titles: string[];
  needs_skill_assignment: boolean;
  created_at: string;
}

interface BuyerItem {
  id: string;
  phone: string;
  access_code: string;
  full_name: string | null;
  plan: string;
  status: 'active' | 'revoked';
  owned_skill_ids: string[];
  owned_skill_titles?: string[];
  created_at: string;
  last_verified_at: string | null;
}

interface GeneratedResult {
  phone: string;
  fullName: string | null;
  accessCode: string;
  alreadyExisted: boolean;
  grantedSkillNames: string[];
  skillNames: string[];
}

type AdminTab = 'requests' | 'new' | 'buyers' | 'skills';
type RequestFilter = 'pending' | 'all' | 'approved';

const ADMIN_TOKEN_KEY = 'khatwa_admin_token_v1';

function formatArabicDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 16);
  }
}

export const AdminPage: React.FC = () => {
  const [token, setToken] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return window.sessionStorage.getItem(ADMIN_TOKEN_KEY);
  });

  // Login state
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Navigation & loaded data
  const [activeTab, setActiveTab] = useState<AdminTab>('requests');
  const [requestFilter, setRequestFilter] = useState<RequestFilter>('pending');
  const [initialLoaded, setInitialLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [requests, setRequests] = useState<PaymentRequestItem[]>([]);
  const [buyers, setBuyers] = useState<BuyerItem[]>([]);
  const [adminSkills, setAdminSkills] = useState<DbSkillRecord[]>([]);
  const [dataError, setDataError] = useState<string | null>(null);
  const [requestsError, setRequestsError] = useState<string | null>(null);
  const [buyersError, setBuyersError] = useState<string | null>(null);
  const [buyerQuery, setBuyerQuery] = useState('');
  const [pendingAssignments, setPendingAssignments] = useState<Record<string, string[]>>({});
  const [transferChecks, setTransferChecks] = useState<Record<string, boolean>>({});

  // Quick activation form
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'vodafone_cash' | 'instapay'>('vodafone_cash');
  const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>([]);
  const [transferRef, setTransferRef] = useState('');
  const [manualTransferVerified, setManualTransferVerified] = useState(false);
  const [receiptBase64, setReceiptBase64] = useState<string | null>(null);
  const [receiptMime, setReceiptMime] = useState<string | null>(null);
  const [receiptName, setReceiptName] = useState<string | null>(null);
  const receiptInputRef = useRef<HTMLInputElement>(null);
  const [createBusy, setCreateBusy] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Inline feedback & lightbox
  const [lastGenerated, setLastGenerated] = useState<GeneratedResult | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [busyRowId, setBusyRowId] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const handleLogout = useCallback(() => {
    window.sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    setToken(null);
    setInitialLoaded(false);
    setRequests([]);
    setBuyers([]);
    setAdminSkills([]);
    setPendingAssignments({});
    setTransferChecks({});
    setManualTransferVerified(false);
    setSelectedSkillIds([]);
    setLastGenerated(null);
    setDataError(null);
    setRequestsError(null);
    setBuyersError(null);
    setCreateError(null);
  }, []);

  const loadData = useCallback(
    async (activeToken: string, isInitial = false) => {
      setDataError(null);
      setRefreshing(true);
      try {
        const [actionsRes, skillsRes] = await Promise.all([
          fetch('/api/admin-actions', {
            method: 'GET',
            headers: { Authorization: `Bearer ${activeToken}` },
          }),
          fetch('/api/admin-skills', {
            method: 'GET',
            headers: { Authorization: `Bearer ${activeToken}` },
          }).catch(() => null),
        ]);

        const data = (await actionsRes.json().catch(() => ({}))) as {
          ok?: boolean;
          requests?: PaymentRequestItem[];
          buyers?: BuyerItem[];
          error?: string;
        };

        if (actionsRes.status === 401) {
          handleLogout();
          setAuthError(data.error || 'انتهت الجلسة — سجّل دخول مرة تانية.');
          return;
        }

        if (!actionsRes.ok || !data.ok) {
          setDataError(data.error || 'تعذّر تحميل البيانات حالياً.');
          return;
        }

        const nextReqs = data.requests ?? [];
        setRequests(nextReqs);
        setBuyers(data.buyers ?? []);

        if (isInitial) {
          const pendingCount = nextReqs.filter((r) => r.status === 'pending').length;
          setRequestFilter(pendingCount > 0 ? 'pending' : 'all');
          setInitialLoaded(true);
        }

        if (skillsRes && skillsRes.ok) {
          const skillsData = (await skillsRes.json().catch(() => ({}))) as {
            ok?: boolean;
            skills?: DbSkillRecord[];
          };
          if (skillsData.ok && Array.isArray(skillsData.skills)) {
            setAdminSkills(skillsData.skills);
          }
        }
      } catch {
        setDataError('مفيش اتصال بالسيرفر حالياً.');
      } finally {
        setRefreshing(false);
      }
    },
    [handleLogout]
  );

  useEffect(() => {
    if (token) {
      void loadData(token, !initialLoaded);
    }
  }, [token, loadData, initialLoaded]);

  useEffect(() => {
    if (!lightboxUrl) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxUrl(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxUrl]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        token?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.token) {
        setAuthError(data.error || 'كلمة السر غير صحيحة.');
        return;
      }
      window.sessionStorage.setItem(ADMIN_TOKEN_KEY, data.token);
      setToken(data.token);
      setPassword('');
    } catch {
      setAuthError('تعذّر الاتصال بالسيرفر.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleReceiptPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setReceiptBase64(null);
    setReceiptMime(null);
    setReceiptName(null);
    if (!file) return;
    setCreateError(null);
    try {
      const compressed = await compressReceiptImage(file);
      setReceiptBase64(compressed.base64);
      setReceiptMime(compressed.mime);
      setReceiptName(file.name);
    } catch (err) {
      e.target.value = '';
      setCreateError(err instanceof Error ? err.message : 'تعذّر قراءة الصورة.');
    }
  };

  const availableAdminSkills = useMemo(
    () => adminSkills.filter((s) => s.status === 'available'),
    [adminSkills]
  );

  const downloadableSkillsCount = useMemo(
    () =>
      adminSkills.filter((s) =>
        s.r2_exists !== undefined ? s.r2_exists : Boolean(s.storage_path || s.file_name)
      ).length,
    [adminSkills]
  );

  const skillNameById = useMemo(
    () => new Map(adminSkills.map((s) => [s.id, s.short_title || s.title])),
    [adminSkills]
  );

  const manualAmount = getBundlePriceEgp(selectedSkillIds.length);

  const toggleManualSkill = (skillId: string) => {
    setCreateError(null);
    setSelectedSkillIds((prev) => {
      if (prev.includes(skillId)) return prev.filter((id) => id !== skillId);
      if (prev.length >= MAX_BUNDLE_SIZE) return prev;
      return [...prev, skillId];
    });
  };

  const togglePendingAssignment = (requestId: string, skillId: string) => {
    setRequestsError(null);
    setPendingAssignments((prev) => {
      const current = prev[requestId] ?? [];
      if (current.includes(skillId)) {
        return { ...prev, [requestId]: current.filter((id) => id !== skillId) };
      }
      if (current.length >= 3) return prev;
      return { ...prev, [requestId]: [...current, skillId] };
    });
  };

  const handleCreateTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setCreateError(null);

    if (!manualAmount) {
      setCreateError('اختار مهارة واحدة أو 4 مهارات أولاً.');
      return;
    }
    if (!manualTransferVerified) {
      setCreateError('أكّد وصول التحويل الفعلي قبل التفعيل.');
      return;
    }

    setCreateBusy(true);
    try {
      const res = await fetch('/api/admin-actions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'create_buyer',
          fullName,
          phone,
          paymentMethod,
          skillIds: selectedSkillIds,
          amountEgp: manualAmount,
          transferRef,
          transferVerified: true,
          receiptBase64,
          receiptMime,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        buyer?: BuyerItem;
        alreadyExisted?: boolean;
        grantedSkillTitles?: string[];
        ownedSkillIds?: string[];
        ownedSkillTitles?: string[];
        error?: string;
      };
      if (res.status === 401) {
        handleLogout();
        return;
      }
      if (!res.ok || !data.ok || !data.buyer) {
        setCreateError(data.error || 'تعذّر تسجيل المعاملة.');
        return;
      }

      const ownedIds = data.ownedSkillIds ?? data.buyer.owned_skill_ids ?? selectedSkillIds;
      const ownedNames =
        data.ownedSkillTitles ??
        data.buyer.owned_skill_titles ??
        ownedIds.map((id) => skillNameById.get(id) || id);
      const grantedNames =
        data.grantedSkillTitles ??
        selectedSkillIds.map((id) => skillNameById.get(id) || id);

      setLastGenerated({
        phone: data.buyer.phone,
        fullName: data.buyer.full_name,
        accessCode: data.buyer.access_code,
        alreadyExisted: Boolean(data.alreadyExisted),
        grantedSkillNames: grantedNames,
        skillNames: ownedNames,
      });

      setFullName('');
      setPhone('');
      setSelectedSkillIds([]);
      setTransferRef('');
      setManualTransferVerified(false);
      setReceiptBase64(null);
      setReceiptMime(null);
      setReceiptName(null);
      if (receiptInputRef.current) receiptInputRef.current.value = '';
      void loadData(token);
    } catch {
      setCreateError('حصل خطأ في الاتصال بالسيرفر.');
    } finally {
      setCreateBusy(false);
    }
  };

  const handleApproveRequest = async (reqItem: PaymentRequestItem) => {
    if (!token) return;
    setRequestsError(null);

    if (!transferChecks[reqItem.id]) {
      setRequestsError('علّم على تأكيد مراجعة التحويل قبل التفعيل.');
      return;
    }

    const assignedIds = reqItem.needs_skill_assignment
      ? pendingAssignments[reqItem.id] ?? []
      : undefined;

    if (
      reqItem.needs_skill_assignment &&
      (!assignedIds || assignedIds.length < 1 || assignedIds.length > 3)
    ) {
      setRequestsError('اختار من 1 إلى 3 مهارات للطلب القديم قبل الموافقة.');
      return;
    }

    setBusyRowId(reqItem.id);
    try {
      const payload: Record<string, unknown> = {
        action: 'approve_request',
        requestId: reqItem.id,
        transferVerified: true,
      };
      if (assignedIds) payload.skillIds = assignedIds;

      const res = await fetch('/api/admin-actions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        buyer?: BuyerItem;
        alreadyExisted?: boolean;
        grantedSkillTitles?: string[];
        ownedSkillIds?: string[];
        ownedSkillTitles?: string[];
        error?: string;
      };
      if (res.status === 401) {
        handleLogout();
        return;
      }
      if (!res.ok || !data.ok || !data.buyer) {
        setRequestsError(data.error || 'تعذّر تفعيل الطلب.');
        return;
      }

      const ownedIds = data.ownedSkillIds ?? data.buyer.owned_skill_ids ?? [];
      const ownedNames =
        data.ownedSkillTitles ??
        data.buyer.owned_skill_titles ??
        ownedIds.map((id) => skillNameById.get(id) || id);
      const grantedNames =
        data.grantedSkillTitles ??
        (reqItem.skill_titles?.length
          ? reqItem.skill_titles
          : (assignedIds ?? []).map((id) => skillNameById.get(id) || id));

      setLastGenerated({
        phone: data.buyer.phone,
        fullName: data.buyer.full_name,
        accessCode: data.buyer.access_code,
        alreadyExisted: Boolean(data.alreadyExisted),
        grantedSkillNames: grantedNames,
        skillNames: ownedNames,
      });

      setPendingAssignments((prev) => {
        const next = { ...prev };
        delete next[reqItem.id];
        return next;
      });
      setTransferChecks((prev) => {
        const next = { ...prev };
        delete next[reqItem.id];
        return next;
      });
      void loadData(token);
    } catch {
      setRequestsError('حصل خطأ في الاتصال بالسيرفر.');
    } finally {
      setBusyRowId(null);
    }
  };

  const handleRejectRequest = async (requestId: string) => {
    if (!token) return;
    setRequestsError(null);
    setBusyRowId(requestId);
    try {
      const res = await fetch('/api/admin-actions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'reject_request', requestId }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.status === 401) {
        handleLogout();
        return;
      }
      if (!res.ok || !data.ok) {
        setRequestsError(data.error || 'تعذّر رفض الطلب.');
        return;
      }
      void loadData(token);
    } catch {
      setRequestsError('حصل خطأ في الاتصال بالسيرفر.');
    } finally {
      setBusyRowId(null);
    }
  };

  const handleToggleBuyer = async (buyer: BuyerItem) => {
    if (!token) return;
    setBuyersError(null);
    setBusyRowId(buyer.id);
    const nextStatus = buyer.status === 'active' ? 'revoked' : 'active';
    try {
      const res = await fetch('/api/admin-actions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'toggle_buyer_status',
          buyerId: buyer.id,
          status: nextStatus,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.status === 401) {
        handleLogout();
        return;
      }
      if (!res.ok || !data.ok) {
        setBuyersError(data.error || 'تعذّر تحديث حالة العميل.');
        return;
      }
      void loadData(token);
    } catch {
      setBuyersError('حصل خطأ في الاتصال بالسيرفر.');
    } finally {
      setBusyRowId(null);
    }
  };

  const copyText = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = code;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 1800);
  };

  const pendingRequests = useMemo(
    () => requests.filter((r) => r.status === 'pending'),
    [requests]
  );

  const visibleRequests = useMemo(() => {
    if (requestFilter === 'pending') return pendingRequests;
    if (requestFilter === 'approved') return requests.filter((r) => r.status === 'approved');
    return requests;
  }, [requests, pendingRequests, requestFilter]);

  const filteredBuyers = useMemo(() => {
    const q = buyerQuery.trim().toLowerCase();
    if (!q) return buyers;
    return buyers.filter(
      (b) =>
        b.phone.toLowerCase().includes(q) ||
        b.access_code.toLowerCase().includes(q) ||
        (b.full_name || '').toLowerCase().includes(q)
    );
  }, [buyers, buyerQuery]);

  const activeBuyerCount = useMemo(
    () => buyers.filter((b) => b.status === 'active').length,
    [buyers]
  );

  // 1) Clean Password Gate
  if (!token) {
    return (
      <div className="adm-login-shell">
        <div className="adm-login-card">
          <div className="adm-login-head">
            <img
              src="/brand/brand-wordmark-light.png"
              alt={SITE_CONFIG.brandName}
              width={96}
              height={34}
              className="adm-brand-logo"
            />
            <h1>لوحة الإدارة</h1>
            <p>ادخل كلمة السر لإدارة الطلبات، العملاء، وتنزيل ملفات المهارات.</p>
          </div>

          <form onSubmit={handleLogin} className="adm-form">
            <label className="adm-field">
              <span className="adm-field-label">كلمة السر</span>
              <input
                type="password"
                required
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="adm-input"
              />
            </label>

            {authError && (
              <div className="adm-alert adm-alert-error" role="alert">
                <span>{authError}</span>
              </div>
            )}

            <button type="submit" disabled={authBusy} className="adm-btn adm-btn-primary adm-btn-lg">
              <LockIcon size={15} />
              <span>{authBusy ? 'جاري الدخول...' : 'دخول'}</span>
            </button>
          </form>

          <a href="/" className="adm-back-link">
            <span>العودة للمتجر</span>
            <ArrowIcon size={14} />
          </a>
        </div>
      </div>
    );
  }

  // 2) Authenticated Operate-Mode Dashboard
  return (
    <div className="adm-shell">
      <header className="adm-header">
        <div className="adm-container adm-header-inner">
          <div className="adm-brand">
            <a href="/" aria-label={SITE_CONFIG.brandName}>
              <img
                src="/brand/brand-wordmark-light.png"
                alt={SITE_CONFIG.brandName}
                width={88}
                height={32}
                className="adm-brand-logo"
              />
            </a>
            <span className="adm-brand-sep" aria-hidden="true">
              /
            </span>
            <h1>لوحة الإدارة</h1>
          </div>

          <div className="adm-header-actions">
            <a href="/" className="adm-btn adm-btn-ghost">
              المتجر
            </a>
            <button
              type="button"
              onClick={() => void loadData(token)}
              disabled={refreshing}
              className="adm-btn adm-btn-ghost"
              title="تحديث البيانات"
            >
              <RefreshIcon size={15} className={refreshing ? 'adm-spin' : undefined} />
              <span>تحديث</span>
            </button>
            <button type="button" onClick={handleLogout} className="adm-btn adm-btn-secondary">
              <LogOutIcon size={15} />
              <span>خروج</span>
            </button>
          </div>
        </div>
      </header>

      <main className="adm-container adm-main">
        {/* Clickable 3-Item Operational Summary Strip */}
        <div className="adm-summary-strip" role="group" aria-label="ملخص سريع">
          <button
            type="button"
            onClick={() => {
              setActiveTab('requests');
              if (pendingRequests.length > 0) setRequestFilter('pending');
            }}
            className={`adm-summary-btn ${activeTab === 'requests' ? 'is-current' : ''}`}
          >
            <span className="adm-summary-label">
              {pendingRequests.length > 0 && <span className="adm-dot" aria-hidden="true" />}
              <span>طلبات للمراجعة</span>
            </span>
            <strong className="adm-summary-value">{pendingRequests.length}</strong>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('buyers')}
            className={`adm-summary-btn ${activeTab === 'buyers' ? 'is-current' : ''}`}
          >
            <span className="adm-summary-label">عملاء مفعّلين</span>
            <strong className="adm-summary-value">{activeBuyerCount}</strong>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('skills')}
            className={`adm-summary-btn ${activeTab === 'skills' ? 'is-current' : ''}`}
          >
            <span className="adm-summary-label">مهارات جاهزة للتنزيل</span>
            <strong className="adm-summary-value">{downloadableSkillsCount}</strong>
          </button>
        </div>

        {/* Inline Code Result Strip (replaces modal popup) */}
        {lastGenerated && (
          <div className="adm-result-strip" role="status">
            <div className="adm-result-body">
              <span className="adm-result-title">
                <UnlockIcon size={14} />
                <span>
                  {lastGenerated.alreadyExisted
                    ? 'تمت إضافة المهارات لحساب العميل الحالي'
                    : 'تم التفعيل وتوليد الكود'}
                </span>
              </span>
              <div className="adm-result-code-row">
                <code dir="ltr" className="adm-result-code">
                  {lastGenerated.accessCode}
                </code>
                <span className="adm-result-buyer">
                  {lastGenerated.fullName ? `${lastGenerated.fullName} · ` : ''}
                  <span dir="ltr">{lastGenerated.phone}</span>
                </span>
              </div>
              {lastGenerated.grantedSkillNames.length > 0 && (
                <div className="adm-skill-tags">
                  {lastGenerated.grantedSkillNames.map((label, idx) => (
                    <span key={`granted-${idx}`} className="adm-skill-tag">
                      {label}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="adm-result-actions">
              <button
                type="button"
                onClick={() => void copyText(lastGenerated.accessCode)}
                className="adm-btn adm-btn-secondary"
              >
                {copiedCode === lastGenerated.accessCode ? (
                  <CheckIcon size={14} />
                ) : (
                  <CopyIcon size={14} />
                )}
                <span>{copiedCode === lastGenerated.accessCode ? 'اتنسخ' : 'نسخ الكود'}</span>
              </button>

              <a
                href={buildBuyerCodeWhatsappUrl(
                  lastGenerated.phone,
                  lastGenerated.accessCode,
                  lastGenerated.fullName,
                  lastGenerated.skillNames
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="adm-btn adm-btn-whatsapp"
              >
                <WhatsAppIcon size={15} variant="white" />
                <span>إرسال واتساب</span>
              </a>

              <button
                type="button"
                onClick={() => setLastGenerated(null)}
                className="adm-icon-btn"
                aria-label="إغلاق"
              >
                <CloseIcon size={15} />
              </button>
            </div>
          </div>
        )}

        {dataError && (
          <div className="adm-alert adm-alert-error" role="alert">
            <span>{dataError}</span>
          </div>
        )}

        {/* Primary Underline Tabs */}
        <nav className="adm-tabs" role="tablist" aria-label="أقسام لوحة الإدارة">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'requests'}
            onClick={() => setActiveTab('requests')}
            className={`adm-tab ${activeTab === 'requests' ? 'is-active' : ''}`}
          >
            <span>الطلبات</span>
            <span className={`adm-tab-count ${pendingRequests.length > 0 ? 'is-pending' : ''}`}>
              {pendingRequests.length > 0 ? pendingRequests.length : requests.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'new'}
            onClick={() => setActiveTab('new')}
            className={`adm-tab ${activeTab === 'new' ? 'is-active' : ''}`}
          >
            <span>تفعيل سريع</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'buyers'}
            onClick={() => setActiveTab('buyers')}
            className={`adm-tab ${activeTab === 'buyers' ? 'is-active' : ''}`}
          >
            <span>العملاء</span>
            <span className="adm-tab-count">{buyers.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'skills'}
            onClick={() => setActiveTab('skills')}
            className={`adm-tab ${activeTab === 'skills' ? 'is-active' : ''}`}
          >
            <span>المهارات</span>
            <span className="adm-tab-count">{adminSkills.length}</span>
          </button>
        </nav>

        {/* TAB 1: Requests */}
        {activeTab === 'requests' && (
          <section className="adm-panel">
            <div className="adm-panel-bar">
              <div className="adm-panel-title-group">
                <h2>طلبات التحويل</h2>
                <p className="adm-panel-sub">
                  {pendingRequests.length} بانتظار المراجعة · {requests.length} إجمالي
                </p>
              </div>

              <div className="adm-seg-group" role="tablist" aria-label="حالة الطلب">
                <button
                  type="button"
                  role="tab"
                  aria-selected={requestFilter === 'pending'}
                  onClick={() => setRequestFilter('pending')}
                  className={`adm-seg-btn ${requestFilter === 'pending' ? 'is-active' : ''}`}
                >
                  قيد المراجعة ({pendingRequests.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={requestFilter === 'all'}
                  onClick={() => setRequestFilter('all')}
                  className={`adm-seg-btn ${requestFilter === 'all' ? 'is-active' : ''}`}
                >
                  الكل ({requests.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={requestFilter === 'approved'}
                  onClick={() => setRequestFilter('approved')}
                  className={`adm-seg-btn ${requestFilter === 'approved' ? 'is-active' : ''}`}
                >
                  مفعّل ({requests.filter((r) => r.status === 'approved').length})
                </button>
              </div>
            </div>

            {requestsError && (
              <div style={{ padding: '12px 20px 0' }}>
                <div className="adm-alert adm-alert-error" role="alert">
                  <span>{requestsError}</span>
                </div>
              </div>
            )}

            {!initialLoaded && refreshing ? (
              <div className="adm-skeleton-list" aria-busy="true">
                <div className="adm-skeleton-row" />
                <div className="adm-skeleton-row" />
                <div className="adm-skeleton-row" />
              </div>
            ) : visibleRequests.length === 0 ? (
              <div className="adm-empty">
                <p>
                  {requestFilter === 'pending'
                    ? 'مفيش طلبات جديدة منتظرة المراجعة.'
                    : 'مفيش معاملات مسجّلة في الفلتر ده.'}
                </p>
                {requestFilter === 'pending' && requests.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setRequestFilter('all')}
                    className="adm-btn adm-btn-secondary"
                  >
                    عرض كل المعاملات ({requests.length})
                  </button>
                )}
              </div>
            ) : (
              <ul className="adm-list">
                {visibleRequests.map((item) => {
                  const assignedIds = pendingAssignments[item.id] ?? [];
                  const isTransferVerified = Boolean(transferChecks[item.id]);
                  const approveDisabled =
                    busyRowId === item.id ||
                    !isTransferVerified ||
                    (item.needs_skill_assignment && assignedIds.length < 1);
                  const skillLabels = item.skill_titles?.length
                    ? item.skill_titles
                    : item.skill_ids || [];

                  return (
                    <li key={item.id} className="adm-row">
                      <div className="adm-row-main">
                        <div className="adm-row-head">
                          <span className="adm-row-title">{item.buyer_name || 'عميل'}</span>
                          <code dir="ltr" className="adm-mono">
                            {item.phone}
                          </code>
                          <span
                            className={`adm-pill ${
                              item.status === 'approved'
                                ? 'adm-pill-ready'
                                : item.status === 'pending'
                                  ? 'adm-pill-pending'
                                  : 'adm-pill-danger'
                            }`}
                          >
                            {item.status === 'approved'
                              ? 'مفعّل'
                              : item.status === 'pending'
                                ? 'قيد المراجعة'
                                : 'مرفوض'}
                          </span>
                        </div>

                        <div className="adm-row-meta">
                          <span>{item.payment_method === 'instapay' ? 'إنستا باي' : 'فودافون كاش'}</span>
                          <span className="adm-meta-sep" aria-hidden="true">
                            ·
                          </span>
                          <strong>{item.amount_egp} ج.م</strong>
                          {item.transfer_ref && (
                            <>
                              <span className="adm-meta-sep" aria-hidden="true">
                                ·
                              </span>
                              <code dir="ltr" className="adm-mono">
                                {item.transfer_ref}
                              </code>
                            </>
                          )}
                          <span className="adm-meta-sep" aria-hidden="true">
                            ·
                          </span>
                          <span>{formatArabicDate(item.created_at)}</span>
                        </div>

                        {skillLabels.length > 0 && (
                          <div className="adm-skill-tags">
                            {skillLabels.map((label, idx) => (
                              <span key={`${item.id}-sk-${idx}`} className="adm-skill-tag">
                                {label}
                              </span>
                            ))}
                          </div>
                        )}

                        {item.needs_skill_assignment && (
                          <div className="adm-assign-box">
                            <p className="adm-assign-note">
                              طلب قديم — اختار 1 إلى 3 مهارات قبل التفعيل:
                            </p>
                            <div className="adm-chip-picker">
                              {availableAdminSkills.map((skill) => {
                                const active = assignedIds.includes(skill.id);
                                const disabled = !active && assignedIds.length >= 3;
                                return (
                                  <label
                                    key={`${item.id}-${skill.id}`}
                                    className={`adm-chip ${active ? 'is-selected' : ''} ${
                                      disabled ? 'is-disabled' : ''
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={active}
                                      disabled={disabled}
                                      onChange={() => togglePendingAssignment(item.id, skill.id)}
                                    />
                                    <span>{skill.short_title || skill.title}</span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {item.status === 'pending' && (
                          <label className="adm-check-row adm-check-inline">
                            <input
                              type="checkbox"
                              checked={isTransferVerified}
                              onChange={(e) => {
                                setRequestsError(null);
                                setTransferChecks((prev) => ({
                                  ...prev,
                                  [item.id]: e.target.checked,
                                }));
                              }}
                            />
                            <span>تأكدت من وصول {item.amount_egp} ج.م على المحفظة / إنستا باي</span>
                          </label>
                        )}
                      </div>

                      <div className="adm-row-actions">
                        {item.receipt_url && (
                          <button
                            type="button"
                            onClick={() => setLightboxUrl(item.receipt_url)}
                            className="adm-receipt-btn"
                            title="عرض الإيصال"
                          >
                            <img src={item.receipt_url} alt="إيصال التحويل" />
                          </button>
                        )}

                        {item.status === 'pending' ? (
                          <>
                            <button
                              type="button"
                              disabled={approveDisabled}
                              onClick={() => void handleApproveRequest(item)}
                              className="adm-btn adm-btn-primary"
                            >
                              {busyRowId === item.id ? 'جاري التفعيل...' : 'تفعيل'}
                            </button>
                            <button
                              type="button"
                              disabled={busyRowId === item.id}
                              onClick={() => void handleRejectRequest(item.id)}
                              className="adm-btn adm-btn-danger-ghost"
                            >
                              رفض
                            </button>
                          </>
                        ) : (
                          item.access_code && (
                            <>
                              <button
                                type="button"
                                onClick={() => void copyText(item.access_code!)}
                                className="adm-code-chip"
                                title="نسخ الكود"
                              >
                                <span dir="ltr">{item.access_code}</span>
                                {copiedCode === item.access_code ? (
                                  <CheckIcon size={13} />
                                ) : (
                                  <CopyIcon size={13} />
                                )}
                              </button>
                              <a
                                href={buildBuyerCodeWhatsappUrl(
                                  item.phone,
                                  item.access_code,
                                  item.buyer_name,
                                  skillLabels
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="adm-btn adm-btn-whatsapp"
                              >
                                <WhatsAppIcon size={14} variant="white" />
                                <span>واتساب</span>
                              </a>
                            </>
                          )
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}

        {/* TAB 2: Quick Manual Activation */}
        {activeTab === 'new' && (
          <section className="adm-panel">
            <div className="adm-panel-bar">
              <div className="adm-panel-title-group">
                <h2>تفعيل عميل جديد</h2>
                <p className="adm-panel-sub">مهارة واحدة بـ 250 ج.م · 4 مهارات بـ 500 ج.م</p>
              </div>
            </div>

            <form onSubmit={handleCreateTransaction} className="adm-panel-body">
              <div className="adm-form-grid">
                <label className="adm-field">
                  <span className="adm-field-label">اسم العميل</span>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="أحمد محمود"
                    className="adm-input"
                  />
                </label>

                <label className="adm-field">
                  <span className="adm-field-label">رقم الموبايل</span>
                  <input
                    type="tel"
                    dir="ltr"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="010XXXXXXXX"
                    className="adm-input adm-input-mono"
                  />
                </label>

                <div className="adm-field">
                  <span className="adm-field-label">طريقة التحويل</span>
                  <div className="adm-method-row">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('vodafone_cash')}
                      className={`adm-method-btn ${paymentMethod === 'vodafone_cash' ? 'is-active' : ''}`}
                    >
                      <VodafoneCashLogo size={17} />
                      <span>فودافون كاش</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('instapay')}
                      className={`adm-method-btn ${paymentMethod === 'instapay' ? 'is-active' : ''}`}
                    >
                      <InstaPayLogo height={13} />
                    </button>
                  </div>
                </div>

                <div className="adm-field">
                  <span className="adm-field-label">الإجمالي</span>
                  <div className="adm-price-box">
                    <span>{manualAmount ? `${manualAmount} ج.م` : '—'}</span>
                    <span className="adm-field-hint">
                      {selectedSkillIds.length} / {MAX_BUNDLE_SIZE}
                    </span>
                  </div>
                </div>

                <div className="adm-field adm-field-full">
                  <span className="adm-field-label">
                    <span>اختار المهارات (1 أو 4)</span>
                    {selectedSkillIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedSkillIds([])}
                        className="adm-btn adm-btn-ghost"
                        style={{ minHeight: 26, padding: '0 8px' }}
                      >
                        مسح الاختيار
                      </button>
                    )}
                  </span>

                  <div className="adm-chip-picker">
                    {availableAdminSkills.map((skill) => {
                      const active = selectedSkillIds.includes(skill.id);
                      const disabled = !active && selectedSkillIds.length >= MAX_BUNDLE_SIZE;
                      return (
                        <label
                          key={skill.id}
                          className={`adm-chip ${active ? 'is-selected' : ''} ${
                            disabled ? 'is-disabled' : ''
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={active}
                            disabled={disabled}
                            onChange={() => toggleManualSkill(skill.id)}
                          />
                          <span>{skill.short_title || skill.title}</span>
                        </label>
                      );
                    })}
                    {availableAdminSkills.length === 0 && (
                      <span className="adm-panel-sub">مفيش مهارات متاحة حالياً.</span>
                    )}
                  </div>
                </div>

                <label className="adm-field">
                  <span className="adm-field-label">
                    <span>رقم العملية</span>
                    <span className="adm-field-hint">اختياري</span>
                  </span>
                  <input
                    type="text"
                    dir="ltr"
                    value={transferRef}
                    onChange={(e) => setTransferRef(e.target.value)}
                    placeholder="IPN-847291"
                    className="adm-input adm-input-mono"
                  />
                </label>

                <label className="adm-field">
                  <span className="adm-field-label">
                    <span>صورة الإيصال</span>
                    <span className="adm-field-hint">{receiptName || 'اختياري'}</span>
                  </span>
                  <input
                    ref={receiptInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleReceiptPick}
                    className="adm-file-input"
                  />
                </label>

                <label className="adm-check-row adm-field-full">
                  <input
                    type="checkbox"
                    checked={manualTransferVerified}
                    onChange={(e) => setManualTransferVerified(e.target.checked)}
                  />
                  <span>
                    تأكدت من وصول التحويل الفعلي
                    {manualAmount ? ` (${manualAmount} ج.م)` : ''}.
                  </span>
                </label>
              </div>

              {createError && (
                <div className="adm-alert adm-alert-error" role="alert">
                  <span>{createError}</span>
                </div>
              )}

              <div>
                <button
                  type="submit"
                  disabled={createBusy || !manualAmount || !manualTransferVerified}
                  className="adm-btn adm-btn-primary adm-btn-lg"
                >
                  <UnlockIcon size={15} />
                  <span>
                    {createBusy
                      ? 'جاري التفعيل...'
                      : manualAmount
                        ? `تفعيل وتوليد الكود (${manualAmount} ج.م)`
                        : 'اختار مهارة واحدة أو 4 مهارات'}
                  </span>
                </button>
              </div>
            </form>
          </section>
        )}

        {/* TAB 3: Buyers Directory */}
        {activeTab === 'buyers' && (
          <section className="adm-panel">
            <div className="adm-panel-bar">
              <div className="adm-panel-title-group">
                <h2>العملاء</h2>
                <p className="adm-panel-sub">
                  {activeBuyerCount} مفعّل من إجمالي {buyers.length}
                </p>
              </div>

              <label className="adm-search">
                <SearchIcon size={15} className="adm-search-icon" />
                <input
                  type="search"
                  value={buyerQuery}
                  onChange={(e) => setBuyerQuery(e.target.value)}
                  placeholder="بحث بالاسم أو الرقم أو الكود..."
                  className="adm-search-input"
                />
              </label>
            </div>

            {buyersError && (
              <div style={{ padding: '12px 20px 0' }}>
                <div className="adm-alert adm-alert-error" role="alert">
                  <span>{buyersError}</span>
                </div>
              </div>
            )}

            {filteredBuyers.length === 0 ? (
              <div className="adm-empty">
                <p>مفيش عملاء مطابقين حالياً.</p>
              </div>
            ) : (
              <ul className="adm-list">
                {filteredBuyers.map((buyer) => {
                  const ownedIds = buyer.owned_skill_ids || [];
                  const ownedNames =
                    buyer.owned_skill_titles && buyer.owned_skill_titles.length > 0
                      ? buyer.owned_skill_titles
                      : ownedIds.map((id) => skillNameById.get(id) || id);

                  return (
                    <li key={buyer.id} className="adm-row">
                      <div className="adm-row-main">
                        <div className="adm-row-head">
                          <span className="adm-row-title">{buyer.full_name || 'عميل خطوة'}</span>
                          <code dir="ltr" className="adm-mono">
                            {buyer.phone}
                          </code>
                          <span
                            className={`adm-pill ${
                              buyer.status === 'active' ? 'adm-pill-ready' : 'adm-pill-danger'
                            }`}
                          >
                            {buyer.status === 'active' ? 'مفعّل' : 'موقوف'}
                          </span>
                        </div>

                        <div className="adm-row-meta">
                          <span>{formatArabicDate(buyer.created_at)}</span>
                          <span className="adm-meta-sep" aria-hidden="true">
                            ·
                          </span>
                          <span>{ownedNames.length} مهارات</span>
                        </div>

                        {ownedNames.length > 0 && (
                          <div className="adm-skill-tags">
                            {ownedNames.map((label, idx) => (
                              <span key={`${buyer.id}-${idx}`} className="adm-skill-tag">
                                {label}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="adm-row-actions">
                        <button
                          type="button"
                          onClick={() => void copyText(buyer.access_code)}
                          className="adm-code-chip"
                          title="نسخ الكود"
                        >
                          <span dir="ltr">{buyer.access_code}</span>
                          {copiedCode === buyer.access_code ? (
                            <CheckIcon size={13} />
                          ) : (
                            <CopyIcon size={13} />
                          )}
                        </button>

                        <a
                          href={buildBuyerCodeWhatsappUrl(
                            buyer.phone,
                            buyer.access_code,
                            buyer.full_name,
                            ownedNames
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="adm-btn adm-btn-whatsapp"
                        >
                          <WhatsAppIcon size={14} variant="white" />
                          <span>واتساب</span>
                        </a>

                        <button
                          type="button"
                          disabled={busyRowId === buyer.id}
                          onClick={() => void handleToggleBuyer(buyer)}
                          className={`adm-btn ${
                            buyer.status === 'active'
                              ? 'adm-btn-danger-ghost'
                              : 'adm-btn-secondary'
                          }`}
                        >
                          {buyer.status === 'active' ? 'إيقاف' : 'تفعيل'}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}

        {/* TAB 4: Skills & Self-Download */}
        {activeTab === 'skills' && (
          <AdminSkillsTab
            token={token}
            onUnauthorized={handleLogout}
            onSkillsLoaded={setAdminSkills}
          />
        )}
      </main>

      <footer className="adm-footer">
        <div className="adm-container adm-footer-inner">
          <span>مهارات خطوة · Cloudflare Pages + D1 + R2</span>
          <div className="adm-footer-links">
            <a
              href="https://dash.cloudflare.com/eb7949b8d69d73585a58085dc587c3d9/workers/d1/databases/c6f719ec-ffde-4536-8046-7fbdac545cb5"
              target="_blank"
              rel="noopener noreferrer"
            >
              قاعدة البيانات D1
            </a>
            <a
              href="https://dash.cloudflare.com/eb7949b8d69d73585a58085dc587c3d9/r2/default/buckets/khatwa-skills-assets"
              target="_blank"
              rel="noopener noreferrer"
            >
              تخزين R2
            </a>
          </div>
        </div>
      </footer>

      {/* Receipt Image Lightbox */}
      {lightboxUrl && (
        <div
          className="adm-lightbox-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxUrl(null);
          }}
        >
          <div className="adm-lightbox-frame">
            <button
              type="button"
              onClick={() => setLightboxUrl(null)}
              className="adm-lightbox-close"
              aria-label="إغلاق الصورة"
            >
              <CloseIcon size={17} />
            </button>
            <img src={lightboxUrl} alt="صورة إيصال التحويل" />
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPage;
