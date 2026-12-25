import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring, useTransform } from 'motion/react';
import { COPY } from './config/copy';
import { SITE_CONFIG, type Locale } from './config/site';
import { KhatwaStepsScene } from './components/KhatwaStepsScene';
import { SkillsShowcase } from './components/SkillsShowcase';
import { IncomeCalculator } from './components/IncomeCalculator';
import { OfferPaymentSection } from './components/OfferPaymentSection';
import {
  AntigravityIcon,
  ArrowIcon,
  CheckIcon,
  ChevronDownIcon,
  ClaudeIcon,
  CodexIcon,
  CopyIcon,
  CursorIcon,
  DeviceDesktopIcon,
  DevicePhoneIcon,
  DownloadFileIcon,
  GlobeIcon,
  GumroadIcon,
  InstaPayIcon,
  KhatwaStepMark,
  LayersIcon,
  RefreshSparkIcon,
  ShieldCheckIcon,
  VodafoneCashIcon,
  WhatsAppIcon,
} from './components/Icons';

const DELIVERABLE_ICONS = [
  <DownloadFileIcon key="file" size={24} />,
  <LayersIcon key="layers" size={24} />,
  <RefreshSparkIcon key="guide" size={24} />,
  <ShieldCheckIcon key="support" size={24} />,
];

const MARQUEE_ITEMS_AR = [
  'ملف مهارة جاهز للتحميل',
  'دفع مرة واحدة مدى الحياة',
  'تحديثات مجانية لكل مهارة جديدة',
  'Gumroad — $10',
  'فودافون كاش / إنستا باي — 500 ج.م',
  'تشتغل مع Claude و Codex و Antigravity',
];

const MARQUEE_ITEMS_EN = [
  'Installable .skill file',
  'One-time lifetime payment',
  'Free pack updates',
  'Gumroad — $10',
  'Vodafone Cash / InstaPay — 500 EGP',
  'Built for Claude, Codex & Antigravity',
];

