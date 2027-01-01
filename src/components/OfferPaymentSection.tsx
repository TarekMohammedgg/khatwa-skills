import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { COPY } from '../config/copy';
import {
  BUNDLE_SIZES,
  MAX_BUNDLE_SIZE,
  DEFAULT_LIVE_PRICING,
  getBundlePricingSummary,
  SITE_CONFIG,
  type LivePricingConfig,
} from '../config/site';
import type { SkillItem } from '../config/skills';
import type { BuyerAccessSession } from '../lib/access';
import {
  createGatewayCheckout,
  isValidEgyptPhone,
  normalizeEgyptPhone,
  saveCheckoutOrder,
  type SavedCheckoutOrder,
} from '../lib/checkout';
import { compressReceiptImage } from '../lib/imageUpload';
import type { PaymentStatusSnapshot, SavedTrackedRequest } from '../lib/tracking';
import {
  ArrowIcon,
  CheckIcon,
  CopyIcon,
  InstaPayLogo,
  LockIcon,
  VodafoneCashLogo,
  WhatsAppIcon,
} from './Icons';
import { PaymentTracker } from './PaymentTracker';

type DirectMethod = 'vodafone' | 'instapay';

interface OfferPaymentSectionProps {
  skills: SkillItem[];
  livePricing?: LivePricingConfig;
  checkoutEnabled: boolean | null;
  savedCheckoutOrders?: SavedCheckoutOrder[];
  onCheckoutOrderCreated?: (order: SavedCheckoutOrder) => void;
  onOpenCheckoutOrder?: (orderId: string) => void;
  selectedSkillIds: string[];
  onSelectedSkillIdsChange: (next: string[]) => void;
  buyerSession: BuyerAccessSession | null;
  copied: boolean;
  onCopyPhone: () => void;
  trackedRequests: SavedTrackedRequest[];
  trackedStatuses: Record<string, PaymentStatusSnapshot>;
  trackedErrors: Record<string, string>;
  trackingRefreshing: boolean;
  onRefreshTracking: () => void;
  onDismissTracking: (requestId: string) => void;
  onRequestSubmitted: (requestId: string) => void;
}

