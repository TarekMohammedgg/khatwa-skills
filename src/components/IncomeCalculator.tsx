import React, { useState } from 'react';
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
    <div className="calc-panel" aria-labelledby="calc-heading">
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
        <div className="calc-output-figure tabular">
          {monthlyEgp.toLocaleString('en-US')} {locale === 'ar' ? 'ج.م' : 'EGP'}
        </div>
        <div className="calc-output-sub tabular">
          {t.usdApproxPrefix} <span className="ltr-inline">${approxUsd.toLocaleString('en-US')}</span>
        </div>
        <p className="calc-disclaimer">{t.disclaimer}</p>
      </div>
    </div>
  );
};
