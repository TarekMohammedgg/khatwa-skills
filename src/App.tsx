import React, { Suspense, lazy, memo, useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { COPY } from './config/copy';
import { SITE_CONFIG } from './config/site';
import { SKILLS_CATALOG, type SkillItem } from './config/skills';
import { SkillsShowcase } from './components/SkillsShowcase';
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
  DownloadFileIcon,
  InstaPayLogo,
  VodafoneCashLogo,
  WhatsAppIcon,
} from './components/Icons';

const AdminPage = lazy(() => import('./components/AdminPage'));

const AI_TOOLS = [
  { name: 'Claude', note: 'Desktop & Code', Icon: ClaudeIcon },
  { name: 'Codex', note: 'CLI & Agent', Icon: CodexIcon },
  { name: 'Antigravity', note: 'Skills Native', Icon: AntigravityIcon },
  { name: 'Cursor', note: 'Rules & IDE', Icon: CursorIcon },
];

const HeroRotatingWord: React.FC = memo(() => {
  const [wordIndex, setWordIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setWordIndex((prev) => (prev + 1) % COPY.hero.rotatingWords.length);
    }, 2600);
    return () => window.clearInterval(id);
  }, []);

  const rotatingWord = COPY.hero.rotatingWords[wordIndex];

  return (
    <span className="hero-rotating-slot">
      <AnimatePresence mode="wait">
        <motion.span
          key={rotatingWord}
          className="hero-rotating-word"
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -10, opacity: 0 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          {rotatingWord}
        </motion.span>
      </AnimatePresence>
    </span>
  );
});
HeroRotatingWord.displayName = 'HeroRotatingWord';

