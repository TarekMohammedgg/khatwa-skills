import React, { Suspense, lazy, memo, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SkillDetails } from './SkillDetails';
import {
  getSkillTypeLabel,
  SKILL_CATEGORIES,
  SKILLS_CATALOG,
  type SkillCategory,
  type SkillItem,
} from '../config/skills';
import {
  DEFAULT_LIVE_PRICING,
  MAX_BUNDLE_SIZE,
  SITE_CONFIG,
  type LivePricingConfig,
} from '../config/site';
import {
  clearAccess,
  requestSkillDownload,
  verifyBuyerAccess,
  type BuyerAccessSession,
} from '../lib/access';
import { ArrowIcon, DownloadFileIcon, PlayIcon, SearchIcon, UnlockIcon, WhatsAppIcon } from './Icons';
import { StoreHero } from './StoreHero';
import { BundleAdvisor } from './BundleAdvisor';
import { CustomerLibrary } from './CustomerLibrary';
import { ProviderGuide } from './ProviderGuide';

const LazyRemotionThumbnail = lazy(() =>
  import('./SkillRemotionFallback').then((m) => ({ default: m.SkillRemotionThumbnail }))
);

interface SkillsShowcaseProps {
  skills?: SkillItem[];
  livePricing?: LivePricingConfig;
  checkoutEnabled: boolean | null;
  selectedSkillIds: string[];
  openRecoveryTrigger?: number;
  buyerSession: BuyerAccessSession | null;
  sessionNotice?: string | null;
  refreshingAccess?: boolean;
  onRefreshAccess?: () => void;
  onRevoked?: (message: string) => void;
  onBuyerSessionChange: (session: BuyerAccessSession | null) => void;
  onSelectOffer: (skillId?: string) => void;
  onApplyBundle?: (skillIds: string[]) => void;
}

