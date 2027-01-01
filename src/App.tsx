import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { COPY } from './config/copy';
import {
  DEFAULT_LIVE_PRICING,
  getBundlePriceEgp,
  MAX_BUNDLE_SIZE,
  SITE_CONFIG,
  type LivePricingConfig,
} from './config/site';
import { SKILLS_CATALOG, type SkillItem } from './config/skills';
import { SkillsShowcase } from './components/SkillsShowcase';
import { OfferPaymentSection } from './components/OfferPaymentSection';
import { CheckoutStatusSection } from './components/CheckoutStatusSection';
import { getSavedAccess, refreshBuyerAccess, type BuyerAccessSession } from './lib/access';
import {
  fetchCheckoutAvailability,
  getCheckoutOrderIdFromUrl,
  getSavedCheckoutOrders,
  removeSavedCheckoutOrder,
  setCheckoutOrderIdInUrl,
  updateSavedCheckoutOrderStatus,
  type CheckoutOrderStatus,
  type SavedCheckoutOrder,
} from './lib/checkout';
import {
  fetchPaymentStatus,
  getSavedTrackedRequests,
  removeTrackedRequest,
  saveTrackedRequest,
  type PaymentStatusSnapshot,
  type SavedTrackedRequest,
} from './lib/tracking';
import {
  ArrowIcon,
  ChevronDownIcon,
  DownloadFileIcon,
  InstaPayLogo,
  VodafoneCashLogo,
  WhatsAppIcon,
} from './components/Icons';

const AdminPage = lazy(() => import('./components/AdminPage'));

