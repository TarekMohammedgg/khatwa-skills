import React, { useState } from 'react';
import { motion } from 'motion/react';
import { COPY } from '../config/copy';
import type { Locale } from '../config/site';

interface IncomeCalculatorProps {
  locale: Locale;
}

export const IncomeCalculator: React.FC<IncomeCalculatorProps> = ({ locale }) => {
  const t = COPY[locale].calculator;
  const [projectsPerMonth, setProjectsPerMonth] = useState<number>(4);
  const [pricePerProjectEgp, setPricePerProjectEgp] = useState<number>(2000);

  const monthlyEgp = projectsPerMonth * pricePerProjectEgp;
  const approxUsd = Math.round(monthlyEgp / 50);

  return (
    <motion.div
      className="calc-panel"
      aria-labelledby="calc-heading"
      initial={{ opacity: 1, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="calc-controls">
        <div>
          <h2 id="calc-heading" style={{ fontSize: 'clamp(1.9rem, 3.2vw, 2.75rem)' }}>
            {t.title}
          </h2>
          <p style={{ marginTop: 10, color: 'var(--ink-muted-dark)' }}>{t.subtitle}</p>
        </div>

        <div className="calc-slider-group">
          <div className="calc-slider-head">
            <label htmlFor="calc-projects">{t.projectsLabel}</label>
            <strong className="tabular">{projectsPerMonth}</strong>
          </div>
          <input
            id="calc-projects"
            type="range"
            min={1}
            max={15}
            step={1}
            value={projectsPerMonth}
            onChange={(e) => setProjectsPerMonth(Number(e.target.value))}
            className="calc-range"
          />
        </div>

        <div className="calc-slider-group">
          <div className="calc-slider-head">
            <label htmlFor="calc-price">{t.priceLabel}</label>
            <strong className="tabular">
              {pricePerProjectEgp.toLocaleString('en-US')} {locale === 'ar' ? 'ج.م' : 'EGP'}
            </strong>
          </div>
          <input
            id="calc-price"
            type="range"
            min={500}
            max={8000}
            step={250}
            value={pricePerProjectEgp}
            onChange={(e) => setPricePerProjectEgp(Number(e.target.value))}
            className="calc-range"
          />
        </div>
      </div>

      <div className="calc-output">
        <span className="calc-output-label">{t.monthlyResultLabel}</span>
        <motion.div
          key={monthlyEgp}
          className="calc-output-figure tabular"
          initial={{ scale: 0.96, opacity: 0.75 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 360, damping: 24 }}
        >
          {monthlyEgp.toLocaleString('en-US')} {locale === 'ar' ? 'ج.م' : 'EGP'}
        </motion.div>
        <div className="calc-output-sub tabular">
          {t.usdApproxPrefix} <span className="ltr-inline">${approxUsd.toLocaleString('en-US')}</span>
        </div>
        <p className="calc-disclaimer">{t.disclaimer}</p>
      </div>
    </motion.div>
  );
};