export const SkillsShowcase: React.FC<SkillsShowcaseProps> = memo(
  ({
    skills = SKILLS_CATALOG,
    livePricing = DEFAULT_LIVE_PRICING,
    checkoutEnabled,
    selectedSkillIds,
    openRecoveryTrigger = 0,
    buyerSession,
    sessionNotice = null,
    refreshingAccess = false,
    onRefreshAccess,
    onRevoked,
    onBuyerSessionChange,
    onSelectOffer,
    onApplyBundle,
  }) => {
    const [activeCategory, setActiveCategory] = useState<'all' | SkillCategory>('all');
    const [query, setQuery] = useState<string>('');
    const [openSkillId, setOpenSkillId] = useState<string | null>(null);
    const [autoPlayMedia, setAutoPlayMedia] = useState<boolean>(false);

    // Returning buyer verification state (backed by Cloudflare D1 via /api/verify-access)
    const [showToolbarVerify, setShowToolbarVerify] = useState<boolean>(false);
    const [showModalVerify, setShowModalVerify] = useState<boolean>(false);
    const verificationForm = useRef<HTMLFormElement>(null);
    const [phoneInput, setPhoneInput] = useState<string>('');
    const [codeInput, setCodeInput] = useState<string>('');
    const [verifyBusy, setVerifyBusy] = useState<boolean>(false);
    const [verifyError, setVerifyError] = useState<string | null>(null);
    const [downloadBusy, setDownloadBusy] = useState<boolean>(false);
    const [downloadError, setDownloadError] = useState<string | null>(null);

    useEffect(() => {
      if (showModalVerify)
        verificationForm.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }, [showModalVerify, verifyError]);

    useEffect(() => {
      if (openRecoveryTrigger > 0 && !buyerSession) {
        setShowToolbarVerify(true);
        setVerifyError(null);
      }
    }, [openRecoveryTrigger, buyerSession]);

    const visibleCategories = useMemo(
      () =>
        SKILL_CATEGORIES.filter(
          (cat) => cat.id === 'all' || skills.some((item) => item.category === cat.id)
        ),
      [skills]
    );

    const filteredSkills = useMemo(() => {
      const q = query.trim().toLowerCase();
      return skills.filter((s) => {
        const catMatch = activeCategory === 'all' || s.category === activeCategory;
        if (!catMatch) return false;
        if (!q) return true;
        return (
          s.title.toLowerCase().includes(q) ||
          s.oneLiner.toLowerCase().includes(q) ||
          s.categoryLabel.toLowerCase().includes(q) ||
          s.fileName.toLowerCase().includes(q) ||
          getSkillTypeLabel(s.itemType).toLowerCase().includes(q)
        );
      });
    }, [skills, activeCategory, query]);

    const activeSkill = useMemo(
      () => skills.find((s) => s.id === openSkillId) ?? null,
      [skills, openSkillId]
    );

    const handleOpenSkill = (skill: SkillItem, play = false) => {
      setAutoPlayMedia(play);
      setOpenSkillId(skill.id);
      setShowModalVerify(false);
      setVerifyError(null);
      setDownloadError(null);
    };

    const handleCloseModal = () => {
      setOpenSkillId(null);
      setShowModalVerify(false);
      setAutoPlayMedia(false);
      setVerifyError(null);
      setDownloadError(null);
    };

    const handleVerifySubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setVerifyError(null);
      setVerifyBusy(true);
      const result = await verifyBuyerAccess(phoneInput, codeInput);
      setVerifyBusy(false);

      if (!result.ok) {
        setVerifyError(result.error);
        return;
      }

      onBuyerSessionChange(result.session);
      setShowModalVerify(false);
      setShowToolbarVerify(false);
      setCodeInput('');
    };

    const handleDownloadSkill = async (skill: SkillItem) => {
      if (!buyerSession) {
        setShowModalVerify(true);
        return;
      }

      setDownloadError(null);
      setDownloadBusy(true);
      const result = await requestSkillDownload(buyerSession.token, skill.fileName, skill.id);
      setDownloadBusy(false);

      if (!result.ok) {
        if (result.expired) {
          onBuyerSessionChange(null);
          if (onRevoked) onRevoked(result.error);
          setShowModalVerify(true);
        } else if (result.notEntitled && onRefreshAccess) {
          onRefreshAccess();
        }
        setDownloadError(result.error);
        return;
      }

      window.location.assign(result.downloadUrl);
    };

    const handlePayFromModal = (skillId?: string) => {
      handleCloseModal();
      window.setTimeout(() => {
        onSelectOffer(skillId);
      }, 120);
    };

    const handleSignOutBuyer = () => {
      clearAccess();
      onBuyerSessionChange(null);
    };

    const ownedSet = useMemo(() => new Set(buyerSession?.ownedSkillIds ?? []), [buyerSession]);

    const activeSkillOwned = Boolean(activeSkill && ownedSet.has(activeSkill.id));

    const bundleFull = selectedSkillIds.length >= MAX_BUNDLE_SIZE;
    const alreadySelected = activeSkill && selectedSkillIds.includes(activeSkill.id);
    const singlePrice = livePricing.bundles[1] ?? livePricing.singleSkillPriceEgp;
    return (
      <>
        <StoreHero
          skills={skills}
          singlePrice={singlePrice}
          bundlePrice={livePricing.bundles[MAX_BUNDLE_SIZE]}
          checkoutEnabled={checkoutEnabled}
          onPlay={(skill) => handleOpenSkill(skill, true)}
        />
        <section id="skills" className="library-section">
          <div className="container">
            {/* Minimal Section Header */}
            <div className="library-header">
              <div className="library-header-top">
                <div className="library-header-copy">
                  <h2>اختار ستايل الريل</h2>
                  <p>شوف مثال حقيقي من كل مهارة قبل ما تضيفها لباقتك.</p>
                </div>

                {!buyerSession && (
                  <div className="library-header-actions">
                    <button
                      type="button"
                      onClick={() => {
                        setShowToolbarVerify((prev) => !prev);
                        setVerifyError(null);
                      }}
                      className="buyer-unlock-trigger"
                    >
                      <UnlockIcon size={14} />
                      <span>
                        {checkoutEnabled ? 'معاك كود استرجاع؟ افتح ملفاتك' : 'دفعت قبل كده؟ فعّل بالكود'}
                      </span>
                    </button>
                  </div>
                )}
              </div>

              {sessionNotice && !buyerSession && (
                <p className="session-notice-banner" role="alert">
                  {sessionNotice}
                </p>
              )}

              {buyerSession && (
                <CustomerLibrary
                  skills={skills}
                  buyerSession={buyerSession}
                  refreshing={refreshingAccess}
                  onRefreshAccess={() => onRefreshAccess?.()}
                  onSignOut={handleSignOutBuyer}
                  onRevoked={(msg) => {
                    onBuyerSessionChange(null);
                    onRevoked?.(msg);
                  }}
                  onGoToOffer={() => onSelectOffer()}
                />
              )}

              {/* Optional Inline Returning-Buyer Unlock Drawer */}
              <AnimatePresence initial={false}>
                {showToolbarVerify && !buyerSession && (
                  <motion.form
                    onSubmit={handleVerifySubmit}
                    className="toolbar-verify-strip"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <div className="toolbar-verify-inner">
                      <span className="toolbar-verify-label">
                        {checkoutEnabled
                          ? 'ادخل رقم الموبايل وكود استرجاع الطلب عشان تحمّل ملفاته على أي جهاز.'
                          : 'ادخل رقم الموبايل وكود التفعيل اللي استلمته على واتساب عشان تشوف وتحمّل المهارات المفعّلة ليك:'}
                      </span>
                      <div className="toolbar-verify-fields">
                        <input
                          type="tel"
                          dir="ltr"
                          required
                          value={phoneInput}
                          onChange={(e) => setPhoneInput(e.target.value)}
                          placeholder="010XXXXXXXX"
                          aria-label="رقم الموبايل"
                          className="verify-input"
                        />
                        <input
                          type="text"
                          dir="ltr"
                          required
                          value={codeInput}
                          onChange={(e) => setCodeInput(e.target.value)}
                          placeholder="KHATWA-XXXX"
                          aria-label={checkoutEnabled ? 'كود الاسترجاع' : 'كود التفعيل'}
                          className="verify-input"
                        />
                        <button type="submit" disabled={verifyBusy} className="btn-primary btn-sm">
                          {verifyBusy ? 'جاري التحقق...' : 'فعّل التحميل'}
                        </button>
                      </div>
                      {verifyError && <p className="verify-error-text">{verifyError}</p>}
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>

              {skills.length > 6 && (
                <div className="library-toolbar">
                  <div
                    className="library-filter-bar"
                    role="tablist"
                    aria-label="تصفية المكتبة حسب التخصص"
                  >
                    {visibleCategories.map((cat) => {
                      const isCurrent = activeCategory === cat.id;
                      const count =
                        cat.id === 'all'
                          ? skills.length
                          : skills.filter((s) => s.category === cat.id).length;

                      return (
                        <button
                          key={cat.id}
                          type="button"
                          role="tab"
                          aria-selected={isCurrent}
                          onClick={() => setActiveCategory(cat.id)}
                          className={`library-filter-pill ${isCurrent ? 'is-active' : ''}`}
                        >
                          {isCurrent && (
                            <motion.span
                              layoutId="activeLibraryCategory"
                              className="library-filter-bg"
                              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                            />
                          )}
                          <span className="library-filter-label">
                            <span>{cat.label}</span>
                            <span className="library-filter-count">{count}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <label className="library-search-box">
                    <SearchIcon size={15} className="library-search-icon" />
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="ابحث عن مهارة أو ستايل..."
                      aria-label="ابحث في مكتبة المهارات"
                      className="library-search-input"
                    />
                  </label>
                </div>
              )}
            </div>

            {/* Minimal, Premium 3-Column Grid View */}
            {filteredSkills.length === 0 ? (
              <div className="grid-empty-state">
                <p>مفيش عنصر مطابق للبحث «{query}».</p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setActiveCategory('all');
                  }}
                  className="btn-secondary btn-sm"
                >
                  اعرض كل المكتبة
                </button>
              </div>
            ) : (
              <div className="skills-grid" role="group" aria-label="شبكة مهارات خطوة">
                {filteredSkills.map((skill) => (
                  <button
                    key={skill.id}
                    type="button"
                    aria-label={skill.title}
                    aria-haspopup="dialog"
                    onClick={() => handleOpenSkill(skill)}
                    className="skill-grid-card"
                  >
                    {/* Clean Frozen Poster Thumbnail (zero background video decoder overhead) */}
                    <div className="skill-card-thumb" dir="ltr">
                      {skill.videoPoster ? (
                        <img
                          src={skill.videoPoster}
                          alt={skill.title}
                          loading="lazy"
                          decoding="async"
                          className="skill-card-video"
                        />
                      ) : skill.videoSrc ? (
                        <video
                          src={skill.videoSrc}
                          muted
                          loop
                          playsInline
                          preload="metadata"
                          className="skill-card-video"
                        />
                      ) : (
                        <Suspense fallback={<div className="skill-card-video" />}>
                          <LazyRemotionThumbnail skill={skill} />
                        </Suspense>
                      )}

                      <span className="skill-card-play-cue" aria-hidden="true">
                        <PlayIcon size={15} />
                      </span>
                    </div>

                    {/* Minimal Uncluttered Card Body */}
                    <div className="skill-card-body">
                      {ownedSet.has(skill.id) ? (
                        <span className="manifest-pill is-ready skill-owned-badge">مشتراة ومفعّلة</span>
                      ) : skill.status === 'coming-soon' ? (
                        <span>قريبًا</span>
                      ) : null}
                      <h3 className="skill-card-title">{skill.title}</h3>
                      <p className="skill-card-desc">{skill.oneLiner}</p>

                      <div className="skill-card-foot">
                        <span>
                          {ownedSet.has(skill.id)
                            ? 'جاهزة للتحميل'
                            : selectedSkillIds.includes(skill.id)
                              ? 'ضمن اختيارك'
                              : skill.status === 'available'
                                ? `${singlePrice} ج.م`
                                : ''}
                        </span>
                        <span className="skill-card-open">
                          <span>{ownedSet.has(skill.id) ? 'حمّلها' : 'شوف المثال'}</span>
                          <ArrowIcon size={14} />
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
            {!buyerSession && (
              <BundleAdvisor
                skills={skills}
                livePricing={livePricing}
                checkoutEnabled={checkoutEnabled !== false}
                onApplyBundle={(ids) => {
                  if (onApplyBundle) {
                    onApplyBundle(ids);
                  } else {
                    onSelectOffer(ids[0]);
                  }
                }}
                onPreviewSkill={handleOpenSkill}
              />
            )}
          </div>

          {activeSkill && (
            <SkillDetails
              skill={activeSkill}
              skills={filteredSkills.includes(activeSkill) ? filteredSkills : skills}
              autoPlay={autoPlayMedia}
              onNavigate={handleOpenSkill}
              onClose={handleCloseModal}
              owned={activeSkillOwned}
              actions={
                activeSkill.status === 'available' && activeSkillOwned ? (
                  <button
                    type="button"
                    disabled={downloadBusy}
                    onClick={() => handleDownloadSkill(activeSkill)}
                    className="btn-primary"
                  >
                    <DownloadFileIcon size={19} />
                    {downloadBusy ? 'جاري تجهيز الملف...' : 'حمّل المهارة الآن'}
                  </button>
                ) : (
                  <>
                    <div className="skill-price">
                      {activeSkill.status === 'available' ? (
                        <>
                          <strong>{singlePrice} ج.م</strong>
                          <span>
                            أو {MAX_BUNDLE_SIZE} مهارات بـ {livePricing.bundles[MAX_BUNDLE_SIZE]} ج.م
                          </span>
                        </>
                      ) : (
                        <strong>قريبًا</strong>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handlePayFromModal(
                          activeSkill.status === 'available' ? activeSkill.id : undefined
                        )
                      }
                      className="btn-primary"
                    >
                      {activeSkill.status === 'coming-soon'
                        ? 'شوف المتاح'
                        : alreadySelected
                          ? 'راجع باقتك'
                          : bundleFull
                            ? 'بدّل مهارة'
                            : buyerSession || selectedSkillIds.length
                              ? 'أضف لباقتك'
                              : 'اطلب المهارة'}
                      <ArrowIcon size={18} />
                    </button>
                    {checkoutEnabled === false && (
                      <a
                        href={SITE_CONFIG.buildWhatsappServiceUrl(activeSkill.title)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="skill-whatsapp"
                        aria-label="اسألنا على واتساب"
                      >
                        <WhatsAppIcon size={24} />
                      </a>
                    )}
                  </>
                )
              }
            >
              {downloadError && (
                <p role="alert" className="verify-error-text">
                  {downloadError}
                </p>
              )}
              {buyerSession && activeSkillOwned && activeSkill.status === 'available' && (
                <ProviderGuide skill={activeSkill} compact />
              )}
              {buyerSession && !activeSkillOwned && activeSkill.status === 'available' && (
                <p className="skill-entitlement">
                  {checkoutEnabled
                    ? 'المهارة دي مش ضمن طلبك. لو اشتريتها هتاخد كود استرجاع جديد للطلب.'
                    : 'المهارة دي مش ضمن باقتك الحالية. تقدر تضيفها بنفس رقمك.'}
                </p>
              )}
              {!buyerSession && activeSkill.status === 'available' && (
                <>
                  <button
                    type="button"
                    className="skill-unlock"
                    aria-expanded={showModalVerify}
                    onClick={() => {
                      setShowModalVerify(!showModalVerify);
                      setVerifyError(null);
                    }}
                  >
                    <UnlockIcon size={16} /> معاك كود؟ فعّل التحميل
                  </button>
                  {showModalVerify && (
                    <form
                      ref={verificationForm}
                      onSubmit={handleVerifySubmit}
                      className="modal-verify-fields"
                    >
                      <input
                        type="tel"
                        dir="ltr"
                        required
                        autoFocus
                        autoComplete="tel"
                        value={phoneInput}
                        onChange={(e) => setPhoneInput(e.target.value)}
                        placeholder="رقم الموبايل (010...)"
                        aria-label="رقم الموبايل"
                        className="verify-input"
                      />
                      <input
                        type="text"
                        dir="ltr"
                        required
                        value={codeInput}
                        onChange={(e) => setCodeInput(e.target.value)}
                        placeholder="KHATWA-XXXX"
                        aria-label="كود الطلب"
                        className="verify-input"
                      />
                      {verifyError && (
                        <p role="alert" className="verify-error-text">
                          {verifyError}
                        </p>
                      )}
                      <button type="submit" disabled={verifyBusy} className="btn-primary btn-sm">
                        {verifyBusy ? 'جاري التحقق...' : 'تحقق وافتح التحميل'}
                      </button>
                    </form>
                  )}
                </>
              )}
            </SkillDetails>
          )}
        </section>
      </>
    );
  }
);

SkillsShowcase.displayName = 'SkillsShowcase';
