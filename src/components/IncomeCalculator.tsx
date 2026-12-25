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
    <section className="story-sec" id="income" aria-labelledby="calc-heading">
      <div className="wrap inc-wrap">
        <h2 className="display-h2" id="calc-heading">
          {t.title}
        </h2>

        <motion.div
          key={monthlyEgp}
          className="inc-figure tabular"
          initial={{ scale: 0.94 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 360, damping: 22 }}
        >
          {monthlyEgp.toLocaleString('en-US')} {locale === 'ar' ? 'ج.م' : 'EGP'}
        </motion.div>

        <div className="inc-period">{t.monthlyResultLabel}</div>
        <div className="inc-usd tabular">
          {t.usdApproxPrefix} <span className="ltr-inline">${approxUsd.toLocaleString('en-US')}</span>
        </div>

        <div className="inc-sliders">
          <div className="inc-field">
            <div className="inc-field-head">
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
              className="khatwa-slider"
            />
          </div>

          <div className="inc-field">
            <div className="inc-field-head">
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
              className="khatwa-slider"
            />
          </div>
        </div>

        <p className="inc-note">{t.disclaimer}</p>
      </div>
    </section>
  );
};
