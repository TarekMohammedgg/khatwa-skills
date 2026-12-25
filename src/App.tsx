import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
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

export const App: React.FC = () => {
  const [locale, setLocale] = useState<Locale>('ar');
  const [wordIndex, setWordIndex] = useState<number>(0);
  const [copied, setCopied] = useState<boolean>(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [showMobileDock, setShowMobileDock] = useState<boolean>(false);

  const t = COPY[locale];
  const whatsappDirectUrl = SITE_CONFIG.buildWhatsappOrderUrl(undefined, locale);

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

      {/* Unified Khatwa Agency Royal Gradient Header */}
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
      </header>

      <main id="main">
        {/* HERO — Three.js 3D Glass Monument + Direct Dual Payment Actions */}
        <section className="hero" aria-labelledby="hero-heading">
          <div className="shell hero-grid">
            <motion.div
              className="hero-copy"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            >
              <h1 className="hero-title" id="hero-heading">
                <span className="hl">
                  {t.hero.line1Start}{' '}
                  <span className="accent">{t.hero.line1Accent}</span>
                </span>
                <span className="hl">{t.hero.line2}</span>
                <span className="hl">
                  {t.hero.line3Prefix}{' '}
                  <span className="word-rotator" aria-live="polite">
                    {t.hero.rotatingWords.map((word, idx) => {
                      const state =
                        idx === wordIndex
                          ? 'current'
                          : idx === (wordIndex - 1 + t.hero.rotatingWords.length) % t.hero.rotatingWords.length
                            ? 'past'
                            : 'next';
                      return (
                        <span key={word} data-state={state} aria-hidden={idx !== wordIndex}>
                          {word}
                        </span>
                      );
                    })}
                  </span>
                </span>
              </h1>

              <p className="hero-subtitle">{t.hero.subtitle}</p>

              {/* Direct separate payment buttons — NO modal */}
              <div className="hero-pay-actions">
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
              </div>

              {/* Direct inline quick-transfer bar for Egypt buyers */}
              <div className="quick-transfer-strip">
                <div className="quick-transfer-info">
                  <span>{t.hero.quickTransferLabel}</span>
                  <strong className="quick-transfer-number tabular ltr-inline">
                    {SITE_CONFIG.paymentPhoneDisplay}
                  </strong>
                </div>

                <div className="quick-transfer-controls">
                  <button
                    type="button"
                    className="copy-pill"
                    data-copied={copied ? 'true' : 'false'}
                    onClick={handleCopyPhone}
                  >
                    {copied ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
                    <span>{copied ? t.hero.copiedBtn : t.hero.copyBtn}</span>
                  </button>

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
            </motion.div>

            {/* Interactive Three.js 3D Glass Khatwa Steps Stage */}
            <motion.div
              className="hero-stage"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.85, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            >
              <KhatwaStepsScene className="hero-canvas-host" />
              <div className="hero-stage-caption">
                <span>
                  <strong>{locale === 'ar' ? 'باقة مهارات خطوة' : 'Khatwa Skills Pack'}</strong> ·{' '}
                  <span className="ltr-inline">.skill</span>
                </span>
                <span className="tabular">
                  {locale === 'ar' ? '$10 أو 500 ج.م' : '$10 / 500 EGP'}
                </span>
              </div>
            </motion.div>
          </div>
        </section>

        {/* POWER & COMPATIBILITY (Taqqa `pow`) */}
        <section className="band-light" id="power" aria-labelledby="power-heading">
          <div className="shell power-layout">
            <div className="section-head" style={{ marginBottom: 0 }}>
              <h2 id="power-heading">{t.power.title}</h2>
              <p>{t.power.desc}</p>
            </div>

            <div className="compat-stack">
              <div>
                <span className="compat-group-label">{t.power.readyFor}</span>
                <div className="platform-pills">
                  <span className="platform-pill">
                    <ClaudeIcon size={20} />
                    <span>Claude</span>
                  </span>
                  <span className="platform-pill">
                    <CodexIcon size={20} />
                    <span>Codex</span>
                  </span>
                  <span className="platform-pill">
                    <AntigravityIcon size={20} />
                    <span>Antigravity</span>
                  </span>
                  <span className="platform-pill">
                    <CursorIcon size={20} />
                    <span>Cursor</span>
                  </span>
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
            <div className="section-head">
              <h2 id="why-heading">{t.why.title}</h2>
              <p>{t.why.subtitle}</p>
            </div>

            <div className="why-list">
              {t.why.rows.map((row) => (
                <div key={row.oldWay} className="why-row">
                  <span className="why-old">{row.oldWay}</span>
                  <span className="why-new">{row.newWay}</span>
                </div>
              ))}
            </div>

            <div className="why-bottom-note">
              <KhatwaStepMark size={22} />
              <span>{t.why.bottomNote}</span>
            </div>
          </div>
        </section>

        {/* PROOF STRIP (Khatwa Cobalt Surface) */}
        <section className="band-cobalt" id="proof" aria-labelledby="proof-heading">
          <div className="shell">
            <div className="section-head" style={{ marginBottom: 0 }}>
              <h2 id="proof-heading">{t.proof.title}</h2>
            </div>

            <div className="proof-grid">
              {t.proof.items.map((item) => (
                <div key={item.value} className="proof-item">
                  <div className="proof-value tabular">{item.value}</div>
                  <p className="proof-label">{item.label}</p>
                </div>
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
              {t.steps.items.map((step) => (
                <li key={step.num} className="step-card">
                  <span className="step-num tabular">{step.num}</span>
                  <h3>{step.title}</h3>
                  <p>{step.desc}</p>
                </li>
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
                <article key={item.title} className="deliverable-item">
                  <span className="deliverable-icon">{DELIVERABLE_ICONS[idx]}</span>
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.desc}</p>
                  </div>
                </article>
              ))}
            </div>

            {/* Khatwa Agency Custom Services Banner */}
            <div className="services-banner" id="services">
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
            </div>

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
                            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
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

      {/* Mobile Dual-Payment Sticky Dock (Appears cleanly after scrolling past Hero) */}
      {showMobileDock && (
        <div className="mobile-pay-dock" role="region" aria-label={t.nav.payment}>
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
        </div>
      )}
    </>
  );
};

export default App;
