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
    <section className="offer-drenched" id="payment" aria-labelledby="offer-heading">
      <div className="offer-inner">
        <h2 className="display-h2" id="offer-heading">
          {t.title}
        </h2>
        <p className="lead-p" style={{ color: 'var(--sky-soft)' }}>
          {t.subtitle}
        </p>

        <ul className="offer-perks">
          {t.perks.map((perk) => (
            <li key={perk}>
              <CheckIcon size={18} />
              <span>{perk}</span>
            </li>
          ))}
        </ul>

        <div className="offer-channels">
          {/* Direct International Checkout — Gumroad ($10) */}
          <article className="channel-panel channel-gumroad">
            <div>
              <div className="channel-top">
                <GumroadIcon size={30} />
                <span className="channel-badge">{t.gumroadCard.badge}</span>
              </div>

              <h3>{t.gumroadCard.title}</h3>

              <div className="channel-price">
                <strong className="tabular ltr-inline">{t.gumroadCard.price}</strong>
                <s className="tabular ltr-inline">{t.gumroadCard.compareAt}</s>
              </div>

              <p className="channel-desc">{t.gumroadCard.desc}</p>
            </div>

            <div className="channel-foot">
              <a
                href={SITE_CONFIG.gumroadUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-ink btn-sheen"
              >
                <GumroadIcon size={22} />
                <span className="tabular">{t.gumroadCard.cta}</span>
              </a>
              <p className="channel-note">{t.gumroadCard.note}</p>
            </div>
          </article>

          {/* Direct Local Egypt Transfer — Vodafone Cash / InstaPay (500 EGP) */}
          <article className="channel-panel channel-local">
            <div>
              <div className="channel-top">
                <span className="payment-icon-pair">
                  <VodafoneCashIcon size={28} />
                  <InstaPayIcon size={28} />
                </span>
                <span className="channel-badge">{t.localCard.badge}</span>
              </div>

              <h3>{t.localCard.title}</h3>

              <div className="channel-price">
                <strong className="tabular">{t.localCard.price}</strong>
                <s className="tabular">{t.localCard.compareAt}</s>
              </div>

              <p className="channel-desc">{t.localCard.desc}</p>
            </div>

            <div className="transfer-box">
              <div className="transfer-meta">
                <span>{t.localCard.numberLabel}</span>
                <strong className="tabular ltr-inline">{SITE_CONFIG.paymentPhoneDisplay}</strong>
              </div>
              <motion.button
                type="button"
                className="copy-chip"
                data-copied={copied ? 'true' : 'false'}
                whileTap={{ scale: 0.94 }}
                onClick={onCopyPhone}
              >
                {copied ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
                <span>{copied ? t.localCard.copiedCta : t.localCard.copyCta}</span>
              </motion.button>
            </div>

            <div className="channel-foot">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-whatsapp btn-sheen"
              >
                <WhatsAppIcon size={21} />
                <span>{t.localCard.whatsappCta}</span>
              </a>
              <p className="channel-note">{t.localCard.note}</p>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};
