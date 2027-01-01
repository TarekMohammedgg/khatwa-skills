import React, { useMemo, useState } from 'react';
import type { LivePricingConfig } from '../config/site';
import type { SkillItem } from '../config/skills';
import {
  ADVISOR_CADENCES,
  ADVISOR_GOALS,
  ADVISOR_VIDEO_TYPES,
  recommendSkillBundle,
  type AdvisorCadence,
  type AdvisorGoal,
  type AdvisorVideoType,
} from '../lib/bundleAdvisor';
import { ArrowIcon, CheckIcon, PlayIcon, WhatsAppIcon } from './Icons';

interface BundleAdvisorProps {
  skills: SkillItem[];
  livePricing: LivePricingConfig;
  checkoutEnabled?: boolean;
  onApplyBundle: (skillIds: string[]) => void;
  onPreviewSkill: (skill: SkillItem) => void;
}

type AdvisorStep = 1 | 2 | 3 | 4;

export const BundleAdvisor: React.FC<BundleAdvisorProps> = ({
  skills,
  livePricing,
  checkoutEnabled = false,
  onApplyBundle,
  onPreviewSkill,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState<AdvisorStep>(1);
  const [selectedTypes, setSelectedTypes] = useState<AdvisorVideoType[]>([]);
  const [customDescription, setCustomDescription] = useState('');
  const [goal, setGoal] = useState<AdvisorGoal | null>(null);
  const [cadence, setCadence] = useState<AdvisorCadence | null>(null);

  const availableSkillsCount = useMemo(
    () => skills.filter((s) => s.status === 'available').length,
    [skills]
  );

  const canProceedStep1 =
    selectedTypes.length > 0 || customDescription.trim().length >= 2;

  const toggleVideoType = (id: AdvisorVideoType) => {
    setSelectedTypes((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const step1SummaryText = useMemo(() => {
    const labels = selectedTypes
      .map((id) => ADVISOR_VIDEO_TYPES.find((opt) => opt.id === id)?.label)
      .filter((v): v is string => Boolean(v));
    const typed = customDescription.trim();
    if (labels.length > 0 && typed) {
      return `${labels.join(' + ')} — «${typed}»`;
    }
    if (labels.length > 0) return labels.join(' + ');
    return typed;
  }, [selectedTypes, customDescription]);

  const goalLabel = useMemo(
    () => ADVISOR_GOALS.find((g) => g.id === goal)?.label ?? '',
    [goal]
  );

  const cadenceLabel = useMemo(
    () => ADVISOR_CADENCES.find((c) => c.id === cadence)?.label ?? '',
    [cadence]
  );

  const recommendation = useMemo(() => {
    if (step !== 4 || !goal || !cadence) return null;
    return recommendSkillBundle(
      {
        videoTypes: selectedTypes,
        customDescription,
        goal,
        cadence,
      },
      skills,
      livePricing
    );
  }, [step, selectedTypes, customDescription, goal, cadence, skills, livePricing]);

  const handleRestart = () => {
    setStep(1);
    setSelectedTypes([]);
    setCustomDescription('');
    setGoal(null);
    setCadence(null);
  };

  if (availableSkillsCount === 0) return null;

  return (
    <div
      id="bundle-advisor"
      className="bundle-advisor"
      role="region"
      aria-label="مساعد اختيار الباقة المناسبة لفيديوهاتك"
    >
      <div className="bundle-advisor-head">
        <div className="bundle-advisor-head-copy">
          <h3>محتار تختار أنهي مهارة؟</h3>
          <p>جاوب على 3 أسئلة ونرشّحلك باقة تناسب فيديوهاتك.</p>
        </div>

        <button
          type="button"
          className="bundle-advisor-toggle"
          aria-expanded={isOpen}
          onClick={() => setIsOpen((prev) => !prev)}
        >
          {isOpen ? 'إخفاء الأسئلة' : 'ساعدني أختار'}
        </button>
      </div>

      {isOpen && (
        <div className="bundle-advisor-body">
          {/* Progress indicator */}
          <div className="advisor-steps-bar" aria-label="تقدم الاستشارة">
            {[1, 2, 3].map((idx) => {
              const done = step > idx;
              const current = step === idx;
              return (
                <span
                  key={idx}
                  className={`advisor-step-dot ${done ? 'is-done' : ''} ${current ? 'is-current' : ''}`}
                >
                  {done ? <CheckIcon size={12} /> : idx}
                </span>
              );
            })}
            <span className="advisor-step-caption">
              {step === 1 && 'الخطوة 1 من 3: نوع فيديوهاتك'}
              {step === 2 && 'الخطوة 2 من 3: هدفك الأساسي'}
              {step === 3 && 'الخطوة 3 من 3: معدل النشر والتنوع'}
              {step === 4 && 'الباقة المرشّحة ليك بالأسعار المحدّثة'}
            </span>
          </div>

          {/* Conversational transcript of previous answers */}
          <div className="advisor-chat-thread">
            {step >= 2 && step1SummaryText && (
              <div className="advisor-turn-pair">
                <div className="advisor-bubble is-bot">
                  إيه نوع الفيديوهات اللي بتعملها أو ناوي تبدأ بيها؟
                </div>
                <div className="advisor-bubble is-user">{step1SummaryText}</div>
              </div>
            )}

            {step >= 3 && goalLabel && (
              <div className="advisor-turn-pair">
                <div className="advisor-bubble is-bot">هدفك الأساسي من الفيديوهات إيه؟</div>
                <div className="advisor-bubble is-user">{goalLabel}</div>
              </div>
            )}

            {step === 4 && cadenceLabel && (
              <div className="advisor-turn-pair">
                <div className="advisor-bubble is-bot">بتنزّل كام فيديو في الأسبوع تقريباً؟</div>
                <div className="advisor-bubble is-user">{cadenceLabel}</div>
              </div>
            )}

            {/* STEP 1: Video types + free-text description */}
            {step === 1 && (
              <div className="advisor-active-prompt">
                <div className="advisor-bubble is-bot">
                  أهلاً بيك! بتعمل فيديوهات إيه بالظبط؟ اختار نوع أو أكتر — أو اكتب لنا فكرة فيديوهاتك بكلمتين:
                </div>

                <div className="advisor-chip-grid" role="group" aria-label="أنواع الفيديوهات">
                  {ADVISOR_VIDEO_TYPES.map((opt) => {
                    const active = selectedTypes.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleVideoType(opt.id)}
                        className={`advisor-choice-chip ${active ? 'is-selected' : ''}`}
                      >
                        <span className="advisor-choice-title">
                          {active && <CheckIcon size={14} />}
                          <span>{opt.label}</span>
                        </span>
                        <span className="advisor-choice-hint">{opt.hint}</span>
                      </button>
                    );
                  })}
                </div>

                <form
                  className="advisor-step1-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (canProceedStep1) setStep(2);
                  }}
                >
                  <input
                    type="text"
                    value={customDescription}
                    onChange={(e) => setCustomDescription(e.target.value)}
                    placeholder="أو اكتب نوع فيديوهاتك هنا (مثال: أخبار كورة وشرح تطبيقات أو إعلانات متجر ملابس...)"
                    aria-label="اوصف نوع فيديوهاتك"
                    className="advisor-text-input"
                  />
                  <button
                    type="submit"
                    disabled={!canProceedStep1}
                    className="btn-primary btn-sm advisor-next-btn"
                  >
                    <span>كمّل النقاش</span>
                    <ArrowIcon size={14} />
                  </button>
                </form>
              </div>
            )}

            {/* STEP 2: Goal */}
            {step === 2 && (
              <div className="advisor-active-prompt">
                <div className="advisor-bubble is-bot">
                  حلو جداً! هدفك الأساسي من الفيديوهات دي إيه؟
                </div>
                <div className="advisor-choice-list">
                  {ADVISOR_GOALS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setGoal(opt.id);
                        setStep(3);
                      }}
                      className="advisor-choice-chip"
                    >
                      <span className="advisor-choice-title">{opt.label}</span>
                      <span className="advisor-choice-hint">{opt.hint}</span>
                    </button>
                  ))}
                </div>
                <div className="advisor-nav-row">
                  <button
                    type="button"
                    className="advisor-back-link"
                    onClick={() => setStep(1)}
                  >
                    ← تعديل نوع الفيديوهات
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: Cadence */}
            {step === 3 && (
              <div className="advisor-active-prompt">
                <div className="advisor-bubble is-bot">
                  آخر سؤال عشان أرشّحلك أنسب باقة بسعرها المحدّث: بتنزّل كام فيديو في الأسبوع تقريباً؟
                </div>
                <div className="advisor-choice-list">
                  {ADVISOR_CADENCES.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setCadence(opt.id);
                        setStep(4);
                      }}
                      className="advisor-choice-chip"
                    >
                      <span className="advisor-choice-title">{opt.label}</span>
                      <span className="advisor-choice-hint">{opt.hint}</span>
                    </button>
                  ))}
                </div>
                <div className="advisor-nav-row">
                  <button
                    type="button"
                    className="advisor-back-link"
                    onClick={() => setStep(2)}
                  >
                    ← رجوع للسؤال السابق
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: Tailored Recommendation + Latest Updated Pricing */}
            {step === 4 && recommendation && (
              <div className="advisor-result-wrap">
                <div className="advisor-bubble is-bot is-result-summary">
                  {recommendation.assistantSummary}
                </div>

                {/* Recommended skills with tailored reasons & live video preview */}
                <ul className="advisor-rec-skills">
                  {recommendation.recommendedSkills.map((entry, idx) => (
                    <li key={entry.skill.id} className="advisor-rec-skill-card">
                      <div className="advisor-rec-skill-main">
                        <div className="advisor-rec-skill-head">
                          <span className="advisor-rec-rank">#{idx + 1}</span>
                          <strong>{entry.skill.title}</strong>
                          <span
                            className={`advisor-match-pill ${
                              entry.isPrimaryMatch ? 'is-direct' : 'is-complement'
                            }`}
                          >
                            {entry.isPrimaryMatch ? 'تطابق مباشر' : 'تكمّل الباقة'}
                          </span>
                        </div>
                        <p>{entry.reason}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onPreviewSkill(entry.skill)}
                        className="btn-secondary btn-sm advisor-preview-btn"
                      >
                        <PlayIcon size={13} />
                        <span>شوف مثال</span>
                      </button>
                    </li>
                  ))}
                </ul>

                {/* Primary Recommended Bundle Offer Box */}
                <div className="advisor-bundle-box">
                  <div className="advisor-bundle-box-top">
                    <div>
                      <div className="advisor-bundle-title-row">
                        <strong>{recommendation.primaryBundle.title}</strong>
                        {recommendation.primaryBundle.badge && (
                          <span className="advisor-bundle-badge">
                            {recommendation.primaryBundle.badge}
                          </span>
                        )}
                      </div>
                      <p className="advisor-bundle-names">
                        {recommendation.primaryBundle.skillNames.join(' + ')}
                      </p>
                    </div>

                    <div className="advisor-bundle-price">
                      <div className="advisor-bundle-price-now">
                        {recommendation.primaryBundle.pricing.totalEgp}
                        <small> ج.م</small>
                      </div>
                      {recommendation.primaryBundle.pricing.savingsEgp > 0 && (
                        <div className="advisor-bundle-price-meta">
                          <span className="advisor-price-was">
                            بدل {recommendation.primaryBundle.pricing.singlesTotalEgp} ج.م
                          </span>
                          <span className="advisor-price-save">
                            وفّر {recommendation.primaryBundle.pricing.savingsEgp} ج.م
                          </span>
                        </div>
                      )}
                      {recommendation.primaryBundle.pricing.perSkillEgp &&
                        recommendation.primaryBundle.tierCount > 1 && (
                          <span className="advisor-price-unit">
                            ({recommendation.primaryBundle.pricing.perSkillEgp} ج.م للمهارة)
                          </span>
                        )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onApplyBundle(recommendation.primaryBundle.skillIds)}
                    className="btn-primary advisor-apply-primary-btn"
                  >
                    <span>
                      اعتمد {recommendation.primaryBundle.title} واطلبها الآن (
                      {recommendation.primaryBundle.pricing.totalEgp} ج.م)
                    </span>
                    <ArrowIcon size={16} />
                  </button>

                  {/* Transparent alternative bundle tiers with latest prices */}
                  {recommendation.alternatives.length > 0 && (
                    <div className="advisor-alt-row">
                      <span className="advisor-alt-label">أو اختار حجم باقة تاني بنفس الترشيح:</span>
                      <div className="advisor-alt-btns">
                        {recommendation.alternatives.map((alt) => (
                          <button
                            key={alt.tierCount}
                            type="button"
                            onClick={() => onApplyBundle(alt.skillIds)}
                            className="advisor-alt-btn"
                          >
                            <strong>
                              {alt.title} — {alt.pricing.totalEgp} ج.م
                            </strong>
                            <span>
                              {alt.skillNames.join(' + ')}
                              {alt.pricing.savingsEgp > 0
                                ? ` · وفّر ${alt.pricing.savingsEgp} ج.م`
                                : ''}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="advisor-result-foot">
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="advisor-back-link"
                  >
                    ↺ غيّر إجاباتك وابدأ من جديد
                  </button>
                  {!checkoutEnabled && (
                    <a
                      href={recommendation.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="advisor-wa-link"
                    >
                      <WhatsAppIcon size={15} variant="official" />
                      <span>ناقشنا على واتساب بالترشيح ده</span>
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