export const App: React.FC = () => {
  const isAdminRoute =
    typeof window !== 'undefined' &&
    (window.location.pathname === '/admin' || window.location.pathname.startsWith('/admin/'));

  const [skills, setSkills] = useState<SkillItem[]>(SKILLS_CATALOG);
  const [copied, setCopied] = useState(false);
  const [openFaq, setOpenFaq] = useState<number>(0);
  const [selectedService, setSelectedService] = useState<string>(COPY.services.list[0]);

  useEffect(() => {
    if (isAdminRoute) return;
    let active = true;
    fetch('/api/skills')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { ok?: boolean; skills?: SkillItem[] } | null) => {
        if (active && data?.ok && Array.isArray(data.skills) && data.skills.length > 0) {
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
          const merged = apiSkills.sort(
            (a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99)
          );
          setSkills(merged);
        }
      })
      .catch(() => {
        // Keep static SKILLS_CATALOG fallback silently
      });
    return () => {
      active = false;
    };
  }, [isAdminRoute]);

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

  const scrollToOffer = useCallback(() => {
    const el = document.getElementById('offer');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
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

  return (
    <MotionConfig reducedMotion="user">
      <div className="page-shell">
        <a href="#main-content" className="skip-link">
          {COPY.skipLink}
        </a>

        {/* Offer banner */}
        <div className="offer-banner" role="region" aria-label="عرض الباقة">
          <div className="container offer-banner-inner">
            <p className="offer-banner-text">
              <strong>عرض الـ 3 مهارات:</strong> الـ 3 مع بعض بـ500 بدل 750 ج.م — وفّر
              250 جنيه، أو مهارتين بـ400، أو واحدة بـ250.
            </p>
            <a href="#offer" className="offer-banner-cta">
              <span>اطلب دلوقتي</span>
              <ArrowIcon size={14} />
            </a>
          </div>
        </div>

        {/* Minimal Floating 21st.dev Pill Navbar */}
        <header className="site-header">
          <div className="container">
            <nav className="nav-pill" aria-label="التنقل الرئيسي">
              <a href="#top" className="brand-link" aria-label={SITE_CONFIG.brandName}>
                <img
                  src="/brand/brand-wordmark-light.png"
                  alt={SITE_CONFIG.brandName}
                  className="brand-wordmark"
                  width={118}
                  height={44}
                />
              </a>

              <ul className="nav-links">
                <li>
                  <a href="#why-not-tool">ليه مش أداة</a>
                </li>
                <li>
                  <a href="#skills">{COPY.nav.skills}</a>
                </li>
                <li>
                  <a href="#why">الفرق</a>
                </li>
                <li>
                  <a href="#steps">إزاي بتشتغل</a>
                </li>
                <li>
                  <a href="#faq">{COPY.nav.faq}</a>
                </li>
              </ul>

              <a href="#offer" className="nav-cta-btn">
                <span>اطلبها — من 250 ج.م</span>
                <ArrowIcon size={15} />
              </a>
            </nav>
          </div>
        </header>

        <main id="main-content">
          {/* SECTION 1: Demo-First 21st.dev Hero */}
          <section id="top" className="hero-section">
            <div className="hero-grid-bg" aria-hidden="true" />
            <div className="container hero-inner">
              <div className="hero-header-stack">
                <h1 id="hero-heading" className="hero-heading">
                  <span className="hero-heading-line1">
                    <span className="hero-nowrap">مش بنبيعك أداة…</span>{' '}
                    <span className="hero-nowrap">بنديك طريقة شغل</span>
                  </span>
                  <span className="hero-heading-row2">
                    <span>{COPY.hero.line3Prefix}</span>{' '}
                    <HeroRotatingWord />
                  </span>
                </h1>

                <p className="hero-subtitle">{COPY.hero.subtitle}</p>

                <div className="hero-cta-row">
                  <a href="#steps" className="btn-primary hero-primary-btn">
                    <span>{COPY.hero.primaryPayBtn}</span>
                    <ArrowIcon size={17} />
                  </a>
                  <a
                    href={SITE_CONFIG.buildWhatsappOrderUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary"
                  >
                    <WhatsAppIcon size={20} variant="official" />
                    <span>{COPY.hero.whatsappBtn}</span>
                  </a>
                </div>

                {/* Official Vodafone Cash + InstaPay Inline Trust Strip */}
                <div className="hero-payment-strip" aria-label="طرق الدفع المتاحة في مصر">
                  <span className="strip-label">الدفع المباشر في مصر:</span>
                  <div className="strip-logos">
                    <span className="strip-brand-item">
                      <VodafoneCashLogo size={22} />
                      <span>فودافون كاش</span>
                    </span>
                    <span className="strip-sep" aria-hidden="true" />
                    <span className="strip-brand-item">
                      <InstaPayLogo height={17} />
                    </span>
                  </div>
                  <span className="strip-note">استلام فوري على واتساب</span>
                </div>

                {/* Big offer panel: the deal, impossible to miss */}
                <div className="hero-offer-panel" role="region" aria-label="عرض الـ 3 مهارات">
                  <span className="hero-offer-badge">خبرة مونتاج، مش Skill وبس</span>
                  <h2 className="hero-offer-title">
                    إخباري، وايت مينيمال، موشن كولاج، وكولاج ورقي —
                    اختار أي 3 طرق شغل جاهزة تطلّعلك ريل كامل للنشر
                  </h2>
                  <div className="hero-offer-price-row">
                    <span className="hero-offer-price">
                      500<small> ج.م</small>
                    </span>
                    <span className="hero-offer-was">بدل 750 ج.م</span>
                    <span className="hero-offer-save">وفّر 250 جنيه</span>
                  </div>
                  <p className="hero-offer-single">
                    وعايز واحدة أو اتنين؟ مهارة بـ250 ج.م · مهارتين بـ400 ج.م — شراء مرة واحدة للمهارة، والأدوات اللي بتشتغل عليها ليها خططها المستقلة.
                  </p>
                  <a href="#offer" className="hero-offer-cta">
                    <span>اطلب الـ 3 مهارات دلوقتي</span>
                    <ArrowIcon size={17} />
                  </a>
                  <ul className="hero-offer-trust">
                    <li>
                      <CheckIcon size={15} />
                      <span>ادفع فودافون كاش أو إنستا باي من موبايلك</span>
                    </li>
                    <li>
                      <CheckIcon size={15} />
                      <span>ابعت الإيصال واستلم الملف على واتساب في ساعتها</span>
                    </li>
                    <li>
                      <CheckIcon size={15} />
                      <span>الفيديوهات اللي تحت ريلز حقيقية طالعة من شغل المهارات، شوفها قبل ما تدفع</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 1.5: Why We Are Not a Tool */}
          <section id="why-not-tool" className="section-block section-manifesto">
            <div className="container">
              <div className="manifesto-card">
                <div className="manifesto-head">
                  <span className="manifesto-eyebrow">الفرق الحقيقي</span>
                  <h2>{COPY.notATool.title}</h2>
                </div>
                <ol className="manifesto-points">
                  {COPY.notATool.lines.map((line, index) => (
                    <li key={line} className="manifesto-point">
                      <span className="manifesto-num" aria-hidden="true">
                        0{index + 1}
                      </span>
                      <p>{line}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </section>

          {/* SECTION 2: Competitor-Inspired Skills Library (ui.sh + skills.sh) */}
          <SkillsShowcase skills={skills} onSelectOffer={scrollToOffer} />

          {/* SECTION 2: 21st.dev Asymmetric 4-Cell Bento Grid */}
          <section id="why" className="section-block">
            <div className="container">
              <div className="section-head">
                <h2>{COPY.power.title}</h2>
                <p>{COPY.power.desc}</p>
              </div>

              <ul className="bento-grid">
                {/* Cell 1 (Wide 7 cols): Compatible AI Tools */}
                <li className="bento-cell bento-wide bento-light">
                  <div className="bento-cell-head">
                    <h3>{COPY.power.readyFor} أشهر أدوات الذكاء الاصطناعي</h3>
                    <p>
                      بتحمّل ملف <code className="inline-code">.skill</code> وتحطه في الأداة اللي شغال عليها (زي{' '}
                      <bdi dir="ltr">Claude</bdi> أو <bdi dir="ltr">Codex</bdi> أو <bdi dir="ltr">Antigravity</bdi> أو{' '}
                      <bdi dir="ltr">Cursor</bdi>) — المهارة بتشتغل جواها ومش بديل عن حسابك فيها.
                    </p>
                  </div>
                  <div className="tools-inline-grid">
                    {AI_TOOLS.map(({ name, note, Icon }) => (
                      <div key={name} className="tool-chip">
                        <span className="tool-chip-icon" aria-hidden="true">
                          <Icon size={18} />
                        </span>
                        <div className="tool-chip-text">
                          <strong>{name}</strong>
                          <span>{note}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </li>

                {/* Cell 2 (5 cols — Deep Khatwa Navy Anchor): One-Time Price & ROI */}
                <li className="bento-cell bento-narrow bento-navy">
                  <div className="bento-metric-top">
                    <span className="bento-metric-label">شراء مرة واحدة للمهارة</span>
                    <div className="bento-metric-figure">
                      <span>500</span>
                      <small>ج.م</small>
                    </div>
                    <span className="bento-metric-compare">الـ 3 مهارات مع بعض بدل 750 ج.م · مهارتين بـ 400 · مهارة بـ 250</span>
                  </div>
                  <p className="bento-metric-foot">{COPY.why.bottomNote}</p>
                </li>

                {/* Cell 3 (5 cols — Tinted Porcelain): Growing Skill Manifest */}
                <li className="bento-cell bento-narrow bento-tint">
                  <div className="bento-cell-head">
                    <h3>تحديثات المهارات اللي بتشتريها ببلاش</h3>
                    <p>أي تحسين أو تحديث ينزل على المهارات اللي اشتريتها بيوصلك مجاناً من غير ما تدفع تاني.</p>
                  </div>
                  <div className="manifest-list">
                    {skills.slice(0, 4).map((skill) => (
                      <div key={skill.id} className="manifest-row">
                        <span className="manifest-file">
                          <DownloadFileIcon size={15} />
                          <code dir="ltr">{skill.fileName}</code>
                        </span>
                        <span
                          className={`manifest-pill ${
                            skill.status === 'available' ? 'is-ready' : 'is-soon'
                          }`}
                        >
                          {skill.status === 'available' ? 'جاهزة' : 'قريب'}
                        </span>
                      </div>
                    ))}
                  </div>
                </li>

                {/* Cell 4 (Wide 7 cols): Clean Hairline Before vs After */}
                <li className="bento-cell bento-wide bento-light">
                  <div className="bento-cell-head">
                    <h3>{COPY.why.title}</h3>
                    <p>{COPY.why.subtitle}</p>
                  </div>
                  <div className="compare-rows">
                    {COPY.why.rows.slice(0, 3).map((row) => (
                      <div key={row.oldWay} className="compare-row">
                        <span className="compare-old">{row.oldWay}</span>
                        <span className="compare-new">
                          <CheckIcon size={15} className="tick-icon" />
                          <span>{row.newWay}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                  <p className="compare-links-row">
                    <span>{COPY.why.compareLinksNote}</span>{' '}
                    <a href="#skills" className="compare-link-accent">
                      شوف فيديوهات الشغل الحقيقي في المكتبة فوق
                    </a>
                    {' · '}
                    <a href="/videos/akhbari-style-demo.mp4" target="_blank" rel="noopener noreferrer" className="compare-link-item">
                      فيديو الإخباري
                    </a>
                    {' · '}
                    <a href="/videos/motion-collage-style-demo.mp4" target="_blank" rel="noopener noreferrer" className="compare-link-item">
                      فيديو الموشن كولاج
                    </a>
                    {' · '}
                    <a href="/videos/paper-cut-reels-demo.mp4" target="_blank" rel="noopener noreferrer" className="compare-link-item">
                      فيديو الكولاج الورقي
                    </a>
                  </p>
                </li>
              </ul>
            </div>
          </section>

          {/* SECTION 3: Minimal Horizontal 4-Step Flow */}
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

          {/* SECTION 4: Unified 21st.dev Direct Egypt Checkout */}
          <OfferPaymentSection copied={copied} onCopyPhone={handleCopyPhone} />

          {/* SECTION 5: Minimal Hairline FAQ Accordion */}
          <section id="faq" className="section-block">
            <div className="container container-narrow">
              <div className="section-head">
                <h2>{COPY.faq.title}</h2>
              </div>

              <div className="faq-list">
                {COPY.faq.items.map((item, idx) => {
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
              <div className="footer-pay-logos">
                <VodafoneCashLogo size={20} />
                <InstaPayLogo height={15} />
              </div>
              <span>{COPY.footer.rights}</span>
            </div>
          </div>
        </footer>

        {/* Mobile Sticky Quick Action Bar */}
        <div className="mobile-sticky-bar" aria-label="إجراء سريع للدفع">
          <div className="mobile-sticky-price">
            <strong>من 250 ج.م</strong>
            <span>كاش أو إنستا باي</span>
          </div>
          <div className="mobile-sticky-actions">
            <button
              type="button"
              onClick={handleCopyPhone}
              className="mobile-copy-btn"
              aria-label="انسخ رقم التحويل"
            >
              {copied ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
              <span>{copied ? 'اتنسخ' : 'الرقم'}</span>
            </button>
            <a
              href={SITE_CONFIG.buildWhatsappOrderUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="mobile-wa-btn"
            >
              <WhatsAppIcon size={17} variant="white" />
              <span>واتساب</span>
            </a>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
};

export default App;
