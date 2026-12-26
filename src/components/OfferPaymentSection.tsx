import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { COPY } from '../config/copy';
import { SITE_CONFIG } from '../config/site';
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

export const OfferPaymentSection: React.FC<OfferPaymentSectionProps> = ({
  copied,
  onCopyPhone,
}) => {
  const [method, setMethod] = useState<DirectMethod>('vodafone');
  const isVodafone = method === 'vodafone';
  const activeCopy = isVodafone ? COPY.offer.vodafoneCard : COPY.offer.instapayCard;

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
                <span className="checkout-price-was">بدل 950 ج.م</span>
              </div>
              <p className="checkout-price-meta">
                دفع مرة واحدة · بدون اشتراك شهري · تحديثات الباقة ببلاش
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

                <p className="transfer-footnote">{activeCopy.note}</p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
};
