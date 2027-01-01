import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PROVIDER_GUIDES, type ProviderId } from '../config/providerGuides';
import type { SkillItem } from '../config/skills';
import {
  fetchCheckoutStatus,
  type CheckoutOrderStatus,
  type CheckoutStatusResponse,
  type SavedCheckoutOrder,
} from '../lib/checkout';
import {
  AntigravityIcon,
  ArrowIcon,
  CheckIcon,
  ChevronDownIcon,
  ClaudeIcon,
  CodexIcon,
  CopyIcon,
  DownloadFileIcon,
} from './Icons';

const MAX_POLL_ATTEMPTS = 15;
const POLL_INTERVAL_MS = 3000;

interface CheckoutStatusSectionProps {
  orderId: string;
  savedOrder: SavedCheckoutOrder | null;
  skills: SkillItem[];
  onStatusObserved: (orderId: string, status: CheckoutOrderStatus) => void;
  onClose: () => void;
  onRetryCheckout: (skillIds?: string[]) => void;
  onGoToCodeRecovery: () => void;
}

function renderProviderIcon(id: ProviderId) {
  if (id === 'claude') return <ClaudeIcon size={15} />;
  if (id === 'antigravity') return <AntigravityIcon size={15} />;
  return <CodexIcon size={15} />;
}