const EASE_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const App: React.FC = () => {
  const [locale, setLocale] = useState<Locale>('ar');
  const [wordIndex, setWordIndex] = useState<number>(0);
  const [copied, setCopied] = useState<boolean>(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [showMobileDock, setShowMobileDock] = useState<boolean>(false);
  const heroRef = useRef<HTMLElement | null>(null);

  const t = COPY[locale];
  const whatsappDirectUrl = SITE_CONFIG.buildWhatsappOrderUrl(undefined, locale);
  const marqueeItems = locale === 'ar' ? MARQUEE_ITEMS_AR : MARQUEE_ITEMS_EN;

  // Global scroll progress indicator on header
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  // Subtle scroll-linked parallax on the Three.js 3D glass sculpture stage
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const stageY = useTransform(heroScroll, [0, 1], [0, 42]);

  useEffect(() => {
    const onScroll = () => {
      setShowMobileDock(window.scrollY > 420);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
    document.title =
      locale === 'ar'
        ? 'مهارات خطوة | باقة مهارات ذكاء اصطناعي — Khatwa Skills'
        : 'Khatwa Skills | Downloadable AI Skills Collection';
  }, [locale]);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    const id = window.setInterval(() => {
      setWordIndex((prev) => (prev + 1) % t.hero.rotatingWords.length);
    }, 2600);
    return () => window.clearInterval(id);
  }, [t.hero.rotatingWords.length]);

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(SITE_CONFIG.paymentPhoneCompact);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = SITE_CONFIG.paymentPhoneCompact;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2400);
  };

  const toggleLocale = () => {
    setLocale((prev) => (prev === 'ar' ? 'en' : 'ar'));
    setWordIndex(0);
  };

  return (
    <>
      <a className="skip-link" href="#main">
        {t.skipLink}
      </a>

      {/* Unified Khatwa Agency Royal Gradient Header + Scroll Progress Bar */}
      <header className="site-header" id="top">
        <div className="header-inner">
          <a
            className="brand-link"
            href="#top"
            aria-label={locale === 'ar' ? 'خطوة Agency - الرئيسية' : 'Khatwa Agency - Home'}
          >
            <img
              className="brand-wordmark"
              src="/brand/brand-wordmark-dark.png"
              alt={locale === 'ar' ? 'خطوة Agency' : 'Khatwa Agency'}
              width={1300}
              height={760}
            />
          </a>

          <nav className="header-nav" aria-label={locale === 'ar' ? 'التنقل الرئيسي' : 'Primary'}>
            <a href="#skills">{t.nav.skills}</a>
            <a href="#showcase">{t.nav.showcase}</a>
            <a href="#payment">{t.nav.payment}</a>
            <a href="#faq">{t.nav.faq}</a>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="lang-toggle"
              onClick={toggleLocale}
              aria-label={locale === 'ar' ? 'Switch to English' : 'التبديل للعربية'}
            >
              <GlobeIcon size={16} />
              <span>{locale === 'ar' ? 'EN' : 'عربي'}</span>
            </button>

            <a href="#payment" className="btn btn-sm btn-gumroad header-cta-desktop">
              <KhatwaStepMark size={16} />
              <span className="tabular">{t.nav.cta}</span>
            </a>
          </div>
        </div>
        <motion.div
          className="scroll-progress-bar"
          style={{ scaleX: smoothProgress }}
          aria-hidden="true"
        />
      </header>

      <main id="main">
        {/* HERO — Three.js 3D Glass Monument + Direct Dual Payment Actions */}
        <section className="hero" ref={heroRef} aria-labelledby="hero-heading">
          <div className="shell hero-grid">
            <div className="hero-copy">
              <h1 className="hero-title" id="hero-heading">
                <span className="hl">
                  <motion.span
                    className="hl-inner"
                    initial={{ y: '108%', opacity: 0 }}
                    animate={{ y: '0%', opacity: 1 }}
                    transition={{ duration: 0.72, delay: 0.05, ease: EASE_EXPO }}
                  >
                    {t.hero.line1Start}{' '}
                    <span className="accent">{t.hero.line1Accent}</span>
                  </motion.span>
                </span>
                <span className="hl">
                  <motion.span
                    className="hl-inner"
                    initial={{ y: '108%', opacity: 0 }}
                    animate={{ y: '0%', opacity: 1 }}
                    transition={{ duration: 0.72, delay: 0.16, ease: EASE_EXPO }}
                  >
                    {t.hero.line2}
                  </motion.span>
                </span>
                <span className="hl">
                  <motion.span
                    className="hl-inner"
                    initial={{ y: '108%', opacity: 0 }}
                    animate={{ y: '0%', opacity: 1 }}
                    transition={{ duration: 0.72, delay: 0.27, ease: EASE_EXPO }}
                  >
                    {t.hero.line3Prefix}{' '}
                    <span className="word-rotator" aria-live="polite">
                      {t.hero.rotatingWords.map((word, idx) => {
                        const state =
                          idx === wordIndex
                            ? 'current'
                            : idx ===
                                (wordIndex - 1 + t.hero.rotatingWords.length) %
                                  t.hero.rotatingWords.length
                              ? 'past'
                              : 'next';
                        return (
                          <span key={word} data-state={state} aria-hidden={idx !== wordIndex}>
                            {word}
                          </span>
                        );
                      })}
                    </span>
                  </motion.span>
                </span>
              </h1>

              <motion.p
                className="hero-subtitle"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.36, ease: EASE_EXPO }}
              >
                {t.hero.subtitle}
              </motion.p>

              {/* Direct separate payment buttons — NO modal */}
              <motion.div
                className="hero-pay-actions"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.46, ease: EASE_EXPO }}
              >
                <a
                  href={SITE_CONFIG.gumroadUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-gumroad"
                >
                  <GumroadIcon size={22} />
                  <span className="tabular">{t.hero.gumroadBtn}</span>
                </a>

                <a href="#payment" className="btn btn-local">
                  <span className="payment-icon-pair">
                    <VodafoneCashIcon size={21} />
                    <InstaPayIcon size={21} />
                  </span>
                  <span className="tabular">{t.hero.localBtn}</span>
                </a>
              </motion.div>

              {/* Direct inline quick-transfer bar for Egypt buyers */}
              <motion.div
                className="quick-transfer-strip"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.56, ease: EASE_EXPO }}
              >
                <div className="quick-transfer-info">
                  <span>{t.hero.quickTransferLabel}</span>
                  <strong className="quick-transfer-number tabular ltr-inline">
                    {SITE_CONFIG.paymentPhoneDisplay}
                  </strong>
                </div>

                <div className="quick-transfer-controls">
                  <motion.button
                    type="button"
                    className="copy-pill"
                    data-copied={copied ? 'true' : 'false'}
                    whileTap={{ scale: 0.94 }}
                    onClick={handleCopyPhone}
                  >
                    {copied ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
                    <span>{copied ? t.hero.copiedBtn : t.hero.copyBtn}</span>
                  </motion.button>

                  <a
                    href={whatsappDirectUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-sm btn-whatsapp"
                  >
                    <WhatsAppIcon size={17} />
                    <span>{t.hero.whatsappQuickBtn}</span>
                  </a>
                </div>
              </motion.div>
            </div>

            {/* Interactive Three.js 3D Glass Khatwa Steps Stage with Scroll Parallax */}
            <motion.div
              className="hero-stage"
              style={{ y: stageY }}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.85, delay: 0.14, ease: EASE_EXPO }}
            >
              <KhatwaStepsScene className="hero-canvas-host" />
              <div className="hero-stage-caption">
                <span>
                  <strong>{locale === 'ar' ? 'باقة مهارات خطوة' : 'Khatwa Skills Pack'}</strong> ·{' '}
                  <span className="ltr-inline">.skill</span>
                </span>
                <span className="tabular">
                  {locale === 'ar' ? '\u2066$10\u2069 أو 500 ج.م' : '$10 / 500 EGP'}
                </span>
              </div>
            </motion.div>
          </div>
        </section>

        {/* KHATWA SIGNATURE KINETIC MARQUEE RIBBON */}
        <div className="khatwa-marquee" aria-hidden="true">
          <div className="khatwa-marquee-track">
            {[0, 1].map((dup) => (
              <React.Fragment key={dup}>
                {marqueeItems.map((label) => (
                  <span key={`${dup}-${label}`} className="khatwa-marquee-item">
                    <span>{label}</span>
                    <i className="khatwa-marquee-sep" />
                  </span>
                ))}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* POWER & COMPATIBILITY (Taqqa `pow`) */}
        <section className="band-light" id="power" aria-labelledby="power-heading">
          <div className="shell power-layout">
            <motion.div
              className="section-head"
              style={{ marginBottom: 0 }}
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.6, ease: EASE_EXPO }}
            >
              <h2 id="power-heading">{t.power.title}</h2>
              <p>{t.power.desc}</p>
            </motion.div>

            <div className="compat-stack">
              <div>
                <span className="compat-group-label">{t.power.readyFor}</span>
                <div className="platform-pills">
                  {[
                    { name: 'Claude', icon: <ClaudeIcon size={20} /> },
                    { name: 'Codex', icon: <CodexIcon size={20} /> },
                    { name: 'Antigravity', icon: <AntigravityIcon size={20} /> },
                    { name: 'Cursor', icon: <CursorIcon size={20} /> },
                  ].map((platform, idx) => (
                    <motion.span
                      key={platform.name}
                      className="platform-pill"
                      initial={{ opacity: 0, y: 14 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.3 }}
                      transition={{ duration: 0.45, delay: idx * 0.06, ease: EASE_EXPO }}
                      whileHover={{ y: -3 }}
                    >
                      {platform.icon}
                      <span>{platform.name}</span>
                    </motion.span>
                  ))}
                </div>
              </div>

              <div>
                <span className="compat-group-label">{t.power.devicesLabel}</span>
                <div className="device-pills">
                  {t.power.devices.map((device, idx) => (
                    <span key={device} className="device-pill">
                      {idx === 3 ? <DevicePhoneIcon size={15} /> : <DeviceDesktopIcon size={15} />}
                      <span>{device}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* LIVE REMOTION SHOWCASE + MODULAR SKILLS CATALOG */}
        <SkillsShowcase locale={locale} />

        {/* WHY $10 / 500 EGP COMPARISON (Taqqa `why`) */}
        <section className="band-light" id="why" aria-labelledby="why-heading">
          <div className="shell">
            <motion.div
              className="section-head"
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.6, ease: EASE_EXPO }}
            >
              <h2 id="why-heading">{t.why.title}</h2>
              <p>{t.why.subtitle}</p>
            </motion.div>

            <div className="why-list">
              {t.why.rows.map((row, idx) => (
                <motion.div
                  key={row.oldWay}
                  className="why-row"
                  initial={{ opacity: 0, x: locale === 'ar' ? 18 : -18 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.5, delay: idx * 0.07, ease: EASE_EXPO }}
                >
                  <span className="why-old">{row.oldWay}</span>
                  <span className="why-new">{row.newWay}</span>
                </motion.div>
              ))}
            </div>

            <motion.div
              className="why-bottom-note"
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.55, ease: EASE_EXPO }}
            >
              <KhatwaStepMark size={22} />
              <span>{t.why.bottomNote}</span>
            </motion.div>
          </div>
        </section>

        {/* PROOF STRIP (Khatwa Cobalt Surface) */}
        <section className="band-cobalt" id="proof" aria-labelledby="proof-heading">
          <div className="shell">
            <div className="section-head" style={{ marginBottom: 0 }}>
              <h2 id="proof-heading">{t.proof.title}</h2>
            </div>

            <div className="proof-grid">
              {t.proof.items.map((item, idx) => (
                <motion.div
                  key={item.value}
                  className="proof-item"
                  initial={{ opacity: 0, y: 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.55, delay: idx * 0.08, ease: EASE_EXPO }}
                >
                  <div className="proof-value tabular">{item.value}</div>
                  <p className="proof-label">{item.label}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* 3 SEQUENTIAL STEPS + INTERACTIVE ROI CALCULATOR */}
        <section className="band-light" id="how" aria-labelledby="steps-heading">
          <div className="shell">
            <div className="section-head">
              <h2 id="steps-heading">{t.steps.title}</h2>
            </div>

            <ol className="steps-list">
              {t.steps.items.map((step, idx) => (
                <motion.li
                  key={step.num}
                  className="step-card"
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.55, delay: idx * 0.09, ease: EASE_EXPO }}
                  whileHover={{ y: -4 }}
                >
                  <span className="step-num tabular">{step.num}</span>
                  <h3>{step.title}</h3>
                  <p>{step.desc}</p>
                </motion.li>
              ))}
            </ol>

            <IncomeCalculator locale={locale} />
          </div>
        </section>

        {/* DUAL PAYMENT & OFFER SECTION (Direct Side-by-Side Buttons, NO Modal) */}
        <OfferPaymentSection
          locale={locale}
          copied={copied}
          onCopyPhone={handleCopyPhone}
        />

        {/* DELIVERABLES, KHATWA AGENCY SERVICES & FAQ */}
        <section className="band-light" id="deliverables" aria-labelledby="deliverables-heading">
          <div className="shell">
            <div className="section-head">
              <h2 id="deliverables-heading">{t.deliverables.title}</h2>
              <p>{t.deliverables.subtitle}</p>
            </div>

            <div className="deliverables-list">
              {t.deliverables.items.map((item, idx) => (
                <motion.article
                  key={item.title}
                  className="deliverable-item"
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.5, delay: idx * 0.06, ease: EASE_EXPO }}
                  whileHover={{ y: -3 }}
                >
                  <span className="deliverable-icon">{DELIVERABLE_ICONS[idx]}</span>
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.desc}</p>
                  </div>
                </motion.article>
              ))}
            </div>

            {/* Khatwa Agency Custom Services Banner */}
            <motion.div
              className="services-banner"
              id="services"
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.6, ease: EASE_EXPO }}
            >
              <div>
                <h2>{t.services.title}</h2>
                <p style={{ marginTop: 10 }}>{t.services.subtitle}</p>
              </div>

              <div className="service-pills-row">
                {t.services.list.map((service) => (
                  <a
                    key={service}
                    href={SITE_CONFIG.buildWhatsappServiceUrl(service, locale)}
                    target="_blank"
                    rel="noreferrer"
                    className="service-pill-link"
                  >
                    <span>{service}</span>
                    <ArrowIcon size={16} />
                  </a>
                ))}
              </div>

              <div>
                <a
                  href={SITE_CONFIG.buildWhatsappServiceUrl(
                    locale === 'ar' ? 'خدمات خطوة Agency' : 'Khatwa Agency Services',
                    locale
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-whatsapp"
                >
                  <WhatsAppIcon size={20} />
                  <span>{t.services.cta}</span>
                </a>
              </div>
            </motion.div>

            {/* FAQ Accordion */}
            <div className="faq-wrap" id="faq">
              <div>
                <h2>{t.faq.title}</h2>
              </div>

              <div className="faq-list">
                {t.faq.items.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={item.q} className="faq-item">
                      <button
                        type="button"
                        className="faq-trigger"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                      >
                        <span>{item.q}</span>
                        <ChevronDownIcon className="faq-chevron" size={20} />
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.28, ease: EASE_EXPO }}
                            style={{ overflow: 'hidden' }}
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
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="site-footer">
        <div className="shell footer-inner">
          <div className="footer-brand">
            <img
              className="brand-wordmark"
              src="/brand/brand-wordmark-dark.png"
              alt={locale === 'ar' ? 'خطوة Agency' : 'Khatwa Agency'}
              width={1300}
              height={760}
              style={{ height: 42, width: 'fit-content' }}
            />
            <p>{t.footer.tagline}</p>
          </div>

          <div className="footer-meta">
            <button type="button" className="lang-toggle" onClick={toggleLocale}>
              <GlobeIcon size={16} />
              <span>{locale === 'ar' ? 'English' : 'العربية'}</span>
            </button>
            <small>{t.footer.rights}</small>
          </div>
        </div>
      </footer>

      {/* Mobile Dual-Payment Sticky Dock (Smooth spring reveal after scrolling past Hero) */}
      <AnimatePresence>
        {showMobileDock && (
          <motion.div
            className="mobile-pay-dock"
            role="region"
            aria-label={t.nav.payment}
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          >
            <a
              href={SITE_CONFIG.gumroadUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-gumroad"
            >
              <GumroadIcon size={17} />
              <span className="tabular">{t.footer.stickyGumroad}</span>
            </a>
            <a href="#payment" className="btn btn-local">
              <VodafoneCashIcon size={17} />
              <span className="tabular">{t.footer.stickyLocal}</span>
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default App;