export const OfferPaymentSection: React.FC<OfferPaymentSectionProps> = memo(
  ({
    skills,
    livePricing = DEFAULT_LIVE_PRICING,
    checkoutEnabled,
    savedCheckoutOrders = [],
    onCheckoutOrderCreated,
    onOpenCheckoutOrder,
    selectedSkillIds,
    onSelectedSkillIdsChange,
    buyerSession,
    copied,
    onCopyPhone,
    trackedRequests,
    trackedStatuses,
    trackedErrors,
    trackingRefreshing,
    onRefreshTracking,
    onDismissTracking,
    onRequestSubmitted,
  }) => {
    const [method, setMethod] = useState<DirectMethod>('vodafone');
    const [showReceiptForm, setShowReceiptForm] = useState(false);
    const [buyerName, setBuyerName] = useState('');
    const [buyerPhone, setBuyerPhone] = useState('');
    const [transferRef, setTransferRef] = useState('');
    const [receiptBase64, setReceiptBase64] = useState<string | null>(null);
    const [receiptMime, setReceiptMime] = useState<string | null>(null);
    const [receiptFileName, setReceiptFileName] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [submittedInfo, setSubmittedInfo] = useState<{
      requestId: string | null;
      skills: string[];
      amountEgp: number;
    } | null>(null);

    const [gatewayName, setGatewayName] = useState('');
    const [gatewayPhone, setGatewayPhone] = useState('');
    const [gatewaySubmitting, setGatewaySubmitting] = useState(false);
    const [gatewayError, setGatewayError] = useState<string | null>(null);
    const gatewaySubmitLockRef = useRef<boolean>(false);

    const availableSkills = useMemo(() => skills.filter((s) => s.status === 'available'), [skills]);
    const ownedSet = useMemo(() => new Set(buyerSession?.ownedSkillIds ?? []), [buyerSession]);

    // Convenience pre-fill for returning buyers adding more skills
    useEffect(() => {
      if (!buyerSession) return;
      setBuyerPhone((prev) => prev || buyerSession.phone);
      setGatewayPhone((prev) => prev || buyerSession.phone);
      if (buyerSession.fullName) {
        setBuyerName((prev) => prev || buyerSession.fullName || '');
        setGatewayName((prev) => prev || buyerSession.fullName || '');
      }
    }, [buyerSession]);

    // Reset submit lock if user navigates back via browser bfcache from hosted gateway
    useEffect(() => {
      const onPageShow = (event: PageTransitionEvent) => {
        if (event.persisted) {
          gatewaySubmitLockRef.current = false;
          setGatewaySubmitting(false);
        }
      };
      window.addEventListener('pageshow', onPageShow);
      return () => window.removeEventListener('pageshow', onPageShow);
    }, []);

    const selectedSkills = useMemo(
      () => availableSkills.filter((s) => selectedSkillIds.includes(s.id)),
      [availableSkills, selectedSkillIds]
    );
    const selectedNames = useMemo(
      () => selectedSkills.map((s) => s.shortTitle || s.title),
      [selectedSkills]
    );

    const pricing = getBundlePricingSummary(selectedSkillIds.length, livePricing);
    const computedPrice = pricing.totalEgp;
    const isVodafone = method === 'vodafone';
    const activeCopy = isVodafone ? COPY.offer.vodafoneCard : COPY.offer.instapayCard;
    const unownedAvailableSkills = useMemo(
      () => availableSkills.filter((s) => !ownedSet.has(s.id)),
      [availableSkills, ownedSet]
    );
    const unownedAvailableCount = unownedAvailableSkills.length;
    const singlePriceEgp = livePricing.singleSkillPriceEgp;
    const bundle4PriceEgp = livePricing.bundles[MAX_BUNDLE_SIZE] ?? 500;
    const extraRemainder = pricing.count % MAX_BUNDLE_SIZE;
    const selectionHint = !unownedAvailableCount
      ? 'مفيش مهارات متاحة للإضافة حاليًا.'
      : pricing.count === 0
        ? `اختار أي عدد من المهارات: الواحدة بـ ${singlePriceEgp} ج.م، وباقة الـ ${MAX_BUNDLE_SIZE} بـ ${bundle4PriceEgp} ج.م.`
        : pricing.nextCount && unownedAvailableCount >= pricing.nextCount
          ? pricing.costToAddNextEgp !== null && pricing.costToAddNextEgp < 0
            ? `لو أضفت مهارة كمان هتوصل لباقة الـ ${pricing.nextCount} بـ ${pricing.nextTotalEgp} ج.م وتوفّر ${Math.abs(pricing.costToAddNextEgp)} ج.م!`
            : pricing.costToAddNextEgp === 0
              ? `تقدر تضيف ${pricing.nextCount - pricing.count === 2 ? 'مهارتين كمان' : `${pricing.nextCount - pricing.count} مهارات كمان`} وتاخد باقة الـ ${pricing.nextCount} بنفس السعر (${pricing.nextTotalEgp} ج.م)!`
              : `زوّد ${pricing.nextCount - pricing.count} مهارات بـ ${pricing.costToAddNextEgp} ج.م كمان بس وخد باقة الـ ${pricing.nextCount} (${pricing.nextTotalEgp} ج.م).`
          : pricing.count > MAX_BUNDLE_SIZE && extraRemainder > 0
            ? `شامل باقة الـ ${MAX_BUNDLE_SIZE} (${bundle4PriceEgp} ج.م) + ${extraRemainder === 1 ? 'مهارة إضافية' : `${extraRemainder} مهارات إضافية`} بسعر الواحدة (${singlePriceEgp} ج.م).`
            : pricing.savingsEgp > 0
              ? `ممتاز! واخد سعر باقة الـ ${MAX_BUNDLE_SIZE} مهارات.`
              : `كل مهارة بسعر الفردي (${singlePriceEgp} ج.م).`;

    const applyBundleTier = (targetCount: number) => {
      setSubmitError(null);
      setGatewayError(null);
      if (targetCount < 1 || unownedAvailableCount < targetCount) return;
      const validSelected = selectedSkillIds.filter(
        (id) => !ownedSet.has(id) && unownedAvailableSkills.some((s) => s.id === id)
      );
      if (validSelected.length === targetCount) return;
      if (validSelected.length > targetCount) {
        onSelectedSkillIdsChange(validSelected.slice(0, targetCount));
        return;
      }
      const next = [...validSelected];
      for (const skill of unownedAvailableSkills) {
        if (next.length >= targetCount) break;
        if (!next.includes(skill.id)) {
          next.push(skill.id);
        }
      }
      onSelectedSkillIdsChange(next);
    };

    const toggleSkill = (skillId: string) => {
      setSubmitError(null);
      setGatewayError(null);
      if (ownedSet.has(skillId)) return;
      if (selectedSkillIds.includes(skillId)) {
        onSelectedSkillIdsChange(selectedSkillIds.filter((id) => id !== skillId));
        return;
      }
      onSelectedSkillIdsChange([...selectedSkillIds, skillId]);
    };

    const handleGatewayCheckout = async (e: React.FormEvent) => {
      e.preventDefault();
      if (gatewaySubmitLockRef.current) return;

      setGatewayError(null);

      if (!computedPrice) {
        setGatewayError('اختار مهارة واحدة على الأقل.');
        return;
      }

      if (gatewayName.trim().split(/\s+/).length < 2) {
        setGatewayError('اكتب الاسم الأول واسم العائلة.');
        return;
      }
      const normalizedPhone = normalizeEgyptPhone(gatewayPhone);
      if (!isValidEgyptPhone(normalizedPhone)) {
        setGatewayError('ادخل رقم موبايل مصري صحيح (11 رقم يبدأ بـ 010 أو 011 أو 012 أو 015).');
        return;
      }

      gatewaySubmitLockRef.current = true;
      setGatewaySubmitting(true);

      const result = await createGatewayCheckout({
        fullName: gatewayName.trim(),
        phone: normalizedPhone,
        skillIds: selectedSkillIds,
        amountEgp: computedPrice,
      });

      if (!result.ok) {
        gatewaySubmitLockRef.current = false;
        setGatewaySubmitting(false);
        setGatewayError(result.error);
        return;
      }

      const savedOrder: SavedCheckoutOrder = {
        orderId: result.orderId,
        claim: result.claim,
        skillIds: [...selectedSkillIds],
        amountEgp: computedPrice,
        createdAt: new Date().toISOString(),
        lastStatus: 'pending',
      };

      // Persist secret claim locally keyed by orderId BEFORE leaving to Paymob hosted checkout
      const { persistedLocally } = saveCheckoutOrder(savedOrder);
      if (!persistedLocally) {
        gatewaySubmitLockRef.current = false;
        setGatewaySubmitting(false);
        setGatewayError(
          'فعّل تخزين بيانات الموقع في المتصفح عشان تقدر ترجع لطلبك وتحمّل ملفاتك بعد الدفع.'
        );
        return;
      }
      onCheckoutOrderCreated?.(savedOrder);

      // Keep submit lock active while navigating away to prevent duplicate checkout sessions
      window.location.assign(result.url);
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      setReceiptBase64(null);
      setReceiptMime(null);
      setReceiptFileName(null);
      if (!file) {
        return;
      }
      setSubmitError(null);
      try {
        const compressed = await compressReceiptImage(file);
        setReceiptBase64(compressed.base64);
        setReceiptMime(compressed.mime);
        setReceiptFileName(file.name);
      } catch (err) {
        e.target.value = '';
        setReceiptBase64(null);
        setReceiptMime(null);
        setReceiptFileName(null);
        setSubmitError(err instanceof Error ? err.message : 'تعذّر قراءة الصورة.');
      }
    };

    const handleSubmitReceipt = async (e: React.FormEvent) => {
      e.preventDefault();
      setSubmitError(null);

      if (!computedPrice) {
        setSubmitError('اختار مهارة واحدة على الأقل.');
        return;
      }
      if (!receiptBase64 || !receiptMime) {
        setSubmitError('ارفع صورة سكرين شوت التحويل الأول.');
        return;
      }

      setSubmitting(true);
      try {
        const res = await fetch('/api/submit-payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fullName: buyerName,
            phone: buyerPhone,
            paymentMethod: isVodafone ? 'vodafone_cash' : 'instapay',
            transferRef,
            skillIds: selectedSkillIds,
            amountEgp: computedPrice,
            receiptBase64,
            receiptMime,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          requestId?: string;
          amountEgp?: number;
          error?: string;
        };

        if (!res.ok || !data.ok) {
          setSubmitError(data.error || 'تعذّر إرسال الإيصال — ابعته على واتساب عشان نراجع التحويل.');
          return;
        }

        if (data.requestId) {
          onRequestSubmitted(data.requestId);
        }

        setSubmittedInfo({
          requestId: data.requestId || null,
          skills: selectedNames,
          amountEgp: data.amountEgp ?? computedPrice,
        });
        if (!buyerSession) {
          setBuyerName('');
          setBuyerPhone('');
        }
        setTransferRef('');
        setReceiptBase64(null);
        setReceiptMime(null);
        setReceiptFileName(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        onSelectedSkillIdsChange([]);
      } catch {
        setSubmitError('مفيش اتصال بالسيرفر حالياً — ابعت الإيصال على واتساب عشان نراجع التحويل.');
      } finally {
        setSubmitting(false);
      }
    };

    const latestSavedOrder = savedCheckoutOrders[0] ?? null;

    return (
      <section id="offer" className="section-block">
        <div className="container">
          <div className="section-head">
            <h2>{COPY.offer.title}</h2>
            <p>{COPY.offer.subtitle}</p>
          </div>
          <div className="checkout-surface">
            <div className="checkout-summary">
              <div className="order-heading">
                <h3>مهارات الباقة</h3>
                <span>{pricing.count} من {unownedAvailableCount}</span>
              </div>
              <div className="price-options" role="group" aria-label="اختيار سريع للباقة">
                {BUNDLE_SIZES.map((count) => {
                  const label = count === 1 ? 'مهارة واحدة' : `${count} مهارات`;
                  const tier = getBundlePricingSummary(count, livePricing);
                  return (
                    <button
                      key={label}
                      type="button"
                      disabled={
                        unownedAvailableCount < count ||
                        gatewaySubmitting ||
                        submitting ||
                        !tier.totalEgp
                      }
                      aria-pressed={pricing.count === count}
                      onClick={() => applyBundleTier(count)}
                    >
                      {label}
                      <strong>{tier.totalEgp} ج.م</strong>
                      <small>{tier.savingsEgp > 0 ? `وفّر ${tier.savingsEgp} ج.م` : 'سعر الفردي'}</small>
                    </button>
                  );
                })}
              </div>
              <div role="group" aria-label="اختيار المهارات">
                {availableSkills.map((skill) => {
                  const owned = ownedSet.has(skill.id);
                  const checked = selectedSkillIds.includes(skill.id);
                  return (
                    <label className="order-skill" key={skill.id}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSkill(skill.id)}
                        disabled={owned || gatewaySubmitting || submitting}
                      />
                      {skill.videoPoster && <img src={skill.videoPoster} alt="" />}
                      <span>{skill.title}</span>
                      {owned && <small>مشتراة</small>}
                      {checked && <CheckIcon />}
                    </label>
                  );
                })}
              </div>
              <p className="order-hint" role="status">{selectionHint}</p>
            </div>
            <div id="payment" className="checkout-transfer">
              <div className="order-receipt" aria-live="polite">
                <div className="order-heading">
                  <h3>ملخص الطلب</h3>
                  <span>دفع مرة واحدة</span>
                </div>
                <p>
                  {selectedNames.length ? selectedNames.join('، ') : 'اختار مهاراتك عشان يظهر الإجمالي.'}
                </p>
                {pricing.savingsEgp > 0 && (
                  <div className="order-saving">
                    <s>{pricing.singlesTotalEgp} ج.م</s> وفّرت {pricing.savingsEgp} ج.م
                  </div>
                )}
                <div className="order-total">
                  الإجمالي <strong>{computedPrice ? `${computedPrice} ج.م` : '—'}</strong>
                </div>
              </div>
              {checkoutEnabled === null ? (
                <p role="status">بنجهّز طرق الدفع…</p>
              ) : checkoutEnabled ? (
                <div className="checkout-gateway-panel">
                  <div className="order-heading">
                    <h3>بيانات الدفع</h3>
                    <span className="paymob-label">
                      <LockIcon /> Paymob
                    </span>
                  </div>
                  <form onSubmit={handleGatewayCheckout} className="checkout-gateway-form" noValidate>
                    <label className="checkout-gateway-field">
                      <span className="checkout-gateway-label">الاسم الأول واسم العائلة</span>
                      <input
                        required
                        autoComplete="name"
                        placeholder="أحمد حسن"
                        maxLength={100}
                        className="verify-input"
                        disabled={gatewaySubmitting}
                        value={gatewayName}
                        onChange={(e) => {
                          setGatewayName(e.target.value);
                          setGatewayError(null);
                        }}
                      />
                    </label>
                    <label className="checkout-gateway-field">
                      <span className="checkout-gateway-label">رقم الموبايل المصري</span>
                      <input
                        type="tel"
                        dir="ltr"
                        inputMode="tel"
                        autoComplete="tel"
                        required
                        disabled={gatewaySubmitting}
                        value={gatewayPhone}
                        onChange={(e) => {
                          setGatewayPhone(e.target.value);
                          if (gatewayError) setGatewayError(null);
                        }}
                        placeholder="010XXXXXXXX"
                        aria-label="رقم الموبايل المصري"
                        className="verify-input checkout-gateway-input"
                      />
                      <span className="checkout-gateway-hint">
                        هتستخدم الرقم ده مع كود الطلب لو احتجت تحمّل ملفاتك تاني.
                      </span>
                    </label>

                    {gatewayError && (
                      <p className="verify-error-text" role="alert">
                        {gatewayError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={gatewaySubmitting || selectedSkillIds.length < 1 || !computedPrice}
                      className="btn-primary checkout-gateway-submit"
                    >
                      <span>
                        {gatewaySubmitting ? (
                          'جاري التحويل لصفحة الدفع الآمنة...'
                        ) : computedPrice ? (
                          <>
                            كمّل على <bdi>Paymob</bdi> · <bdi>{computedPrice} ج.م</bdi>
                          </>
                        ) : (
                          'اختار مهاراتك الأول'
                        )}
                      </span>
                      {!gatewaySubmitting && <ArrowIcon size={17} />}
                    </button>
                  </form>

                  <p className="transfer-footnote">
                    هتختار طريقة الدفع على صفحة Paymob. بعد تأكيد الدفع هترجع هنا لتحميل ملفاتك مباشرة.
                  </p>

                  {latestSavedOrder && onOpenCheckoutOrder && (
                    <div className="checkout-inline-recovery">
                      <span>
                        دفعت قبل كده من المتصفح ده؟ <code dir="ltr">#{latestSavedOrder.orderId}</code>
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenCheckoutOrder(latestSavedOrder.orderId)}
                        className="checkout-inline-recovery-btn"
                      >
                        افتح حالة الطلب وتحميل الملفات
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <h3>طريقة التحويل</h3>
                  <div className="method-switch" role="group" aria-label="طريقة التحويل">
                    <button
                      type="button"
                      disabled={submitting}
                      aria-pressed={isVodafone}
                      onClick={() => setMethod('vodafone')}
                      className={`method-switch-btn ${isVodafone ? 'is-active' : ''}`}
                    >
                      {isVodafone && (
                        <motion.span
                          layoutId="paymentMethodPill"
                          className="method-switch-pill"
                          transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                        />
                      )}
                      <span className="method-switch-label">
                        <VodafoneCashLogo size={20} />
                        <span>فودافون كاش</span>
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={submitting}
                      aria-pressed={!isVodafone}
                      onClick={() => setMethod('instapay')}
                      className={`method-switch-btn ${!isVodafone ? 'is-active' : ''}`}
                    >
                      {!isVodafone && (
                        <motion.span
                          layoutId="paymentMethodPill"
                          className="method-switch-pill"
                          transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                        />
                      )}
                      <span className="method-switch-label">
                        <InstaPayLogo height={16} />
                      </span>
                    </button>
                  </div>

                  {/* Active Channel Details */}
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={method}
                      className="transfer-body"
                      initial={{ opacity: 0.7, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0.7, y: -5 }}
                      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <p className="transfer-instruction">{activeCopy.desc}</p>

                      {/* Transfer Number Row + Copy Button */}
                      <div className="transfer-number-row">
                        <div className="transfer-number-meta">
                          <span className="transfer-number-label">{activeCopy.numberLabel}</span>
                          <span className="transfer-number-digits" dir="ltr">
                            {SITE_CONFIG.paymentPhoneDisplay}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={onCopyPhone}
                          className={`copy-number-btn ${copied ? 'is-copied' : ''}`}
                          aria-live="polite"
                        >
                          <AnimatePresence mode="wait" initial={false}>
                            {copied ? (
                              <motion.span
                                key="copied"
                                className="copy-btn-inner"
                                initial={{ scale: 0.85, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.85, opacity: 0 }}
                                transition={{ duration: 0.14 }}
                              >
                                <CheckIcon size={16} />
                                <span>{activeCopy.copiedCta}</span>
                              </motion.span>
                            ) : (
                              <motion.span
                                key="copy"
                                className="copy-btn-inner"
                                initial={{ scale: 0.85, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.85, opacity: 0 }}
                                transition={{ duration: 0.14 }}
                              >
                                <CopyIcon size={16} />
                                <span>{activeCopy.copyCta}</span>
                              </motion.span>
                            )}
                          </AnimatePresence>
                        </button>
                      </div>

                      {/* Direct WhatsApp Receipt CTA */}
                      <a
                        href={SITE_CONFIG.buildWhatsappOrderUrl(
                          selectedNames.length > 0 ? selectedNames : undefined,
                          method,
                          computedPrice
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-whatsapp-full"
                      >
                        <WhatsAppIcon size={19} variant="white" />
                        <span>
                          {computedPrice
                            ? `ابعت إيصال ${computedPrice} ج.م على واتساب`
                            : 'استفسر عن الباقات على واتساب'}
                        </span>
                      </a>

                      {/* Direct On-Site Receipt Upload */}
                      <div className="receipt-upload-section">
                        <button
                          type="button"
                          onClick={() => {
                            setShowReceiptForm((prev) => !prev);
                            setSubmitError(null);
                          }}
                          className="receipt-toggle-btn"
                        >
                          {showReceiptForm ? 'إخفاء نموذج رفع الإيصال' : 'أو ارفع صورة الإيصال هنا'}
                        </button>

                        <AnimatePresence initial={false}>
                          {showReceiptForm && (
                            <motion.div
                              className="receipt-drawer"
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.18 }}
                            >
                              {submittedInfo ? (
                                <div className="receipt-success-box" role="status">
                                  <strong>تم استلام طلبك وإيصال التحويل — قيد المراجعة</strong>
                                  <p>
                                    المهارات: <strong>{submittedInfo.skills.join('، ')}</strong> (
                                    {submittedInfo.amountEgp} ج.م).
                                    {submittedInfo.requestId && (
                                      <>
                                        {' '}
                                        كود المتابعة:{' '}
                                        <code dir="ltr">
                                          #{submittedInfo.requestId.slice(0, 8).toUpperCase()}
                                        </code>
                                        .
                                      </>
                                    )}{' '}
                                    الإدارة هتراجع وصول التحويل الفعلي يدوياً قبل التفعيل، وهنبلغك على
                                    واتساب بعد التأكيد. تقدر تتابع الحالة من تحت.
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => setSubmittedInfo(null)}
                                    className="btn-secondary btn-sm"
                                  >
                                    إرسال إيصال آخر
                                  </button>
                                </div>
                              ) : (
                                <form onSubmit={handleSubmitReceipt} className="receipt-form">
                                  <div className="receipt-form-row">
                                    <input
                                      type="text"
                                      required
                                      value={buyerName}
                                      onChange={(e) => setBuyerName(e.target.value)}
                                      placeholder="اسمك"
                                      aria-label="اسمك"
                                      className="verify-input"
                                    />
                                    <input
                                      type="tel"
                                      dir="ltr"
                                      required
                                      value={buyerPhone}
                                      onChange={(e) => setBuyerPhone(e.target.value)}
                                      placeholder="رقم الواتساب (010...)"
                                      aria-label="رقم الواتساب"
                                      className="verify-input"
                                    />
                                  </div>

                                  <input
                                    type="text"
                                    dir="ltr"
                                    value={transferRef}
                                    onChange={(e) => setTransferRef(e.target.value)}
                                    placeholder="رقم العملية أو المرجع (اختياري)"
                                    aria-label="رقم العملية"
                                    className="verify-input"
                                  />

                                  <label className="receipt-file-drop">
                                    <span>
                                      {receiptFileName
                                        ? `تم اختيار السكرين: ${receiptFileName}`
                                        : 'ارفع صورة سكرين شوت التحويل (مطلوبة — JPG / PNG / WebP)'}
                                    </span>
                                    <input
                                      ref={fileInputRef}
                                      type="file"
                                      accept="image/*"
                                      onChange={handleFileChange}
                                      className="sr-only-input"
                                    />
                                  </label>

                                  {submitError && <p className="verify-error-text">{submitError}</p>}

                                  <button
                                    type="submit"
                                    disabled={submitting || !computedPrice}
                                    className="btn-primary btn-sm"
                                  >
                                    {submitting
                                      ? 'جاري رفع الإيصال...'
                                      : computedPrice
                                        ? `إرسال الطلب والإيصال (${computedPrice} ج.م)`
                                        : 'اختار مهاراتك الأول'}
                                  </button>
                                </form>
                              )}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      <p className="transfer-footnote">{activeCopy.note}</p>
                    </motion.div>
                  </AnimatePresence>
                </>
              )}
            </div>
          </div>

          {trackedRequests.length > 0 && (
            <PaymentTracker
              trackedRequests={trackedRequests}
              statusesById={trackedStatuses}
              errorsById={trackedErrors}
              refreshing={trackingRefreshing}
              onRefresh={onRefreshTracking}
              onDismiss={onDismissTracking}
              hasActiveSession={Boolean(buyerSession)}
            />
          )}
        </div>
      </section>
    );
  }
);

OfferPaymentSection.displayName = 'OfferPaymentSection';
