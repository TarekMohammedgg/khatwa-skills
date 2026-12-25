import React from 'react';
import { motion } from 'motion/react';
import { COPY } from '../config/copy';
import { SITE_CONFIG, type Locale } from '../config/site';
import {
  CheckIcon,
  CopyIcon,
  GumroadIcon,
  InstaPayIcon,
  VodafoneCashIcon,
  WhatsAppIcon,
} from './Icons';

interface OfferPaymentSectionProps {
  locale: Locale;
  copied: boolean;
  onCopyPhone: () => void;
}

export const OfferPaymentSection: React.FC<OfferPaymentSectionProps> = ({
  locale,
  copied,
  onCopyPhone,
}) => {
  const t = COPY[locale].offer;
  const whatsappUrl = SITE_CONFIG.buildWhatsappOrderUrl(undefined, locale);

  return (
    <section className="band-dark" id="payment" aria-labelledby="offer-heading">
      <div className="shell">
        <motion.div
          className="section-head"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        >
          <h2 id="offer-heading">{t.title}</h2>
          <p>{t.subtitle}</p>
        </motion.div>

        <ul className="offer-perks-strip">
          {t.perks.map((perk) => (
            <li key={perk}>
              <CheckIcon size={18} />
              <span>{perk}</span>
            </li>
          ))}
        </ul>

        <div className="payment-cards-grid">
          {/* Card 1: International Payment via Gumroad ($10) */}
          <motion.article
            className="pay-card pay-card-gumroad"
            initial={{ opacity: 0, y: 26 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            whileHover={{ y: -4 }}
          >
            <div>
              <div className="pay-card-top">
                <span className="pay-brand-badges">
                  <GumroadIcon size={28} />
                </span>
                <span className="pay-channel-tag">{t.gumroadCard.badge}</span>
              </div>

              <h3>{t.gumroadCard.title}</h3>

              <div className="pay-price-row">
                <span className="pay-price-main tabular ltr-inline">{t.gumroadCard.price}</span>
                <span className="pay-price-old tabular ltr-inline">{t.gumroadCard.compareAt}</span>
              </div>

              <p className="pay-card-desc">{t.gumroadCard.desc}</p>
            </div>

            <div className="pay-card-footer">
              <a
                href={SITE_CONFIG.gumroadUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-local"
              >
                <GumroadIcon size={22} />
                <span className="tabular">{t.gumroadCard.cta}</span>
              </a>
              <p className="pay-card-note">{t.gumroadCard.note}</p>
            </div>
          </motion.article>

          {/* Card 2: Egypt Local Payment via Vodafone Cash / InstaPay (500 EGP) */}
          <motion.article
            className="pay-card pay-card-local"
            initial={{ opacity: 0, y: 26 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            whileHover={{ y: -4 }}
          >
            <div>
              <div className="pay-card-top">
                <span className="pay-brand-badges">
                  <VodafoneCashIcon size={28} />
                  <InstaPayIcon size={28} />
                </span>
                <span className="pay-channel-tag">{t.localCard.badge}</span>
              </div>

              <h3>{t.localCard.title}</h3>

              <div className="pay-price-row">
                <span className="pay-price-main tabular">{t.localCard.price}</span>
                <span className="pay-price-old tabular">{t.localCard.compareAt}</span>
              </div>

              <p className="pay-card-desc">{t.localCard.desc}</p>
            </div>

            <div className="transfer-number-box">
              <div className="transfer-number-meta">
                <span>{t.localCard.numberLabel}</span>
                <strong className="tabular ltr-inline">{SITE_CONFIG.paymentPhoneDisplay}</strong>
              </div>
              <motion.button
                type="button"
                className="copy-pill"
                data-copied={copied ? 'true' : 'false'}
                whileTap={{ scale: 0.94 }}
                onClick={onCopyPhone}
              >
                {copied ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
                <span>{copied ? t.localCard.copiedCta : t.localCard.copyCta}</span>
              </motion.button>
            </div>

            <div className="pay-card-footer">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-whatsapp"
              >
                <WhatsAppIcon size={21} />
                <span>{t.localCard.whatsappCta}</span>
              </a>
              <p className="pay-card-note">{t.localCard.note}</p>
            </div>
          </motion.article>
        </div>
      </div>
    </section>
  );
};
