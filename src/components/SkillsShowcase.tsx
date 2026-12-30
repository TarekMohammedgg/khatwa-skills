import React, { Suspense, lazy, memo, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { PlayerRef } from '@remotion/player';
import {
  getSkillTypeLabel,
  SKILL_CATEGORIES,
  SKILLS_CATALOG,
  type SkillCategory,
  type SkillItem,
} from '../config/skills';
import { COPY } from '../config/copy';
import { SITE_CONFIG } from '../config/site';
import {
  clearAccess,
  getSavedAccess,
  requestSkillDownload,
  verifyBuyerAccess,
  type BuyerAccessSession,
} from '../lib/access';
import {
  ArrowIcon,
  CheckIcon,
  CloseIcon,
  CopyIcon,
  DownloadFileIcon,
  LockIcon,
  PauseIcon,
  PlayIcon,
  SearchIcon,
  UnlockIcon,
  WhatsAppIcon,
} from './Icons';

const LazyRemotionThumbnail = lazy(() =>
  import('./SkillRemotionFallback').then((m) => ({ default: m.SkillRemotionThumbnail }))
);
const LazyRemotionPlayer = lazy(() =>
  import('./SkillRemotionFallback').then((m) => ({ default: m.SkillRemotionPlayer }))
);

interface SkillsShowcaseProps {
  skills?: SkillItem[];
  onSelectOffer: () => void;
}

export const SkillsShowcase: React.FC<SkillsShowcaseProps> = memo(({
  skills = SKILLS_CATALOG,
  onSelectOffer,
}) => {
  const [activeCategory, setActiveCategory] = useState<'all' | SkillCategory>('all');
  const [query, setQuery] = useState<string>('');
  const [openSkillId, setOpenSkillId] = useState<string | null>(null);
  const [mediaHydrated, setMediaHydrated] = useState<boolean>(false);
  const [autoPlayMedia, setAutoPlayMedia] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);

  // Returning buyer verification state (backed by Cloudflare D1 via /api/verify-access)
  const [buyerSession, setBuyerSession] = useState<BuyerAccessSession | null>(() => getSavedAccess());
  const [showToolbarVerify, setShowToolbarVerify] = useState<boolean>(false);
  const [showModalVerify, setShowModalVerify] = useState<boolean>(false);
  const [phoneInput, setPhoneInput] = useState<string>('');
  const [codeInput, setCodeInput] = useState<string>('');
  const [verifyBusy, setVerifyBusy] = useState<boolean>(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [downloadBusy, setDownloadBusy] = useState<boolean>(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const playerRef = useRef<PlayerRef>(null);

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

  // Lock body scroll & support Escape key when Notion peek modal is open
  useEffect(() => {
    if (!activeSkill) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Let the sheet slide/fade open cleanly before initializing video decoding
    const hydrateTimer = window.setTimeout(() => {
      setMediaHydrated(true);
    }, 200);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenSkillId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(hydrateTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeSkill]);

  const handleOpenSkill = (skill: SkillItem) => {
    setMediaHydrated(false);
    setAutoPlayMedia(false);
    setOpenSkillId(skill.id);
    setIsPlaying(true);
    setCopiedPrompt(false);
    setShowModalVerify(false);
    setVerifyError(null);
    setDownloadError(null);
  };

  const handleCloseModal = () => {
    setOpenSkillId(null);
    setMediaHydrated(false);
    setAutoPlayMedia(false);
    setVerifyError(null);
    setDownloadError(null);
  };

  const togglePlayback = () => {
    const player = playerRef.current;
    if (!player) return;
    if (isPlaying) {
      player.pause();
      setIsPlaying(false);
    } else {
      player.play();
      setIsPlaying(true);
    }
  };

  const handleCopyPrompt = async (promptText: string) => {
    try {
      await navigator.clipboard.writeText(promptText);
    } catch {
      // Fallback ignored if clipboard blocked
    }
    setCopiedPrompt(true);
    window.setTimeout(() => setCopiedPrompt(false), 2000);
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

    setBuyerSession(result.session);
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
        setBuyerSession(null);
        setShowModalVerify(true);
      }
      setDownloadError(result.error);
      return;
    }

    window.location.assign(result.downloadUrl);
  };

  const handlePayFromModal = () => {
    handleCloseModal();
    window.setTimeout(() => {
      onSelectOffer();
    }, 120);
  };

  const handleSignOutBuyer = () => {
    clearAccess();
    setBuyerSession(null);
  };

  return (
    <section id="skills" className="library-section">
      <div className="container">
        {/* Minimal Section Header */}
        <div className="library-header">
          <div className="library-header-top">
            <div className="library-header-copy">
              <h2>مكتبة مهارات خطوة</h2>
              <p>
                اختار أي مهارة واضغط عليها تفتحلك صفحتها كاملة بالفيديو وطريقة الاستخدام وملف الـ{' '}
                <code className="inline-code">SKILL.md</code>
              </p>
            </div>

            <div className="library-header-actions">
              {buyerSession ? (
                <div className="buyer-verified-pill">
                  <UnlockIcon size={14} />
                  <span>حسابك مفعّل · {buyerSession.phone}</span>
                  <button
                    type="button"
                    onClick={handleSignOutBuyer}
                    className="buyer-signout-link"
                  >
                    تغيير
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setShowToolbarVerify((prev) => !prev);
                    setVerifyError(null);
                  }}
                  className="buyer-unlock-trigger"
                >
                  <UnlockIcon size={14} />
                  <span>دفعت قبل كده؟ فعّل بالكود</span>
                </button>
              )}
            </div>
          </div>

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
                    ادخل رقم الموبايل وكود التفعيل اللي استلمته على واتساب عشان تفتح تحميل كل المهارات فوراً:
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
                      aria-label="كود التفعيل"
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

          {/* Calm Category Pills + Compact Search */}
          <div className="library-toolbar">
            <div className="library-filter-bar" role="tablist" aria-label="تصفية المكتبة حسب التخصص">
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
          <div className="skills-grid" role="list" aria-label="شبكة مهارات خطوة">
            {filteredSkills.map((skill) => (
              <button
                key={skill.id}
                type="button"
                role="listitem"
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
                  <div className="skill-card-meta-row">
                    <span className="skill-card-cat">
                      {getSkillTypeLabel(skill.itemType)} · {skill.categoryLabel}
                    </span>
                    <span
                      className={`manifest-pill ${
                        skill.status === 'available' ? 'is-ready' : 'is-soon'
                      }`}
                    >
                      {skill.status === 'available' ? 'جاهزة' : 'قريب'}
                    </span>
                  </div>
                  <h3 className="skill-card-title">{skill.title}</h3>
                  <p className="skill-card-desc">{skill.oneLiner}</p>

                  <div className="skill-card-foot">
                    <code dir="ltr">{skill.command}</code>
                    <span className="skill-card-open">
                      <span>افتح التفاصيل</span>
                      <ArrowIcon size={14} />
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Notion-Style Center Peek Pop-Up Page */}
      <AnimatePresence>
        {activeSkill && (
          <motion.div
            className="notion-backdrop"
            role="presentation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14, ease: 'easeOut' }}
            onClick={(e) => {
              if (e.target === e.currentTarget) handleCloseModal();
            }}
          >
            <motion.article
              role="dialog"
              aria-modal="true"
              aria-labelledby="notion-skill-title"
              className="notion-modal"
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.19, ease: [0.22, 1, 0.36, 1] }}
            >
              {/* Notion Minimal Top Utility Bar */}
              <div className="notion-topbar-wrap">
                <span className="notion-sheet-handle" aria-hidden="true" />
                <div className="notion-topbar">
                  <div className="notion-breadcrumb">
                    <span className="notion-breadcrumb-root">مكتبة خطوة</span>
                    <span className="notion-breadcrumb-sep" aria-hidden="true">/</span>
                    <strong>{activeSkill.shortTitle}</strong>
                    <span
                      className={`manifest-pill notion-topbar-pill ${
                        activeSkill.status === 'available' ? 'is-ready' : 'is-soon'
                      }`}
                    >
                      {activeSkill.status === 'available' ? 'جاهزة' : 'قريب'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="notion-close-btn"
                    aria-label="إغلاق الصفحة"
                  >
                    <CloseIcon size={18} />
                  </button>
                </div>
              </div>

              {/* Scrollable Notion Document Body */}
              <div className="notion-scroll-body">
                {/* 1. Live Motion Video Preview */}
                <div className="notion-video-frame">
                  <div
                    className={`studio-player-stage ${activeSkill.videoSrc ? 'is-reel' : ''}`}
                    dir="ltr"
                  >
                    {activeSkill.videoSrc ? (
                      <div className="reel-player-shell">
                        {mediaHydrated || !activeSkill.videoPoster ? (
                          <video
                            key={activeSkill.id}
                            src={activeSkill.videoSrc}
                            poster={activeSkill.videoPoster}
                            controls
                            autoPlay={autoPlayMedia}
                            playsInline
                            preload="metadata"
                            className="reel-player-video"
                          />
                        ) : (
                          <button
                            type="button"
                            className="reel-poster-placeholder"
                            aria-label="تشغيل الفيديو"
                            onClick={() => {
                              setAutoPlayMedia(true);
                              setMediaHydrated(true);
                            }}
                          >
                            <img
                              src={activeSkill.videoPoster}
                              alt={activeSkill.title}
                              className="reel-player-video"
                            />
                            <span className="reel-poster-play" aria-hidden="true">
                              <PlayIcon size={22} />
                            </span>
                          </button>
                        )}
                      </div>
                    ) : mediaHydrated ? (
                      <Suspense fallback={<div className="reel-player-video" />}>
                        <LazyRemotionPlayer skill={activeSkill} playerRef={playerRef} />
                      </Suspense>
                    ) : (
                      <div className="reel-player-video" />
                    )}
                  </div>

                  {!activeSkill.videoSrc && (
                    <button
                      type="button"
                      onClick={togglePlayback}
                      className="inspector-play-float"
                      aria-label={isPlaying ? COPY.showcase.pauseLabel : COPY.showcase.playLabel}
                    >
                      {isPlaying ? <PauseIcon size={13} /> : <PlayIcon size={13} />}
                      <span>{isPlaying ? COPY.showcase.pauseLabel : COPY.showcase.playLabel}</span>
                    </button>
                  )}
                </div>

                {/* 2. Notion Page Header */}
                <div className="notion-page-content">
                  <div className="notion-page-header">
                    <h3 id="notion-skill-title" className="notion-page-title">
                      {activeSkill.title}
                    </h3>
                    <p className="notion-page-summary">{activeSkill.summary}</p>
                  </div>

                  {/* Minimal Notion Properties Table */}
                  <dl className="notion-props">
                    <div className="notion-prop-row">
                      <dt>النوع</dt>
                      <dd>{getSkillTypeLabel(activeSkill.itemType)}</dd>
                    </div>
                    <div className="notion-prop-row">
                      <dt>التصنيف</dt>
                      <dd>{activeSkill.categoryLabel}</dd>
                    </div>
                    <div className="notion-prop-row">
                      <dt>اسم الملف</dt>
                      <dd>
                        <code className="notion-mono" dir="ltr">
                          {activeSkill.fileName}
                        </code>
                      </dd>
                    </div>
                    <div className="notion-prop-row">
                      <dt>الأدوات المدعومة</dt>
                      <dd>
                        <span className="notion-ltr-val" dir="ltr">
                          Claude · Cursor · Codex · Antigravity
                        </span>
                      </dd>
                    </div>
                    <div className="notion-prop-row">
                      <dt>الحالة</dt>
                      <dd>
                        <span
                          className={`manifest-pill ${
                            activeSkill.status === 'available' ? 'is-ready' : 'is-soon'
                          }`}
                        >
                          {activeSkill.status === 'available'
                            ? 'جاهزة للتحميل الفوري'
                            : 'قريب'}
                        </span>
                      </dd>
                    </div>
                  </dl>

                  {/* 3. How to Use Section */}
                  <div className="notion-section">
                    <h4 className="notion-section-title">إزاي بتشتغل؟</h4>
                    <ol className="notion-steps">
                      <li>
                        <span className="notion-step-num">1</span>
                        <div>
                          <strong>اختار الستايل وحط الملف في أداتك</strong>
                          <p>
                            اسحب ملف <code className="inline-code">{activeSkill.fileName}</code> في{' '}
                            Claude أو Cursor أو Codex أو Antigravity مرة واحدة بس.
                          </p>
                        </div>
                      </li>
                      <li>
                        <span className="notion-step-num">2</span>
                        <div>
                          <strong>جاوب على الأسئلة</strong>
                          <p>
                            شغّل <code className="inline-code">{activeSkill.command}</code> — المهارة بتسألك الأول وتحدد معاك الستايل والهدف عشان الشغل يمشي مظبوط.
                          </p>
                        </div>
                      </li>
                      <li>
                        <span className="notion-step-num">3</span>
                        <div>
                          <strong>تجهيز الخامات لو معكش Raw video</strong>
                          <p>
                            لو معاك فيديو Raw بتكمّل على طول. ولو معكش Raw، بتديك برومبتات للصور، وبرومبت للصوت تستخدمه على ElevenLabs، وترشيح موسيقى ترفعها على Gemini Music.
                          </p>
                        </div>
                      </li>
                      <li>
                        <span className="notion-step-num">4</span>
                        <div>
                          <strong>استلم الريل جاهز للنشر</strong>
                          <p>بتطلّعلك الريل نفسه جاهز للنشر — مش ورقة برومبتات. ({activeSkill.deliverable})</p>
                        </div>
                      </li>
                    </ol>

                    {/* Notion Callout: Real Example Prompt */}
                    {activeSkill.examplePrompt.trim().length > 0 && (
                      <div className="notion-callout">
                        <div className="notion-callout-top">
                          <span>مثال للأمر اللي بتكتبه للأداة</span>
                          <button
                            type="button"
                            onClick={() => handleCopyPrompt(activeSkill.examplePrompt)}
                            className="notion-copy-btn"
                          >
                            {copiedPrompt ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
                            <span>{copiedPrompt ? 'اتنسخ' : 'نسخ المثال'}</span>
                          </button>
                        </div>
                        <p className="notion-callout-text">«{activeSkill.examplePrompt}»</p>
                      </div>
                    )}
                  </div>

                  {/* 4. What's Inside File */}
                  {(activeSkill.highlights.length > 0 ||
                    activeSkill.packageFiles.length > 0 ||
                    activeSkill.skillMdPreview.length > 0) && (
                    <div className="notion-section">
                      <h4 className="notion-section-title">اللي جوا الملف</h4>
                      {activeSkill.highlights.length > 0 && (
                        <ul className="notion-highlights">
                          {activeSkill.highlights.map((item) => (
                            <li key={item}>
                              <CheckIcon size={15} className="tick-icon" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {activeSkill.packageFiles.length > 0 && (
                        <div className="notion-files-strip" dir="ltr">
                          {activeSkill.packageFiles.map((filePath) => (
                            <span key={filePath} className="notion-file-token">
                              <DownloadFileIcon size={13} />
                              <code>{filePath}</code>
                            </span>
                          ))}
                        </div>
                      )}

                      {activeSkill.skillMdPreview.length > 0 && (
                        <div className="notion-code-preview" aria-label="ملخص ملف SKILL.md">
                          <div className="notion-code-preview-head" dir="ltr">
                            <span>SKILL.md</span>
                          </div>
                          <div className="notion-code-lines">
                            {activeSkill.skillMdPreview.map((line, i) => (
                              <div
                                key={`${i}-${line}`}
                                className={`notion-code-line ${i === 0 ? 'is-meta' : ''}`}
                                dir={i === 0 ? 'ltr' : 'auto'}
                              >
                                {line}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* 5. Bottom Download Link & Pay-to-Unlock Gate */}
                  <div className="notion-gate">
                    {activeSkill.status === 'coming-soon' ? (
                      <div className="notion-gate-row">
                        <div className="notion-gate-copy">
                          <strong>المهارة دي هتتضاف لحسابك ببلاش أول ما تجهز</strong>
                          <p>المتاح دلوقتي 4 مهارات جاهزة: الستايل الإخباري، الوايت مينيمال، الموشن كولاج، والكولاج الورقي — تقدر تاخد واحدة أو اتنين أو باقة الـ 3 مع بعض.</p>
                        </div>
                        <div className="notion-gate-actions">
                          <button type="button" onClick={handlePayFromModal} className="btn-primary btn-sm">
                            <span>احجز الباقة — من 250 ج.م</span>
                            <ArrowIcon size={15} />
                          </button>
                        </div>
                      </div>
                    ) : buyerSession ? (
                      <div className="notion-gate-stack">
                        <div className="notion-gate-row">
                          <div className="notion-gate-copy">
                            <span className="notion-unlocked-tag">
                              <UnlockIcon size={14} />
                              <span>اشتراكك مفعّل · {buyerSession.phone}</span>
                            </span>
                            <strong>ملف المهارة جاهز للتحميل المباشر</strong>
                            <p>
                              <code className="inline-code">{activeSkill.fileName}</code> — تحميل فوري بدون دفع مرة تانية.
                            </p>
                          </div>

                          <div className="notion-gate-actions">
                            <button
                              type="button"
                              disabled={downloadBusy}
                              onClick={() => handleDownloadSkill(activeSkill)}
                              className="btn-primary"
                            >
                              <DownloadFileIcon size={17} />
                              <span>{downloadBusy ? 'جاري تجهيز الملف...' : 'حمّل المهارة الآن'}</span>
                            </button>
                          </div>
                        </div>

                        {downloadError && <p className="verify-error-text">{downloadError}</p>}
                      </div>
                    ) : (
                      <div className="notion-gate-stack">
                        <div className="notion-gate-row">
                          <div className="notion-gate-copy">
                            <span className="notion-locked-tag">
                              <LockIcon size={14} />
                              <span>رابط تحميل {activeSkill.fileName}</span>
                            </span>
                            <strong>ادفع مرة واحدة (مهارة بـ 250 · مهارتين بـ 400 · الـ 3 بـ 500 ج.م) وافتح مهارات خطوة</strong>
                            <p>
                              الدفع بفودافون كاش أو إنستا باي على {SITE_CONFIG.paymentPhoneDisplay}، وبتستلم كود تفعيل يفتحلك التحميل فوراً على أي جهاز.
                            </p>
                          </div>

                          <div className="notion-gate-actions">
                            <button type="button" onClick={handlePayFromModal} className="btn-primary">
                              <span>ادفع واحصل على المهارة — من 250 ج.م</span>
                              <ArrowIcon size={16} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setShowModalVerify((prev) => !prev);
                                setVerifyError(null);
                              }}
                              className="btn-secondary btn-sm"
                            >
                              <UnlockIcon size={15} />
                              <span>دفعت قبل كده؟ فعّل بالكود</span>
                            </button>
                          </div>
                        </div>

                        <AnimatePresence initial={false}>
                          {showModalVerify && (
                            <motion.form
                              onSubmit={handleVerifySubmit}
                              className="modal-verify-form"
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.18 }}
                            >
                              <div className="modal-verify-fields">
                                <input
                                  type="tel"
                                  dir="ltr"
                                  required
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
                                  placeholder="كود التفعيل (KHATWA-XXXX)"
                                  aria-label="كود التفعيل"
                                  className="verify-input"
                                />
                                <button type="submit" disabled={verifyBusy} className="btn-primary btn-sm">
                                  {verifyBusy ? 'جاري التحقق...' : 'تحقق وافتح التحميل'}
                                </button>
                              </div>
                              {verifyError && <p className="verify-error-text">{verifyError}</p>}
                            </motion.form>
                          )}
                        </AnimatePresence>

                        <div className="notion-gate-foot">
                          <a
                            href={SITE_CONFIG.buildWhatsappOrderUrl(activeSkill.title)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="notion-wa-inline"
                          >
                            <WhatsAppIcon size={16} variant="official" />
                            <span>عندك سؤال قبل ما تشتري؟ اسألنا على واتساب</span>
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Mobile-First Sticky Action Bar inside Skill Sheet */}
              <div className="notion-sticky-foot">
                {activeSkill.status === 'available' && buyerSession ? (
                  <button
                    type="button"
                    disabled={downloadBusy}
                    onClick={() => handleDownloadSkill(activeSkill)}
                    className="btn-primary notion-sticky-primary"
                  >
                    <DownloadFileIcon size={16} />
                    <span>{downloadBusy ? 'جاري تجهيز الملف...' : 'حمّل المهارة الآن'}</span>
                  </button>
                ) : (
                  <>
                    <div className="notion-sticky-meta">
                      <strong>من 250 ج.م</strong>
                      <span>الـ 3 مع بعض بـ 500</span>
                    </div>
                    <div className="notion-sticky-actions">
                      <button
                        type="button"
                        onClick={handlePayFromModal}
                        className="btn-primary notion-sticky-primary"
                      >
                        <span>{activeSkill.status === 'coming-soon' ? 'احجز الباقة' : 'اطلب المهارة'}</span>
                        <ArrowIcon size={15} />
                      </button>
                      <a
                        href={SITE_CONFIG.buildWhatsappOrderUrl(activeSkill.title)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="notion-sticky-wa"
                        aria-label="اسألنا على واتساب"
                      >
                        <WhatsAppIcon size={18} variant="white" />
                      </a>
                    </div>
                  </>
                )}
              </div>
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
});

SkillsShowcase.displayName = 'SkillsShowcase';
