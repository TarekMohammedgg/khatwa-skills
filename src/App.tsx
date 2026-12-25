import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring, useTransform } from 'motion/react';
import { COPY } from './config/copy';
import { SITE_CONFIG, type Locale } from './config/site';
import { ScrollLightThread } from './components/ScrollLightThread';
import { AnimatedCounter } from './components/AnimatedCounter';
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
  LayersIcon,
  RefreshSparkIcon,
  ShieldCheckIcon,
  VodafoneCashIcon,
  WhatsAppIcon,
} from './components/Icons';

const DELIVERABLE_ICONS = [
  <DownloadFileIcon key="file" size={22} />,
  <LayersIcon key="layers" size={22} />,
  <RefreshSparkIcon key="guide" size={22} />,
  <ShieldCheckIcon key="support" size={22} />,
];

const MARQUEE_ITEMS_AR = [
  'ملف مهارة جاهز تحمّله على طول',
  'دفع مرة واحدة مدى الحياة',
  'تحديثات ببلاش لكل مهارة جديدة',
  'فودافون كاش / إنستا باي — 500 ج.م',
  'Gumroad — \u2066$10\u2069',
  'شغالة على Claude و Codex و Antigravity',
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
  const [showPhoneDock, setShowPhoneDock] = useState<boolean>(false);
  const heroRef = useRef<HTMLElement | null>(null);

  const t = COPY[locale];
  const whatsappDirectUrl = SITE_CONFIG.buildWhatsappOrderUrl(undefined, locale);
  const marqueeItems = locale === 'ar' ? MARQUEE_ITEMS_AR : MARQUEE_ITEMS_EN;

  // Global scroll progress beam on the sticky topbar
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 28,
    restDelta: 0.001,
  });

  // Scroll-linked parallax drift on the borderless Three.js 3D glass sculpture
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const stageY = useTransform(heroScroll, [0, 1], [0, 48]);

  useEffect(() => {
    const onScroll = () => {
      setShowPhoneDock(window.scrollY > 460);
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
    }, 2500);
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

  const platforms = [
    { name: 'Claude', icon: <ClaudeIcon size={18} /> },
    { name: 'Codex', icon: <CodexIcon size={18} /> },
    { name: 'Antigravity', icon: <AntigravityIcon size={18} /> },
    { name: 'Cursor', icon: <CursorIcon size={18} /> },
  ];

  const proofMetrics =
    locale === 'ar'
      ? [
          {
            key: 'pack',
            target: 4,
            prefix: '',
            suffix: '+',
            label: 'مهارات جاهزة ولسه بنزود في الباقة',
          },
          {
            key: 'install',
            target: 2,
            prefix: '',
            suffix: ' د',
            label: 'تشغيل مباشر بملف واحد من غير تعقيد',
          },
          {
            key: 'price',
            target: 500,
            prefix: '',
            suffix: ' ج.م',
            label: 'أو \u2066$10\u2069 — مرة واحدة وبتاعتك مدى الحياة',
          },
        ]
      : [
          {
            key: 'pack',
            target: 4,
            prefix: '',
            suffix: '+',
            label: 'Curated skills inside the growing pack',
          },
          {
            key: 'install',
            target: 2,
            prefix: '',
            suffix: ' min',
            label: 'Direct setup with a single .skill file',
          },
          {
            key: 'price',
            target: 10,
            prefix: '$',
            suffix: '',
            label: 'or 500 EGP — one-time lifetime access',
          },
        ];

  return (
    <div className="page-canvas">
      {/* Continuous dark Khatwa atmospheric sky + scroll-drawn luminous light ribbon */}
      <div className="aurora-sky" aria-hidden="true">
        <div className="aurora-wave" />
      </div>
      <ScrollLightThread />

      <a className="skip-link" href="#main">
        {t.skipLink}
      </a>

      {/* Ultra-minimal phone-first floating header */}
      <header className="topbar" id="top">
        <div className="topbar-inner">
          <a
            className="brand-mark"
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

          <nav className="topbar-links" aria-label={locale === 'ar' ? 'التنقل الرئيسي' : 'Primary'}>
            <a className="topbar-link topbar-desktop-only" href="#skills">
              {t.nav.skills}
            </a>
            <a className="topbar-link topbar-desktop-only" href="#payment">
              {t.nav.payment}
            </a>
            <a className="topbar-link topbar-desktop-only" href="#faq">
              {t.nav.faq}
            </a>
            <a className="topbar-link" href="#services">
              {locale === 'ar' ? 'خدماتنا' : 'Services'}
            </a>
            <button
              type="button"
              className="lang-pill"
              onClick={toggleLocale}
              aria-label={locale === 'ar' ? 'Switch to English' : 'التبديل للعربية'}
            >
              <GlobeIcon size={15} />
              <span>{locale === 'ar' ? 'EN' : 'عربي'}</span>
            </button>
          </nav>
        </div>

        <motion.div
          className="scroll-beam"
          style={{ scaleX: smoothProgress }}
          aria-hidden="true"
        />
      </header>

      <main id="main">
        {/* HERO — Phone-first kinetic poster + Borderless Three.js 3D glass sculpture */}
        <section className="hero" ref={heroRef} aria-labelledby="hero-heading">
          <div className="wrap hero-layout">
            {/* Borderless 3D sculpture floats seamlessly above copy on phones, beside copy on desktop */}
            <motion.div
              className="hero-3d-stage"
              style={{ y: stageY }}
              initial={{ scale: 0.94 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.85, ease: EASE_EXPO }}
            >
              <KhatwaStepsScene className="hero-3d-host" />
            </motion.div>

            <div className="hero-content">
              <h1 className="hero-title" id="hero-heading">
                <motion.span
                  className="hl"
                  initial={{ y: 18 }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.55, delay: 0.03, ease: EASE_EXPO }}
                >
                  {t.hero.line1Start} <span className="accent">{t.hero.line1Accent}</span>
                </motion.span>
                <motion.span
                  className="hl"
                  initial={{ y: 18 }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.55, delay: 0.1, ease: EASE_EXPO }}
                >
                  {t.hero.line2}
                </motion.span>
                <motion.span
                  className="hl"
                  initial={{ y: 18 }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.55, delay: 0.16, ease: EASE_EXPO }}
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
              </h1>

              <motion.p
                className="hero-sub"
                initial={{ y: 12 }}
                animate={{ y: 0 }}
                transition={{ duration: 0.5, delay: 0.18, ease: EASE_EXPO }}
              >
                {t.hero.subtitle}
              </motion.p>

              {/* Glowing AI app icons directly in Hero (Taqqa .mini signature) */}
              <div className="hero-mini-apps" aria-label={t.power.readyFor}>
                {platforms.map((platform) => (
                  <span key={platform.name}>
                    {platform.icon}
                    <span>{platform.name}</span>
                  </span>
                ))}
              </div>

              {/* Direct separate dual payment buttons with animated sheen sweep — NO modal */}
              <motion.div
                className="hero-ctas"
                initial={{ y: 12 }}
                animate={{ y: 0 }}
                transition={{ duration: 0.5, delay: 0.22, ease: EASE_EXPO }}
              >
                <a
                  href={SITE_CONFIG.gumroadUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-gumroad btn-sheen"
                >
                  <GumroadIcon size={21} />
                  <span className="tabular">{t.hero.gumroadBtn}</span>
                </a>

                <a href="#payment" className="btn btn-local btn-sheen">
                  <span className="payment-icon-pair">
                    <VodafoneCashIcon size={20} />
                    <InstaPayIcon size={20} />
                  </span>
                  <span className="tabular">{t.hero.localBtn}</span>
                </a>
              </motion.div>

              {/* Direct inline Egypt quick-transfer strip */}
              <div className="quick-pay-pill">
                <div className="quick-pay-row">
                  <span className="quick-pay-label">{t.hero.quickTransferLabel}</span>
                  <strong className="quick-pay-num tabular ltr-inline">
                    {SITE_CONFIG.paymentPhoneDisplay}
                  </strong>
                </div>

                <div className="quick-pay-btns">
                  <motion.button
                    type="button"
                    className="copy-chip"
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
              </div>
            </div>
          </div>
        </section>

        {/* KINETIC MARQUEE RIBBON */}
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

        {/* POWER & COMPATIBILITY — Open dark canvas */}
        <section className="story-sec" id="power" aria-labelledby="power-heading">
          <div className="wrap">
            <motion.h2
              className="display-h2"
              id="power-heading"
              initial={{ y: 20 }}
              whileInView={{ y: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ duration: 0.6, ease: EASE_EXPO }}
            >
              {t.power.title}
            </motion.h2>
            <p className="lead-p">{t.power.desc}</p>

            <div className="pow-apps">
              {platforms.map((platform, idx) => (
                <motion.span
                  key={platform.name}
                  className="app-badge"
                  initial={{ y: 14 }}
                  whileInView={{ y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.45, delay: idx * 0.06, ease: EASE_EXPO }}
                >
                  {platform.icon}
                  <span>{platform.name}</span>
                </motion.span>
              ))}
            </div>

            <div className="pow-devices">
              {t.power.devices.map((device, idx) => (
                <span key={device}>
                  {idx === 3 ? <DevicePhoneIcon size={16} /> : <DeviceDesktopIcon size={16} />}
                  <span>{device}</span>
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* PHONE-FIRST LIVE REMOTION SHOWCASE + MODULAR SKILLS CATALOG */}
        <SkillsShowcase locale={locale} />

        {/* WHY $10 / 500 EGP — Giant struck-through editorial statements */}
        <section className="story-sec" id="why" aria-labelledby="why-heading">
          <div className="wrap">
            <motion.h2
              className="display-h2"
              id="why-heading"
              initial={{ y: 20 }}
              whileInView={{ y: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ duration: 0.6, ease: EASE_EXPO }}
            >
              {t.why.title}
            </motion.h2>
            <p className="lead-p">{t.why.subtitle}</p>

            <div className="why-stack">
              {t.why.rows.map((row, idx) => (
                <motion.div
                  key={row.oldWay}
                  className="why-item"
                  initial={{ y: 18 }}
                  whileInView={{ y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.5, delay: idx * 0.06, ease: EASE_EXPO }}
                >
                  <span className="why-strike">{row.oldWay}</span>
                  <span className="why-answer">{row.newWay}</span>
                </motion.div>
              ))}
            </div>

            <p className="why-payoff">{t.why.bottomNote}</p>
          </div>
        </section>

        {/* GIANT ANIMATED COUNT-UP PROOF METRICS */}
        <section className="story-sec" id="proof" aria-labelledby="proof-heading">
          <div className="wrap">
            <h2 className="display-h2" id="proof-heading">
              {t.proof.title}
            </h2>

            <div className="stats-grid">
              {proofMetrics.map((metric, idx) => (
                <motion.div
                  key={metric.key}
                  className="stat-row"
                  initial={{ y: 20 }}
                  whileInView={{ y: 0 }}
                  viewport={{ once: true, amount: 0.35 }}
                  transition={{ duration: 0.55, delay: idx * 0.08, ease: EASE_EXPO }}
                >
                  <div className="stat-num">
                    <AnimatedCounter
                      target={metric.target}
                      prefix={metric.prefix}
                      suffix={metric.suffix}
                    />
                  </div>
                  <p className="stat-label">{metric.label}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ZIG-ZAG WINDING 3 STEPS ALONG THE SCROLL LIGHT THREAD */}
        <section className="story-sec" id="how" aria-labelledby="steps-heading">
          <div className="wrap">
            <h2 className="display-h2" id="steps-heading">
              {t.steps.title}
            </h2>

            <ol className="zigzag-steps">
              {t.steps.items.map((step, idx) => (
                <motion.li
                  key={step.num}
                  className="zigzag-step"
                  initial={{
                    y: 22,
                    x: idx === 1 ? (locale === 'ar' ? -18 : 18) : locale === 'ar' ? 18 : -18,
                  }}
                  whileInView={{ y: 0, x: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.6, delay: idx * 0.08, ease: EASE_EXPO }}
                >
                  <span className="zigzag-step-num tabular">0{step.num}</span>
                  <h3>{step.title}</h3>
                  <p>{step.desc}</p>
                </motion.li>
              ))}
            </ol>
          </div>
        </section>

        {/* GIANT LUMINOUS INCOME CALCULATOR */}
        <IncomeCalculator locale={locale} />

        {/* FULL-BLEED COLOR-DRENCHED KHATWA ELECTRIC BLUE OFFER & DUAL PAYMENT */}
        <OfferPaymentSection
          locale={locale}
          copied={copied}
          onCopyPhone={handleCopyPhone}
        />

        {/* DELIVERABLES */}
        <section className="story-sec" id="deliverables" aria-labelledby="deliverables-heading">
          <div className="wrap">
            <h2 className="display-h2" id="deliverables-heading">
              {t.deliverables.title}
            </h2>
            <p className="lead-p">{t.deliverables.subtitle}</p>

            <div className="deliv-list">
              {t.deliverables.items.map((item, idx) => (
                <motion.article
                  key={item.title}
                  className="deliv-row"
                  initial={{ y: 18 }}
                  whileInView={{ y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.5, delay: idx * 0.06, ease: EASE_EXPO }}
                >
                  <span className="deliv-ico">{DELIVERABLE_ICONS[idx]}</span>
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.desc}</p>
                  </div>
                </motion.article>
              ))}
            </div>
          </div>
        </section>

        {/* KHATWA AGENCY DONE-FOR-YOU SERVICES */}
        <section className="story-sec" id="services" aria-labelledby="services-heading">
          <div className="wrap">
            <h2 className="display-h2" id="services-heading">
              {t.services.title}
            </h2>
            <p className="lead-p">{t.services.subtitle}</p>

            <div className="svc-chips">
              {t.services.list.map((service) => (
                <a
                  key={service}
                  href={SITE_CONFIG.buildWhatsappServiceUrl(service, locale)}
                  target="_blank"
                  rel="noreferrer"
                  className="svc-chip"
                >
                  <span>{service}</span>
                  <ArrowIcon size={16} />
                </a>
              ))}
            </div>

            <div className="svc-wa-wrap">
              <a
                href={SITE_CONFIG.buildWhatsappServiceUrl(
                  locale === 'ar' ? 'خدمات خطوة Agency' : 'Khatwa Agency Services',
                  locale
                )}
                target="_blank"
                rel="noreferrer"
                className="btn btn-whatsapp btn-sheen"
              >
                <WhatsAppIcon size={20} />
                <span>{t.services.cta}</span>
              </a>
            </div>
          </div>
        </section>

        {/* MINIMAL FAQ */}
        <section className="story-sec" id="faq" aria-labelledby="faq-heading">
          <div className="wrap">
            <h2 className="display-h2" id="faq-heading">
              {t.faq.title}
            </h2>

            <div className="faq-list">
              {t.faq.items.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="faq-item">
                    <button
                      type="button"
                      className="faq-btn"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                    >
                      <span>{item.q}</span>
                      <ChevronDownIcon className="faq-icon" size={20} />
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
                          <p className="faq-body">{item.a}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Centered Taqqa-style footer */}
      <footer className="site-footer">
        <div className="wrap footer-stack">
          <img
            className="brand-wordmark"
            src="/brand/brand-wordmark-dark.png"
            alt={locale === 'ar' ? 'خطوة Agency' : 'Khatwa Agency'}
            width={1300}
            height={760}
            style={{ height: 40 }}
          />
          <p>{t.footer.tagline}</p>
          <button type="button" className="lang-pill" onClick={toggleLocale}>
            <GlobeIcon size={15} />
            <span>{locale === 'ar' ? 'English' : 'العربية'}</span>
          </button>
          <small>{t.footer.rights}</small>
        </div>
      </footer>

      {/* Floating Phone Dual-Payment Dock (slides up smoothly on mobile after hero) */}
      <AnimatePresence>
        {showPhoneDock && (
          <motion.div
            className="phone-pay-dock"
            role="region"
            aria-label={t.nav.payment}
            initial={{ y: 84, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 84, opacity: 0 }}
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
    </div>
  );
};

export default App;
