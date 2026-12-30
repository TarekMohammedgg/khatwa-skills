import React, { memo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { COPY } from '../config/copy';
import { SITE_CONFIG } from '../config/site';
import { compressReceiptImage } from '../lib/imageUpload';
import {
  CheckIcon,
  CopyIcon,
  InstaPayLogo,
  VodafoneCashLogo,
  WhatsAppIcon,
} from './Icons';

type DirectMethod = 'vodafone' | 'instapay';

interface OfferPaymentSectionProps {
  copied: boolean;
  onCopyPhone: () => void;
}

export const OfferPaymentSection: React.FC<OfferPaymentSectionProps> = memo(({
  copied,
  onCopyPhone,
}) => {
  const [method, setMethod] = useState<DirectMethod>('vodafone');
  const [showReceiptForm, setShowReceiptForm] = useState(false);
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [transferRef, setTransferRef] = useState('');
  const [bundleAmount, setBundleAmount] = useState(500);
  const [receiptBase64, setReceiptBase64] = useState<string | null>(null);
  const [receiptMime, setReceiptMime] = useState<string | null>(null);
  const [receiptFileName, setReceiptFileName] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedPhone, setSubmittedPhone] = useState<string | null>(null);

  const isVodafone = method === 'vodafone';
  const activeCopy = isVodafone ? COPY.offer.vodafoneCard : COPY.offer.instapayCard;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setReceiptBase64(null);
      setReceiptMime(null);
      setReceiptFileName(null);
      return;
    }
    setSubmitError(null);
    try {
      const compressed = await compressReceiptImage(file);
      setReceiptBase64(compressed.base64);
      setReceiptMime(compressed.mime);
      setReceiptFileName(file.name);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'تعذّر قراءة الصورة.');
    }
  };

  const handleSubmitReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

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
          amountEgp: bundleAmount,
          receiptBase64,
          receiptMime,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        phone?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setSubmitError(data.error || 'تعذّر إرسال الإيصال — ابعته على واتساب وهنفعّلك فوراً.');
        return;
      }

      setSubmittedPhone(data.phone || buyerPhone);
      setBuyerName('');
      setBuyerPhone('');
      setTransferRef('');
      setReceiptBase64(null);
      setReceiptMime(null);
      setReceiptFileName(null);
    } catch {
      setSubmitError('مفيش اتصال بالسيرفر حالياً — ابعت الإيصال على واتساب وهنفعّلك فوراً.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="offer" className="section-block">
      <div className="container">
        <div className="section-head">
          <h2>{COPY.offer.title}</h2>
          <p>{COPY.offer.subtitle}</p>
        </div>

        {/* Single Unified 21st.dev Split Checkout Surface */}
        <div className="checkout-surface">
          {/* Right Column: Offer & Perks */}
          <div className="checkout-summary">
            <div className="checkout-price-block">
              <div className="checkout-price-line">
                <span className="checkout-price-now">500</span>
                <span className="checkout-price-currency">ج.م</span>
                <span className="checkout-price-was">750 ج.م</span>
                <span className="checkout-price-save">وفّر 250 ج.م</span>
              </div>
              <p className="checkout-price-meta">
                مهارة بـ 250 ج.م · مهارتين بـ 400 ج.م · الـ 3 مهارات بـ 500 ج.م · دفع مرة واحدة · بدون اشتراك شهري
              </p>
            </div>

            <ul className="checkout-perks-list">
              {COPY.offer.perks.map((perk) => (
                <li key={perk}>
                  <span className="perk-check-dot" aria-hidden="true">
                    <CheckIcon size={13} />
                  </span>
                  <span>{perk}</span>
                </li>
              ))}
            </ul>

            <div className="checkout-guarantee">
              الدفع مباشر من موبايلك بفودافون كاش أو إنستا باي — من غير بوابات دفع ولا كروت بنكية معقدة.
            </div>
          </div>

          {/* Left Column: Direct Egyptian Transfer Panel */}
          <div className="checkout-transfer">
            {/* 21st.dev Segmented Toggle with Official Brand Logos */}
            <div className="method-switch" role="tablist" aria-label="طريقة التحويل">
              <button
                type="button"
                role="tab"
                aria-selected={isVodafone}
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
                role="tab"
                aria-selected={!isVodafone}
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
                <div className="transfer-brand-row">
                  {isVodafone ? (
                    <div className="transfer-brand-lockup">
                      <VodafoneCashLogo size={32} />
                      <div>
                        <strong>فودافون كاش</strong>
                        <span>تحويل فوري من المحفظة</span>
                      </div>
                    </div>
                  ) : (
                    <div className="transfer-brand-lockup">
                      <InstaPayLogo height={24} />
                      <span className="transfer-brand-sub">تحويل بنكي فوري في ثواني</span>
                    </div>
                  )}
                </div>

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
                  href={SITE_CONFIG.buildWhatsappOrderUrl(undefined, method)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-whatsapp-full"
                >
                  <WhatsAppIcon size={19} variant="white" />
                  <span>{activeCopy.whatsappCta}</span>
                </a>

                {/* Optional Direct On-Site Receipt Upload */}
                <div className="receipt-upload-section">
                  <button
                    type="button"
                    onClick={() => {
                      setShowReceiptForm((prev) => !prev);
                      setSubmitError(null);
                    }}
                    className="receipt-toggle-btn"
                  >
                    {showReceiptForm ? 'إخفاء نموذج رفع الإيصال' : 'أو ارفع إيصال التحويل هنا مباشرة (الاسم + الرقم + السكرين)'}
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
                        {submittedPhone ? (
                          <div className="receipt-success-box" role="status">
                            <strong>تم استلام إيصال التحويل بنجاح</strong>
                            <p>
                              بنراجع التحويل لرقم <code dir="ltr">{submittedPhone}</code> وهنبعتلك كود التفعيل على واتساب خلال دقايق.
                            </p>
                            <button
                              type="button"
                              onClick={() => setSubmittedPhone(null)}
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

                            <select
                              value={bundleAmount}
                              onChange={(e) => setBundleAmount(Number(e.target.value))}
                              aria-label="الباقة اللي حوّلت تمنها"
                              className="verify-input"
                            >
                              <option value={250}>مهارة واحدة — 250 ج.م</option>
                              <option value={400}>مهارتين — 400 ج.م</option>
                              <option value={500}>الـ 3 مهارات مع بعض — 500 ج.م (وفّر 250)</option>
                            </select>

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
                                  : 'ارفع صورة سكرين شوت التحويل (JPG / PNG)'}
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleFileChange}
                                className="sr-only-input"
                              />
                            </label>

                            {submitError && <p className="verify-error-text">{submitError}</p>}

                            <button
                              type="submit"
                              disabled={submitting}
                              className="btn-primary btn-sm"
                            >
                              {submitting ? 'جاري رفع الإيصال...' : 'إرسال الإيصال لتفعيل الحساب'}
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
          </div>
        </div>
      </div>
    </section>
  );
});

OfferPaymentSection.displayName = 'OfferPaymentSection';
