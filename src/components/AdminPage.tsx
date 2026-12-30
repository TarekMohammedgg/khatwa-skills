import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { SITE_CONFIG } from '../config/site';
import { buildBuyerCodeWhatsappUrl, compressReceiptImage } from '../lib/imageUpload';
import {
  ArrowIcon,
  CheckIcon,
  CloseIcon,
  CopyIcon,
  InstaPayLogo,
  LockIcon,
  SearchIcon,
  UnlockIcon,
  VodafoneCashLogo,
  WhatsAppIcon,
} from './Icons';
import { AdminSkillsTab } from './AdminSkillsTab';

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
  created_at: string;
}

interface BuyerItem {
  id: string;
  phone: string;
  access_code: string;
  full_name: string | null;
  plan: string;
  status: 'active' | 'revoked';
  created_at: string;
  last_verified_at: string | null;
}

interface GeneratedResult {
  phone: string;
  fullName: string | null;
  accessCode: string;
  alreadyExisted: boolean;
}

type AdminTab = 'new' | 'requests' | 'buyers' | 'skills';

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

  // Dashboard state
  const [activeTab, setActiveTab] = useState<AdminTab>('new');
  const [requests, setRequests] = useState<PaymentRequestItem[]>([]);
  const [buyers, setBuyers] = useState<BuyerItem[]>([]);
  const [skillsCount, setSkillsCount] = useState<number | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);
  const [buyerQuery, setBuyerQuery] = useState('');

  // New transaction form state
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'vodafone_cash' | 'instapay'>('vodafone_cash');
  const [amountEgp, setAmountEgp] = useState('250');
  const [transferRef, setTransferRef] = useState('');
  const [receiptBase64, setReceiptBase64] = useState<string | null>(null);
  const [receiptMime, setReceiptMime] = useState<string | null>(null);
  const [receiptName, setReceiptName] = useState<string | null>(null);
  const [createBusy, setCreateBusy] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [lastGenerated, setLastGenerated] = useState<GeneratedResult | null>(null);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [busyRowId, setBusyRowId] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const handleLogout = useCallback(() => {
    window.sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    setToken(null);
    setRequests([]);
    setBuyers([]);
    setSkillsCount(null);
    setLastGenerated(null);
    setShowCodeModal(false);
  }, []);

  const loadData = useCallback(
    async (activeToken: string) => {
      setDataError(null);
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

        if (skillsRes && skillsRes.ok) {
          const skillsData = (await skillsRes.json().catch(() => ({}))) as {
            ok?: boolean;
            skills?: unknown[];
          };
          if (skillsData.ok && Array.isArray(skillsData.skills)) {
            setSkillsCount(skillsData.skills.length);
          }
        }
      } catch {
        setDataError('مفيش اتصال بالسيرفر حالياً.');
      }
    },
    [handleLogout]
  );

  useEffect(() => {
    if (token) {
      void loadData(token);
    }
  }, [token, activeTab, loadData]);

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
    if (!file) {
      setReceiptBase64(null);
      setReceiptMime(null);
      setReceiptName(null);
      return;
    }
    setCreateError(null);
    try {
      const compressed = await compressReceiptImage(file);
      setReceiptBase64(compressed.base64);
      setReceiptMime(compressed.mime);
      setReceiptName(file.name);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'تعذّر قراءة الصورة.');
    }
  };

  const handleCreateTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setCreateError(null);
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
          amountEgp: Number(amountEgp) || 250,
          transferRef,
          receiptBase64,
          receiptMime,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        buyer?: BuyerItem;
        alreadyExisted?: boolean;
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

      setLastGenerated({
        phone: data.buyer.phone,
        fullName: data.buyer.full_name,
        accessCode: data.buyer.access_code,
        alreadyExisted: Boolean(data.alreadyExisted),
      });
      setShowCodeModal(true);
      setFullName('');
      setPhone('');
      setTransferRef('');
      setReceiptBase64(null);
      setReceiptMime(null);
      setReceiptName(null);
      void loadData(token);
    } catch {
      setCreateError('حصل خطأ في الاتصال بالسيرفر.');
    } finally {
      setCreateBusy(false);
    }
  };

  const handleApproveRequest = async (reqItem: PaymentRequestItem) => {
    if (!token) return;
    setBusyRowId(reqItem.id);
    try {
      const res = await fetch('/api/admin-actions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'approve_request', requestId: reqItem.id }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        buyer?: BuyerItem;
        alreadyExisted?: boolean;
      };
      if (res.ok && data.ok && data.buyer) {
        setLastGenerated({
          phone: data.buyer.phone,
          fullName: data.buyer.full_name,
          accessCode: data.buyer.access_code,
          alreadyExisted: Boolean(data.alreadyExisted),
        });
        setShowCodeModal(true);
        void loadData(token);
      }
    } finally {
      setBusyRowId(null);
    }
  };

  const handleRejectRequest = async (requestId: string) => {
    if (!token) return;
    setBusyRowId(requestId);
    try {
      await fetch('/api/admin-actions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'reject_request', requestId }),
      });
      void loadData(token);
    } finally {
      setBusyRowId(null);
    }
  };

  const handleToggleBuyer = async (buyer: BuyerItem) => {
    if (!token) return;
    setBusyRowId(buyer.id);
    const nextStatus = buyer.status === 'active' ? 'revoked' : 'active';
    try {
      await fetch('/api/admin-actions', {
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
      void loadData(token);
    } finally {
      setBusyRowId(null);
    }
  };

  useEffect(() => {
    if (!showCodeModal && !lightboxUrl) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowCodeModal(false);
        setLightboxUrl(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showCodeModal, lightboxUrl]);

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
    window.setTimeout(() => setCopiedCode(null), 2000);
  };

  const pendingRequests = useMemo(
    () => requests.filter((r) => r.status === 'pending'),
    [requests]
  );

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

  // 1) Password Gate
  if (!token) {
    return (
      <div className="admin-login-shell">
        <div className="admin-login-box">
          <div className="admin-login-brand">
            <img
              src="/brand/brand-wordmark-light.png"
              alt={SITE_CONFIG.brandName}
              width={116}
              height={42}
            />
            <h1>لوحة إدارة مهارات خطوة</h1>
            <p>سجّل دخول بكلمة سر الإدارة لتسجيل المعاملات ومراجعة الإيصالات وتوليد أكواد التفعيل.</p>
          </div>

          <form onSubmit={handleLogin} className="admin-form">
            <label className="admin-field">
              <span>كلمة سر الإدارة</span>
              <input
                type="password"
                required
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="ادخل كلمة السر"
                className="admin-input"
              />
            </label>

            {authError && <p className="verify-error-text">{authError}</p>}

            <button type="submit" disabled={authBusy} className="btn-primary">
              <LockIcon size={16} />
              <span>{authBusy ? 'جاري الدخول...' : 'دخول لوحة الإدارة'}</span>
            </button>
          </form>

          <a href="/" className="admin-back-link">
            <span>العودة لصفحة مهارات خطوة</span>
            <ArrowIcon size={14} />
          </a>
        </div>
      </div>
    );
  }

  // 2) Authenticated Admin Workspace
  return (
    <div className="admin-shell">
      <header className="admin-header">
        <div className="container admin-header-inner">
          <div className="admin-header-brand">
            <a href="/" aria-label={SITE_CONFIG.brandName}>
              <img
                src="/brand/brand-wordmark-light.png"
                alt={SITE_CONFIG.brandName}
                width={100}
                height={36}
                className="brand-wordmark"
              />
            </a>
            <span className="admin-header-sep" aria-hidden="true">/</span>
            <h1>إدارة المعاملات والمهارات</h1>
          </div>

          <div className="admin-header-actions">
            <a
              href="https://dash.cloudflare.com/eb7949b8d69d73585a58085dc587c3d9/workers/d1/databases/c6f719ec-ffde-4536-8046-7fbdac545cb5"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary btn-sm"
            >
              قاعدة البيانات D1
            </a>
            <a
              href="https://dash.cloudflare.com/eb7949b8d69d73585a58085dc587c3d9/r2/default/buckets/khatwa-skills-assets"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary btn-sm"
            >
              ملفات R2
            </a>
            <button type="button" onClick={handleLogout} className="btn-secondary btn-sm">
              خروج
            </button>
          </div>
        </div>
      </header>

      <main className="container admin-main">
        {/* Compact Summary Row */}
        <div className="admin-stats-strip">
          <div className="admin-stat-item">
            <span>طلبات بانتظار المراجعة</span>
            <strong>{pendingRequests.length}</strong>
          </div>
          <div className="admin-stat-item">
            <span>العملاء المفعّلين</span>
            <strong>{activeBuyerCount}</strong>
          </div>
          <div className="admin-stat-item">
            <span>إجمالي المعاملات المسجّلة</span>
            <strong>{requests.length}</strong>
          </div>
        </div>

        {/* Highlight Banner for Latest Generated Activation Code */}
        {lastGenerated && (
          <div className="admin-code-banner" role="status">
            <div className="admin-code-banner-main">
              <span className="notion-unlocked-tag">
                <UnlockIcon size={15} />
                <span>
                  {lastGenerated.alreadyExisted
                    ? 'العميل مفعّل بالفعل — ده نفس كوده الحالي'
                    : 'تم تسجيل المعاملة وتوليد الكود بنجاح'}
                </span>
              </span>
              <div className="admin-code-readout">
                <code dir="ltr">{lastGenerated.accessCode}</code>
                <span>
                  {lastGenerated.fullName ? `${lastGenerated.fullName} · ` : ''}
                  <span dir="ltr">{lastGenerated.phone}</span>
                </span>
              </div>
            </div>

            <div className="admin-code-banner-actions">
              <button
                type="button"
                onClick={() => void copyText(lastGenerated.accessCode)}
                className="btn-secondary btn-sm"
              >
                {copiedCode === lastGenerated.accessCode ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
                <span>{copiedCode === lastGenerated.accessCode ? 'اتنسخ الكود' : 'نسخ الكود'}</span>
              </button>
              <a
                href={buildBuyerCodeWhatsappUrl(
                  lastGenerated.phone,
                  lastGenerated.accessCode,
                  lastGenerated.fullName
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-whatsapp-sm"
              >
                <WhatsAppIcon size={16} variant="white" />
                <span>ابعت الكود على واتساب</span>
              </a>
            </div>
          </div>
        )}

        {dataError && <p className="verify-error-text">{dataError}</p>}

        {/* Admin Navigation Tabs */}
        <div className="library-filter-bar admin-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'new'}
            onClick={() => setActiveTab('new')}
            className={`library-filter-pill ${activeTab === 'new' ? 'is-active' : ''}`}
          >
            <span className="library-filter-label">
              <span>رفع معاملة وتوليد كود</span>
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'requests'}
            onClick={() => setActiveTab('requests')}
            className={`library-filter-pill ${activeTab === 'requests' ? 'is-active' : ''}`}
          >
            <span className="library-filter-label">
              <span>المعاملات والإيصالات</span>
              <span className="library-filter-count">{pendingRequests.length}</span>
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'buyers'}
            onClick={() => setActiveTab('buyers')}
            className={`library-filter-pill ${activeTab === 'buyers' ? 'is-active' : ''}`}
          >
            <span className="library-filter-label">
              <span>العملاء المفعّلين</span>
              <span className="library-filter-count">{buyers.length}</span>
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'skills'}
            onClick={() => setActiveTab('skills')}
            className={`library-filter-pill ${activeTab === 'skills' ? 'is-active' : ''}`}
          >
            <span className="library-filter-label">
              <span>المهارات والملفات</span>
              {skillsCount !== null && <span className="library-filter-count">{skillsCount}</span>}
            </span>
          </button>
        </div>

        {/* TAB 1: Direct Transaction Upload (Name + Phone + Method + Receipt -> Instant Code) */}
        {activeTab === 'new' && (
          <section className="admin-panel">
            <div className="admin-panel-head">
              <h2>رفع معاملة جديدة وتوليد كود فوري</h2>
              <p>اكتب اسم العميل ورقمه وارفع سكرين التحويل (اختياري) — الكود بيتولّد أوتوماتيك ويتحفظ في Cloudflare D1.</p>
            </div>

            <form onSubmit={handleCreateTransaction} className="admin-tx-form">
              <div className="admin-form-grid">
                <label className="admin-field">
                  <span>اسم العميل</span>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="مثال: أحمد محمود"
                    className="admin-input"
                  />
                </label>

                <label className="admin-field">
                  <span>رقم موبايل العميل</span>
                  <input
                    type="tel"
                    dir="ltr"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="010XXXXXXXX"
                    className="admin-input admin-input-mono"
                  />
                </label>

                <div className="admin-field">
                  <span>طريقة التحويل</span>
                  <div className="admin-method-row">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('vodafone_cash')}
                      className={`admin-method-btn ${paymentMethod === 'vodafone_cash' ? 'is-active' : ''}`}
                    >
                      <VodafoneCashLogo size={18} />
                      <span>فودافون كاش</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('instapay')}
                      className={`admin-method-btn ${paymentMethod === 'instapay' ? 'is-active' : ''}`}
                    >
                      <InstaPayLogo height={14} />
                    </button>
                  </div>
                </div>

                <label className="admin-field">
                  <span>المبلغ (ج.م)</span>
                  <input
                    type="number"
                    dir="ltr"
                    min={1}
                    value={amountEgp}
                    onChange={(e) => setAmountEgp(e.target.value)}
                    className="admin-input admin-input-mono"
                  />
                </label>

                <label className="admin-field">
                  <span>رقم العملية / ملاحظة (اختياري)</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={transferRef}
                    onChange={(e) => setTransferRef(e.target.value)}
                    placeholder="مثال: IPN-847291"
                    className="admin-input admin-input-mono"
                  />
                </label>

                <label className="admin-field">
                  <span>صورة سكرين التحويل (اختياري)</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleReceiptPick}
                    className="admin-file-input"
                  />
                  {receiptName && <small className="admin-file-note">تم اختيار: {receiptName}</small>}
                </label>
              </div>

              {createError && <p className="verify-error-text">{createError}</p>}

              <div className="admin-form-foot">
                <button type="submit" disabled={createBusy} className="btn-primary">
                  <UnlockIcon size={16} />
                  <span>{createBusy ? 'جاري التسجيل وتوليد الكود...' : 'سجّل المعاملة وولّد الكود الآن'}</span>
                </button>
              </div>
            </form>
          </section>
        )}

        {/* TAB 2: Payment Requests & Uploaded Receipts */}
        {activeTab === 'requests' && (
          <section className="admin-panel">
            <div className="admin-panel-head">
              <h2>سجل المعاملات والإيصالات</h2>
              <p>أي عميل بيرفع إيصاله من الموقع بيظهر هنا بحالة «قيد المراجعة» — وافق بكليك واحدة لتوليد الكود.</p>
            </div>

            {requests.length === 0 ? (
              <p className="admin-empty-copy">مفيش معاملات متسجلة لسه.</p>
            ) : (
              <ul className="admin-list">
                {requests.map((item) => (
                  <li key={item.id} className="admin-list-row">
                    <div className="admin-list-main">
                      <div className="admin-row-title-line">
                        <strong>{item.buyer_name || 'بدون اسم'}</strong>
                        <code dir="ltr">{item.phone}</code>
                        <span
                          className={`manifest-pill ${
                            item.status === 'approved'
                              ? 'is-ready'
                              : item.status === 'pending'
                                ? 'is-soon'
                                : 'is-rejected'
                          }`}
                        >
                          {item.status === 'approved'
                            ? 'تم التفعيل'
                            : item.status === 'pending'
                              ? 'قيد المراجعة'
                              : 'مرفوض'}
                        </span>
                      </div>

                      <div className="admin-row-meta">
                        <span>{item.payment_method === 'instapay' ? 'إنستا باي' : 'فودافون كاش'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.amount_egp} ج.م</span>
                        {item.transfer_ref && (
                          <>
                            <span aria-hidden="true">·</span>
                            <code dir="ltr">{item.transfer_ref}</code>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>{formatArabicDate(item.created_at)}</span>
                      </div>

                      {item.access_code && (
                        <div className="admin-row-code-line">
                          <span>الكود:</span>
                          <code dir="ltr">{item.access_code}</code>
                        </div>
                      )}
                    </div>

                    <div className="admin-list-actions">
                      {item.receipt_url && (
                        <button
                          type="button"
                          onClick={() => setLightboxUrl(item.receipt_url)}
                          className="admin-receipt-thumb-btn"
                          title="عرض صورة الإيصال"
                        >
                          <img src={item.receipt_url} alt="إيصال التحويل" />
                        </button>
                      )}

                      {item.status === 'pending' ? (
                        <>
                          <button
                            type="button"
                            disabled={busyRowId === item.id}
                            onClick={() => void handleApproveRequest(item)}
                            className="btn-primary btn-sm"
                          >
                            {busyRowId === item.id ? 'جاري التفعيل...' : 'موافقة وتوليد كود'}
                          </button>
                          <button
                            type="button"
                            disabled={busyRowId === item.id}
                            onClick={() => void handleRejectRequest(item.id)}
                            className="btn-secondary btn-sm"
                          >
                            رفض
                          </button>
                        </>
                      ) : (
                        item.access_code && (
                          <a
                            href={buildBuyerCodeWhatsappUrl(
                              item.phone,
                              item.access_code,
                              item.buyer_name
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-whatsapp-sm"
                          >
                            <WhatsAppIcon size={15} variant="white" />
                            <span>واتساب</span>
                          </a>
                        )
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {/* TAB 3: Active Buyers Directory */}
        {activeTab === 'buyers' && (
          <section className="admin-panel">
            <div className="admin-panel-head admin-panel-head-row">
              <div>
                <h2>العملاء المفعّلين</h2>
                <p>ابحث بالاسم أو الرقم أو كود التفعيل، أو أعد إرسال الكود على واتساب.</p>
              </div>
              <label className="library-search-box">
                <SearchIcon size={15} className="library-search-icon" />
                <input
                  type="search"
                  value={buyerQuery}
                  onChange={(e) => setBuyerQuery(e.target.value)}
                  placeholder="ابحث بالاسم أو الرقم أو الكود..."
                  className="library-search-input"
                />
              </label>
            </div>

            {filteredBuyers.length === 0 ? (
              <p className="admin-empty-copy">مفيش عملاء مطابقين حالياً.</p>
            ) : (
              <ul className="admin-list">
                {filteredBuyers.map((buyer) => (
                  <li key={buyer.id} className="admin-list-row">
                    <div className="admin-list-main">
                      <div className="admin-row-title-line">
                        <strong>{buyer.full_name || 'عميل خطوة'}</strong>
                        <code dir="ltr">{buyer.phone}</code>
                        <span
                          className={`manifest-pill ${
                            buyer.status === 'active' ? 'is-ready' : 'is-rejected'
                          }`}
                        >
                          {buyer.status === 'active' ? 'مفعّل' : 'موقوف'}
                        </span>
                      </div>
                      <div className="admin-row-code-line">
                        <code dir="ltr">{buyer.access_code}</code>
                        <span aria-hidden="true">·</span>
                        <span>تاريخ التفعيل: {formatArabicDate(buyer.created_at)}</span>
                      </div>
                    </div>

                    <div className="admin-list-actions">
                      <button
                        type="button"
                        onClick={() => void copyText(buyer.access_code)}
                        className="btn-secondary btn-sm"
                      >
                        {copiedCode === buyer.access_code ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
                        <span>{copiedCode === buyer.access_code ? 'اتنسخ' : 'نسخ'}</span>
                      </button>

                      <a
                        href={buildBuyerCodeWhatsappUrl(
                          buyer.phone,
                          buyer.access_code,
                          buyer.full_name
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-whatsapp-sm"
                      >
                        <WhatsAppIcon size={15} variant="white" />
                        <span>واتساب</span>
                      </a>

                      <button
                        type="button"
                        disabled={busyRowId === buyer.id}
                        onClick={() => void handleToggleBuyer(buyer)}
                        className="btn-secondary btn-sm"
                      >
                        {buyer.status === 'active' ? 'إيقاف' : 'إعادة تفعيل'}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {/* TAB 4: Skills, Prompts & Video/Visual AI Assets Manager */}
        {activeTab === 'skills' && (
          <AdminSkillsTab
            token={token}
            onUnauthorized={handleLogout}
            onCountChange={setSkillsCount}
          />
        )}
      </main>

      {/* Generated Activation Code Confirmation Modal */}
      {showCodeModal && lastGenerated && (
        <div
          className="notion-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCodeModal(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="generated-code-modal-title"
            className="admin-code-modal"
          >
            <div className="admin-code-modal-top">
              <span className="admin-code-modal-badge" aria-hidden="true">
                <CheckIcon size={20} />
              </span>
              <button
                type="button"
                onClick={() => setShowCodeModal(false)}
                className="notion-close-btn"
                aria-label="إغلاق"
              >
                <CloseIcon size={18} />
              </button>
            </div>

            <div className="admin-code-modal-copy">
              <h2 id="generated-code-modal-title">
                {lastGenerated.alreadyExisted
                  ? 'العميل مفعّل بالفعل — ده كوده الحالي'
                  : 'تم توليد الكود بنجاح'}
              </h2>
              <p>
                {lastGenerated.fullName ? `${lastGenerated.fullName} · ` : ''}
                <span dir="ltr">{lastGenerated.phone}</span>
              </p>
            </div>

            <div className="admin-code-modal-box">
              <span className="admin-code-modal-label">كود التفعيل الخاص بالعميل</span>
              <code className="admin-code-modal-value" dir="ltr">
                {lastGenerated.accessCode}
              </code>
            </div>

            <div className="admin-code-modal-actions">
              <button
                type="button"
                onClick={() => void copyText(lastGenerated.accessCode)}
                className="btn-primary"
              >
                {copiedCode === lastGenerated.accessCode ? (
                  <CheckIcon size={17} />
                ) : (
                  <CopyIcon size={17} />
                )}
                <span>
                  {copiedCode === lastGenerated.accessCode ? 'تم نسخ الكود بنجاح' : 'نسخ الكود'}
                </span>
              </button>

              <a
                href={buildBuyerCodeWhatsappUrl(
                  lastGenerated.phone,
                  lastGenerated.accessCode,
                  lastGenerated.fullName
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-whatsapp-full"
              >
                <WhatsAppIcon size={18} variant="white" />
                <span>ابعت الكود للعميل على واتساب</span>
              </a>

              <button
                type="button"
                onClick={() => setShowCodeModal(false)}
                className="btn-secondary btn-sm"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Receipt Lightbox */}
      {lightboxUrl && (
        <div
          className="notion-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxUrl(null);
          }}
        >
          <div className="admin-lightbox">
            <button
              type="button"
              onClick={() => setLightboxUrl(null)}
              className="notion-close-btn admin-lightbox-close"
              aria-label="إغلاق الصورة"
            >
              <CloseIcon size={18} />
            </button>
            <img src={lightboxUrl} alt="صورة إيصال التحويل" />
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPage;