export const CheckoutStatusSection: React.FC<CheckoutStatusSectionProps> = ({
  orderId,
  savedOrder,
  skills,
  onStatusObserved,
  onClose,
  onRetryCheckout,
  onGoToCodeRecovery,
}) => {
  const [loading, setLoading] = useState<boolean>(Boolean(savedOrder));
  const [statusData, setStatusData] = useState<CheckoutStatusResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pollAttempts, setPollAttempts] = useState<number>(0);
  const [pollExhausted, setPollExhausted] = useState<boolean>(false);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [guideOpen, setGuideOpen] = useState<boolean>(false);
  const [activeProvider, setActiveProvider] = useState<ProviderId>('claude');

  const sectionRef = useRef<HTMLElement>(null);
  const pollTimerRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const runSeqRef = useRef<number>(0);
  const onStatusObservedRef = useRef(onStatusObserved);

  useEffect(() => {
    onStatusObservedRef.current = onStatusObserved;
  }, [onStatusObserved]);

  const skillById = useMemo(
    () => new Map(skills.map((skill) => [skill.id, skill])),
    [skills]
  );

  const savedSkillNames = useMemo(() => {
    if (!savedOrder?.skillIds?.length) return [];
    return savedOrder.skillIds.map((id) => {
      const skill = skillById.get(id);
      return skill?.shortTitle || skill?.title || id;
    });
  }, [savedOrder, skillById]);

  const clearPendingPoll = useCallback(() => {
    if (pollTimerRef.current !== null) {
      window.clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  }, []);

  const runCheck = useCallback(
    async (attemptNumber: number, seq: number) => {
      if (!savedOrder?.claim) return;

      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      setErrorMsg(null);
      setPollAttempts(attemptNumber);

      const result = await fetchCheckoutStatus(orderId, savedOrder.claim, controller.signal);

      if (seq !== runSeqRef.current || controller.signal.aborted) {
        return;
      }

      setLoading(false);

      if (!result.ok) {
        if (result.error) {
          setErrorMsg(result.error);
        }
        return;
      }

      setStatusData(result.data);
      onStatusObservedRef.current(orderId, result.data.status);

      if (result.data.status === 'pending') {
        if (attemptNumber < MAX_POLL_ATTEMPTS) {
          setPollExhausted(false);
          pollTimerRef.current = window.setTimeout(() => {
            void runCheck(attemptNumber + 1, seq);
          }, POLL_INTERVAL_MS);
        } else {
          setPollExhausted(true);
        }
      } else {
        setPollExhausted(false);
      }
    },
    [orderId, savedOrder?.claim]
  );

  useEffect(() => {
    clearPendingPoll();
    runSeqRef.current += 1;
    const currentSeq = runSeqRef.current;

    setStatusData(null);
    setErrorMsg(null);
    setPollAttempts(0);
    setPollExhausted(false);
    setCopiedCode(false);
    setGuideOpen(false);

    if (!savedOrder?.claim) {
      setLoading(false);
      return () => {
        clearPendingPoll();
      };
    }

    void runCheck(1, currentSeq);

    return () => {
      runSeqRef.current += 1;
      clearPendingPoll();
    };
  }, [orderId, savedOrder?.claim, clearPendingPoll, runCheck]);

  useEffect(() => {
    sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [orderId]);

  const handleManualRetry = () => {
    if (!savedOrder?.claim || loading) return;
    clearPendingPoll();
    runSeqRef.current += 1;
    const seq = runSeqRef.current;
    setPollExhausted(false);
    setErrorMsg(null);
    void runCheck(1, seq);
  };

  const handleCopyAccessCode = async (code: string) => {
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
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  const activeGuide =
    PROVIDER_GUIDES.find((item) => item.id === activeProvider) ?? PROVIDER_GUIDES[0];

  const currentStatus = statusData?.status;

  return (
    <section
      ref={sectionRef}
      id="checkout-status"
      className="checkout-status-section"
      aria-label="حالة الدفع وتحميل الملفات"
    >
      <div className="container container-narrow">
        <div className="checkout-status-card" role="status" aria-live="polite">
          <div className="checkout-status-top">
            <div className="checkout-status-order-meta">
              <span className="checkout-status-order-label">رقم الطلب:</span>
              <code dir="ltr" className="checkout-status-order-id">
                #{orderId}
              </code>
              {!savedOrder ? (
                <span className="manifest-pill is-soon">تعذّر الربط التلقائي</span>
              ) : currentStatus === 'approved' ? (
                <span className="manifest-pill is-ready">تم تأكيد الدفع</span>
              ) : currentStatus === 'failed' ? (
                <span className="manifest-pill is-rejected">لم يكتمل الدفع</span>
              ) : (
                <span className="manifest-pill is-soon">
                  {loading ? 'جاري التحقق...' : 'قيد التأكيد'}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="checkout-status-close-link"
            >
              العودة للموقع
            </button>
          </div>

          {savedOrder && (savedSkillNames.length > 0 || savedOrder.amountEgp > 0) && (
            <div className="checkout-status-summary-bar">
              {savedSkillNames.length > 0 && (
                <span>
                  الباقة: <strong>{savedSkillNames.join('، ')}</strong>
                </span>
              )}
              {savedOrder.amountEgp > 0 && (
                <span className="checkout-status-amount">{savedOrder.amountEgp} ج.م</span>
              )}
            </div>
          )}

          {/* Case 1: Missing claim in localStorage (different browser/device or cleared storage) */}
          {!savedOrder ? (
            <div className="checkout-status-body">
              <h2>مش لاقيين بيانات متابعة الطلب ده على المتصفح الحالي</h2>
              <p>
                عشان نحمي روابط تحميل ملفاتك، المتابعة التلقائية بتشتغل من نفس المتصفح اللي بدأت
                منه الدفع. لو فتحت الرابط من متصفح أو جهاز تاني، ارجع لنفس المتصفح أو استخدم كود
                الاسترجاع لو معاك.
              </p>
              <div className="checkout-status-actions">
                <button
                  type="button"
                  onClick={onGoToCodeRecovery}
                  className="btn-primary btn-sm"
                >
                  <span>معايا كود الاسترجاع</span>
                  <ArrowIcon size={15} />
                </button>
                <button type="button" onClick={onClose} className="btn-secondary btn-sm">
                  العودة لصفحة المهارات
                </button>
              </div>
            </div>
          ) : currentStatus === 'approved' ? (
            /* Case 2: Approved — direct .skill downloads + optional recovery code + collapsed guide */
            <div className="checkout-status-body">
              <div className="checkout-status-head-ok">
                <span className="checkout-status-ok-icon" aria-hidden="true">
                  <CheckIcon size={18} />
                </span>
                <div>
                  <h2>تم الدفع بنجاح</h2>
                  <p>
                    حمّل ملفات طلبك واحتفظ بكود الاسترجاع عشان تقدر تفتحها من جهاز تاني.
                  </p>
                </div>
              </div>

              {statusData && statusData.files.length > 0 ? (
                <ul className="checkout-files-list" aria-label="ملفات المهارات الجاهزة للتحميل">
                  {statusData.files.map((file) => {
                    const matchedSkill = skillById.get(file.skillId);
                    const displayTitle = matchedSkill?.title || matchedSkill?.shortTitle || file.fileName;
                    const buttonName = matchedSkill?.shortTitle || file.fileName;
                    return (
                      <li key={`${file.skillId}-${file.fileName}`} className="checkout-file-row">
                        <div className="checkout-file-info">
                          <strong>{displayTitle}</strong>
                          <code dir="ltr" className="checkout-file-name">
                            {file.fileName}
                          </code>
                        </div>
                        <a
                          href={file.downloadUrl}
                          download={file.fileName}
                          className="btn-primary btn-sm checkout-file-dl-btn"
                        >
                          <DownloadFileIcon size={15} />
                          <span>تحميل {buttonName}</span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="checkout-status-notice">
                  <p>
                    تم تأكيد الدفع وجاري تجهيز روابط الملفات — اضغط «تحديث الروابط» بعد لحظة.
                  </p>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleManualRetry}
                    className="btn-secondary btn-sm"
                  >
                    {loading ? 'جاري التحديث...' : 'تحديث الروابط'}
                  </button>
                </div>
              )}

              {statusData?.accessCode && (
                <div className="checkout-recovery-code-box">
                  <div className="checkout-recovery-code-copy">
                    <strong>كود استرجاع الطلب</strong>
                    <p>
                      استخدم الكود ده مع رقم الموبايل في «مشترياتي». كل طلب ليه كود خاص بيه.
                    </p>
                  </div>
                  <div className="checkout-recovery-code-row">
                    <code dir="ltr" className="checkout-recovery-code-value">
                      {statusData.accessCode}
                    </code>
                    <button
                      type="button"
                      onClick={() => void handleCopyAccessCode(statusData.accessCode!)}
                      className={`copy-number-btn checkout-copy-code-btn ${copiedCode ? 'is-copied' : ''}`}
                    >
                      <span className="copy-btn-inner">
                        {copiedCode ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
                        <span>{copiedCode ? 'اتنسخ' : 'نسخ الكود'}</span>
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {/* Collapsed Provider Instructions */}
              <div className={`checkout-guide-collapsible ${guideOpen ? 'is-open' : ''}`}>
                <button
                  type="button"
                  aria-expanded={guideOpen}
                  onClick={() => setGuideOpen((prev) => !prev)}
                  className="checkout-guide-toggle"
                >
                  <span>
                    طريقة إضافة ملفات <code className="inline-code">.skill</code> لأداتك (Claude /
                    Codex / Antigravity)
                  </span>
                  <ChevronDownIcon size={18} className="checkout-guide-chevron" />
                </button>

                {guideOpen && (
                  <div className="checkout-guide-content">
                    <div
                      className="provider-tabs"
                      role="tablist"
                      aria-label="اختار أداة الذكاء الاصطناعي"
                    >
                      {PROVIDER_GUIDES.map((item) => {
                        const isActive = item.id === activeProvider;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            onClick={() => setActiveProvider(item.id)}
                            className={`provider-tab-btn ${isActive ? 'is-active' : ''}`}
                          >
                            {renderProviderIcon(item.id)}
                            <bdi dir="ltr">{item.label}</bdi>
                          </button>
                        );
                      })}
                    </div>

                    <div className="provider-guide-panel" role="tabpanel">
                      <span className="provider-guide-sub">{activeGuide.subtitle}</span>
                      <ol className="provider-guide-steps">
                        {activeGuide.steps.map((step, idx) => (
                          <li key={`${activeGuide.id}-${idx}`}>
                            <span className="provider-step-num" aria-hidden="true">
                              {idx + 1}
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                      <p className="provider-guide-note">{activeGuide.runtimeSummary}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : currentStatus === 'failed' ? (
            /* Case 3: Failed payment */
            <div className="checkout-status-body">
              <h2>عملية الدفع ما اكتملتش</h2>
              <p>
                العملية اترفضت أو اتلغت قبل التأكيد. تقدر تجرب الدفع تاني بنفس الباقة المختارة، أو
                تعيد التحقق لو الدفع لسه متأكد حالاً.
              </p>
              <div className="checkout-status-actions">
                <button
                  type="button"
                  onClick={() => onRetryCheckout(savedOrder.skillIds)}
                  className="btn-primary btn-sm"
                >
                  <span>جرّب الدفع تاني</span>
                  <ArrowIcon size={15} />
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleManualRetry}
                  className="btn-secondary btn-sm"
                >
                  {loading ? 'جاري التحقق...' : 'تحقق مرة تانية'}
                </button>
              </div>
            </div>
          ) : errorMsg ? (
            /* Case 4: Network / server error during status check */
            <div className="checkout-status-body">
              <h2>تعذّر تحديث حالة الطلب حالياً</h2>
              <p className="verify-error-text">{errorMsg}</p>
              <div className="checkout-status-actions">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleManualRetry}
                  className="btn-primary btn-sm"
                >
                  {loading ? 'جاري المحاولة...' : 'إعادة المحاولة'}
                </button>
                <button type="button" onClick={onClose} className="btn-secondary btn-sm">
                  العودة للموقع
                </button>
              </div>
            </div>
          ) : (
            /* Case 5: Pending / initial verification with bounded polling */
            <div className="checkout-status-body">
              <div className="checkout-pending-row">
                <span className="checkout-pending-dot" aria-hidden="true" />
                <h2>
                  {pollExhausted
                    ? 'التأكيد أخد وقت أطول شوية'
                    : 'مستنيين تأكيد Paymob'}
                </h2>
              </div>
              <p>
                {pollExhausted
                  ? 'لو المبلغ اتخصم، متدفعش مرة تانية. اضغط «تحقق الآن» بعد شوية أو ارجع لمتابعة الطلب من نفس المتصفح.'
                  : `خليك في الصفحة لحظات — بنحدّث الحالة تلقائياً وبمجرد التأكيد هتظهر زراير التحميل المباشر لملفات .skill هنا فوراً${
                      pollAttempts > 1 ? ` (محاولة ${pollAttempts} من ${MAX_POLL_ATTEMPTS})` : ''
                    }.`}
              </p>
              <div className="checkout-status-actions">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleManualRetry}
                  className={pollExhausted ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'}
                >
                  {loading ? 'جاري التحقق...' : 'تحقق الآن'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