export const App: React.FC = () => {
  const isAdminRoute =
    typeof window !== 'undefined' &&
    (window.location.pathname === '/admin' || window.location.pathname.startsWith('/admin/'));

  const [skills, setSkills] = useState<SkillItem[]>(SKILLS_CATALOG);
  const [livePricing, setLivePricing] = useState<LivePricingConfig>(DEFAULT_LIVE_PRICING);
  const [buyerSession, setBuyerSession] = useState<BuyerAccessSession | null>(() => getSavedAccess());
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);
  const [refreshingAccess, setRefreshingAccess] = useState(false);
  const [trackedRequests, setTrackedRequests] = useState<SavedTrackedRequest[]>(() =>
    getSavedTrackedRequests()
  );
  const [trackedStatuses, setTrackedStatuses] = useState<Record<string, PaymentStatusSnapshot>>({});
  const [trackedErrors, setTrackedErrors] = useState<Record<string, string>>({});
  const [trackingRefreshing, setTrackingRefreshing] = useState(false);
  const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [openFaq, setOpenFaq] = useState<number>(0);
  const [selectedService, setSelectedService] = useState<string>(COPY.services.list[0]);
  const [checkoutEnabled, setCheckoutEnabled] = useState<boolean | null>(null);
  const [activeCheckoutOrderId, setActiveCheckoutOrderId] = useState<string | null>(() =>
    getCheckoutOrderIdFromUrl()
  );
  const [savedCheckoutOrders, setSavedCheckoutOrders] = useState<SavedCheckoutOrder[]>(() =>
    getSavedCheckoutOrders()
  );
  const [paymentInView, setPaymentInView] = useState(false);
  const [openRecoveryTrigger, setOpenRecoveryTrigger] = useState<number>(0);

  useEffect(() => {
    const panel = document.getElementById('payment');
    if (!panel || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) => setPaymentInView(entry.isIntersecting), {
      rootMargin: '0px 0px -100px 0px',
    });
    observer.observe(panel);
    return () => observer.disconnect();
  }, []);

  const lastFocusRefreshRef = useRef<number>(0);
  const prevStatusesRef = useRef<Record<string, PaymentStatusSnapshot['status']>>({});
  const buyerSessionRef = useRef<BuyerAccessSession | null>(buyerSession);
  const trackedRequestsRef = useRef<SavedTrackedRequest[]>(trackedRequests);

  useEffect(() => {
    buyerSessionRef.current = buyerSession;
  }, [buyerSession]);

  useEffect(() => {
    trackedRequestsRef.current = trackedRequests;
  }, [trackedRequests]);

  const handleBuyerSessionChange = useCallback((next: BuyerAccessSession | null) => {
    setBuyerSession(next);
    if (next) {
      setSessionNotice(null);
    }
  }, []);

  const handleBuyerRevoked = useCallback((message: string) => {
    setBuyerSession(null);
    setSessionNotice(
      message || 'الكود غير مفعل حالياً — تواصل معنا على واتساب للمساعدة أو ادخل كود تاني.'
    );
  }, []);

  const refreshBuyerSession = useCallback(async () => {
    if (isAdminRoute) return;
    const activeSession = buyerSessionRef.current ?? getSavedAccess();
    if (!activeSession) return;

    setRefreshingAccess(true);
    try {
      const res = await refreshBuyerAccess(activeSession);
      if (buyerSessionRef.current?.token !== activeSession.token) {
        return;
      }
      if (res.ok) {
        setBuyerSession(res.session);
        setSessionNotice(null);
      } else if (res.revokedOrExpired) {
        setBuyerSession(null);
        setSessionNotice(
          'الكود غير مفعل حالياً أو انتهت الجلسة. ادخل رقمك والكود أو تواصل معنا على واتساب.'
        );
      }
    } finally {
      setRefreshingAccess(false);
    }
  }, [isAdminRoute]);

  const refreshTrackedRequests = useCallback(
    async (overrideList?: SavedTrackedRequest[]) => {
      if (isAdminRoute) return;
      const list = overrideList ?? trackedRequestsRef.current;
      if (list.length === 0) return;

      setTrackingRefreshing(true);
      try {
        const results = await Promise.all(
          list.map(async (entry) => ({
            requestId: entry.requestId,
            result: await fetchPaymentStatus(entry.requestId),
          }))
        );

        let sawNewApproval = false;
        const nextStatuses: Record<string, PaymentStatusSnapshot> = {};
        const nextErrors: Record<string, string> = {};

        for (const { requestId, result } of results) {
          if (result.ok) {
            nextStatuses[requestId] = result.request;
            const prevStatus = prevStatusesRef.current[requestId];
            if (result.request.status === 'approved' && prevStatus !== 'approved') {
              sawNewApproval = true;
            }
            prevStatusesRef.current[requestId] = result.request.status;
          } else {
            nextErrors[requestId] = result.error;
          }
        }

        setTrackedStatuses((prev) => ({ ...prev, ...nextStatuses }));
        setTrackedErrors(nextErrors);

        if (sawNewApproval && (buyerSessionRef.current || getSavedAccess())) {
          void refreshBuyerSession();
        }
      } finally {
        setTrackingRefreshing(false);
      }
    },
    [isAdminRoute, refreshBuyerSession]
  );

  const handleRequestSubmitted = useCallback(
    (requestId: string) => {
      const next = saveTrackedRequest(requestId);
      setTrackedRequests(next);
      void refreshTrackedRequests(next);
    },
    [refreshTrackedRequests]
  );

  const handleDismissTracking = useCallback((requestId: string) => {
    const next = removeTrackedRequest(requestId);
    setTrackedRequests(next);
    setTrackedStatuses((prev) => {
      const copy = { ...prev };
      delete copy[requestId];
      return copy;
    });
    setTrackedErrors((prev) => {
      const copy = { ...prev };
      delete copy[requestId];
      return copy;
    });
    delete prevStatusesRef.current[requestId];
  }, []);

  useEffect(() => {
    if (isAdminRoute) return;
    let active = true;
    fetch('/api/skills')
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            ok?: boolean;
            skills?: SkillItem[];
            pricing?: LivePricingConfig;
          } | null
        ) => {
          if (!active || !data?.ok) return;
          if (data.pricing?.bundles?.[MAX_BUNDLE_SIZE] && typeof data.pricing.singleSkillPriceEgp === 'number') {
            setLivePricing(data.pricing);
          }
          if (Array.isArray(data.skills) && data.skills.length > 0) {
            const catalogById = new Map(SKILLS_CATALOG.map((s) => [s.id, s]));
            const apiSkills = data.skills.map((s) => {
              const local = catalogById.get(s.id);
              return {
                ...s,
                videoSrc: s.videoSrc || local?.videoSrc,
                videoPoster: s.videoPoster || local?.videoPoster,
                sortOrder: s.sortOrder ?? local?.sortOrder ?? 99,
              };
            });
            const merged = apiSkills.sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
            setSkills(merged);
          }
        }
      )
      .catch(() => {
        // Keep static SKILLS_CATALOG fallback silently
      });
    return () => {
      active = false;
    };
  }, [isAdminRoute]);

  useEffect(() => {
    if (isAdminRoute) return;
    lastFocusRefreshRef.current = Date.now();
    void refreshBuyerSession();
    void refreshTrackedRequests();

    const triggerFocusRefresh = () => {
      const now = Date.now();
      if (now - lastFocusRefreshRef.current < 3000) return;
      lastFocusRefreshRef.current = now;
      void refreshBuyerSession();
      void refreshTrackedRequests();
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        triggerFocusRefresh();
      }
    };

    window.addEventListener('focus', triggerFocusRefresh);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('focus', triggerFocusRefresh);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isAdminRoute, refreshBuyerSession, refreshTrackedRequests]);

  // Remove any newly owned or unavailable skills from active checkout selection.
  useEffect(() => {
    setSelectedSkillIds((prev) => {
      const owned = new Set(buyerSession?.ownedSkillIds || []);
      const available = new Set(skills.filter((s) => s.status === 'available').map((s) => s.id));
      const next = prev.filter((id) => available.has(id) && !owned.has(id)).slice(0, MAX_BUNDLE_SIZE);
      return next.length === prev.length && next.every((id, i) => id === prev[i]) ? prev : next;
    });
  }, [skills, buyerSession]);

  const handleCopyPhone = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(SITE_CONFIG.paymentPhoneCompact);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = SITE_CONFIG.paymentPhoneCompact;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  }, []);

  const scrollToOffer = useCallback(
    (preselectSkillId?: string) => {
      if (preselectSkillId) {
        const target = skills.find((s) => s.id === preselectSkillId && s.status === 'available');
        const alreadyOwned = buyerSession?.ownedSkillIds.includes(preselectSkillId);
        if (target && !alreadyOwned) {
          setSelectedSkillIds((prev) => {
            if (prev.includes(preselectSkillId)) return prev;
            if (prev.length < MAX_BUNDLE_SIZE) return [...prev, preselectSkillId];
            return prev;
          });
        }
      }
      const el = document.getElementById('offer');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    [skills, buyerSession]
  );

  const applyRecommendedBundle = useCallback(
    (skillIds: string[]) => {
      const owned = new Set(buyerSession?.ownedSkillIds || []);
      const available = new Set(skills.filter((s) => s.status === 'available').map((s) => s.id));
      const valid = Array.from(new Set(skillIds))
        .filter((id) => available.has(id) && !owned.has(id))
        .slice(0, MAX_BUNDLE_SIZE);
      if (valid.length > 0) {
        setSelectedSkillIds(valid);
      }
      const el = document.getElementById('offer');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    [skills, buyerSession]
  );

  useEffect(() => {
    if (isAdminRoute) return;
    let active = true;
    void fetchCheckoutAvailability().then((enabled) => {
      if (active) setCheckoutEnabled(enabled);
    });
    return () => {
      active = false;
    };
  }, [isAdminRoute]);

  useEffect(() => {
    if (isAdminRoute) return;
    const onPopState = () => {
      setActiveCheckoutOrderId(getCheckoutOrderIdFromUrl());
      setSavedCheckoutOrders(getSavedCheckoutOrders());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [isAdminRoute]);

  const handleCheckoutOrderCreated = useCallback((_order: SavedCheckoutOrder) => {
    setSavedCheckoutOrders(getSavedCheckoutOrders());
  }, []);

  const handleOpenCheckoutOrder = useCallback((orderId: string) => {
    const clean = orderId.trim();
    if (!clean) return;
    setActiveCheckoutOrderId(clean);
    setCheckoutOrderIdInUrl(clean);
    setSavedCheckoutOrders(getSavedCheckoutOrders());
  }, []);

  const handleCloseCheckoutStatus = useCallback(() => {
    setActiveCheckoutOrderId(null);
    setCheckoutOrderIdInUrl(null);
  }, []);

  const handleCheckoutStatusObserved = useCallback((orderId: string, status: CheckoutOrderStatus) => {
    setSavedCheckoutOrders(updateSavedCheckoutOrderStatus(orderId, status));
  }, []);

  const handleRemoveSavedCheckoutOrder = useCallback((orderId: string) => {
    setSavedCheckoutOrders(removeSavedCheckoutOrder(orderId));
  }, []);

  const handleRetryCheckout = useCallback(
    (skillIds?: string[]) => {
      setActiveCheckoutOrderId(null);
      setCheckoutOrderIdInUrl(null);
      window.requestAnimationFrame(() => applyRecommendedBundle(skillIds ?? []));
    },
    [applyRecommendedBundle]
  );

  const handleGoToCodeRecovery = useCallback(() => {
    setActiveCheckoutOrderId(null);
    setCheckoutOrderIdInUrl(null);
    setOpenRecoveryTrigger((prev) => prev + 1);
    window.setTimeout(() => {
      const el = document.getElementById('skills');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  }, []);

  if (isAdminRoute) {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense
          fallback={
            <div className="admin-login-shell">
              <p>جاري تحميل لوحة الإدارة...</p>
            </div>
          }
        >
          <AdminPage />
        </Suspense>
      </MotionConfig>
    );
  }

  const total = getBundlePriceEgp(selectedSkillIds.length, livePricing);
  const latestOrder = savedCheckoutOrders[0];
  return (
    <MotionConfig reducedMotion="user">
      <div className="page-shell" id="top">
        <a href="#main-content" className="skip-link">
          {COPY.skipLink}
        </a>

        <header className="store-header">
          <nav className="container store-nav" aria-label="التنقل الرئيسي">
            <a href="#top" className="brand-link" aria-label={SITE_CONFIG.brandName}>
              <img
                src="/brand/brand-wordmark-light.png"
                alt={SITE_CONFIG.brandName}
                className="brand-wordmark"
              />
            </a>
            <div className="store-links">
              <a href="#skills">المهارات</a>
              <a href="#offer">الباقات والأسعار</a>
              <a href="#steps">طريقة الاستخدام</a>
              <a href="#faq">الأسئلة الشائعة</a>
            </div>
            <div className="store-actions">
              <button type="button" className="my-files" onClick={handleGoToCodeRecovery}>
                <DownloadFileIcon size={18} /> مشترياتي
              </button>
              <a href="#offer" className="btn-primary btn-sm">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  aria-hidden="true"
                >
                  <path d="M4.5 7.5h15l1 12a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
                  <path d="M8.5 10V6a3.5 3.5 0 0 1 7 0v4" strokeLinecap="round" />
                </svg>
                {total ? `باقتي · ${total} ج.م` : 'اختار باقتك'}
              </a>
            </div>
          </nav>
        </header>

        <main id="main-content">
          {activeCheckoutOrderId ? (
            <CheckoutStatusSection
              key={activeCheckoutOrderId}
              orderId={activeCheckoutOrderId}
              savedOrder={
                savedCheckoutOrders.find((item) => item.orderId === activeCheckoutOrderId) ?? null
              }
              skills={skills}
              onStatusObserved={handleCheckoutStatusObserved}
              onClose={handleCloseCheckoutStatus}
              onRetryCheckout={handleRetryCheckout}
              onGoToCodeRecovery={handleGoToCodeRecovery}
            />
          ) : latestOrder ? (
            <section className="saved-orders container" aria-label="طلباتك على المتصفح ده">
              <button type="button" onClick={() => handleOpenCheckoutOrder(latestOrder.orderId)}>
                {latestOrder.lastStatus === 'approved' ? 'تحميل ملفات آخر طلب' : 'متابعة آخر طلب'}
                {latestOrder.amountEgp > 0 && ` · ${latestOrder.amountEgp} ج.م`}
                <ArrowIcon />
              </button>
              {savedCheckoutOrders.length > 1 && (
                <select
                  aria-label="طلبات سابقة"
                  value=""
                  onChange={(event) => handleOpenCheckoutOrder(event.target.value)}
                >
                  <option value="" disabled>
                    طلبات سابقة
                  </option>
                  {savedCheckoutOrders.slice(1).map((order) => (
                    <option key={order.orderId} value={order.orderId}>
                      {new Date(order.createdAt).toLocaleDateString('ar-EG')} · {order.amountEgp} ج.م ·{' '}
                      {order.orderId.slice(0, 8)}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                className="checkout-status-close-link"
                onClick={() => {
                  if (
                    window.confirm(
                      'هتشيل آخر طلب من المتصفح ده. احتفظ بكود الاسترجاع قبل الإزالة. تكمل؟'
                    )
                  ) {
                    handleRemoveSavedCheckoutOrder(latestOrder.orderId);
                  }
                }}
              >
                إزالة من الجهاز
              </button>
            </section>
          ) : null}

          <SkillsShowcase
            skills={skills}
            livePricing={livePricing}
            checkoutEnabled={checkoutEnabled}
            selectedSkillIds={selectedSkillIds}
            openRecoveryTrigger={openRecoveryTrigger}
            buyerSession={buyerSession}
            sessionNotice={sessionNotice}
            refreshingAccess={refreshingAccess}
            onRefreshAccess={() => void refreshBuyerSession()}
            onRevoked={handleBuyerRevoked}
            onBuyerSessionChange={handleBuyerSessionChange}
            onSelectOffer={scrollToOffer}
            onApplyBundle={applyRecommendedBundle}
          />

          <OfferPaymentSection
            skills={skills}
            livePricing={livePricing}
            checkoutEnabled={checkoutEnabled}
            savedCheckoutOrders={savedCheckoutOrders}
            onCheckoutOrderCreated={handleCheckoutOrderCreated}
            onOpenCheckoutOrder={handleOpenCheckoutOrder}
            selectedSkillIds={selectedSkillIds}
            onSelectedSkillIdsChange={setSelectedSkillIds}
            buyerSession={buyerSession}
            copied={copied}
            onCopyPhone={handleCopyPhone}
            trackedRequests={trackedRequests}
            trackedStatuses={trackedStatuses}
            trackedErrors={trackedErrors}
            trackingRefreshing={trackingRefreshing}
            onRefreshTracking={() => void refreshTrackedRequests()}
            onDismissTracking={handleDismissTracking}
            onRequestSubmitted={handleRequestSubmitted}
          />

          <section id="steps" className="section-block section-steps">
            <div className="container">
              <div className="section-head">
                <h2>{COPY.steps.title}</h2>
                <p>{COPY.steps.subtitle}</p>
              </div>

              <ol className="steps-grid">
                {COPY.steps.items.map((step) => (
                  <li key={step.num} className="step-item">
                    <span className="step-index" aria-hidden="true">
                      0{step.num}
                    </span>
                    <div className="step-content">
                      <h3>{step.title}</h3>
                      <p>{step.desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <section id="faq" className="section-block">
            <div className="container container-narrow">
              <div className="section-head">
                <h2>{COPY.faq.title}</h2>
              </div>

              <div className="faq-list">
                {[
                  ...COPY.faq.items,
                  ...(checkoutEnabled === null
                    ? []
                    : [checkoutEnabled ? COPY.faq.online : COPY.faq.manual]),
                ].map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={item.q} className={`faq-row ${isOpen ? 'is-open' : ''}`}>
                      <button
                        type="button"
                        className="faq-trigger"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      >
                        <span>{item.q}</span>
                        <ChevronDownIcon size={18} className="faq-chevron" />
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            className="faq-answer-wrap"
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                          >
                            <p className="faq-answer">{item.a}</p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* SECTION 6: Compact Khatwa Agency Done-For-You Strip */}
          <section className="section-block section-agency">
            <div className="container">
              <div className="agency-banner">
                <div className="agency-banner-copy">
                  <h2>{COPY.services.title}</h2>
                  <p>{COPY.services.subtitle}</p>
                  <div className="agency-chips" role="radiogroup" aria-label="اختر الخدمة">
                    {COPY.services.list.map((service) => {
                      const active = selectedService === service;
                      return (
                        <button
                          key={service}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setSelectedService(service)}
                          className={`agency-chip ${active ? 'is-active' : ''}`}
                        >
                          {service}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <a
                  href={SITE_CONFIG.buildWhatsappServiceUrl(selectedService)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary agency-cta"
                >
                  <WhatsAppIcon size={18} variant="white" />
                  <span>{COPY.services.cta}</span>
                </a>
              </div>
            </div>
          </section>
        </main>

        {/* Minimal Footer */}
        <footer className="site-footer">
          <div className="container footer-inner">
            <div className="footer-brand">
              <img
                src="/brand/brand-wordmark-light.png"
                alt={SITE_CONFIG.brandName}
                width={106}
                height={40}
                className="footer-wordmark"
              />
              <p>{COPY.footer.tagline}</p>
            </div>

            <div className="footer-meta">
              {checkoutEnabled === null ? null : checkoutEnabled ? (
                <span className="footer-gateway-note">الدفع عبر Paymob</span>
              ) : (
                <div className="footer-pay-logos">
                  <VodafoneCashLogo size={20} />
                  <InstaPayLogo height={15} />
                </div>
              )}
              <span>{COPY.footer.rights}</span>
            </div>
          </div>
        </footer>

        {total && !activeCheckoutOrderId && (
          <div hidden={paymentInView} className="mobile-sticky-bar" aria-label="ملخص الباقة">
            <strong>{total} ج.م</strong>
            <a className="btn-primary btn-sm" href="#payment">
              راجع طلبك <ArrowIcon size={16} />
            </a>
          </div>
        )}
      </div>
    </MotionConfig>
  );
};

export default App;
