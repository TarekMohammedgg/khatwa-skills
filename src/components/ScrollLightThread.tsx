import React from 'react';
import { motion, useScroll, useSpring, useTransform } from 'motion/react';

/**
 * Full-page continuous luminous SVG light ribbon inspired by Taqqa Studio's
 * signature snaking motion thread — reimagined in Khatwa Agency's electric cobalt & sky glow.
 * Uses non-scaling-stroke so the ribbon stays bold and luminous on both 390px phones and 1440px desktops.
 */
export const ScrollLightThread: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 95,
    damping: 26,
    restDelta: 0.001,
  });
  // Keep a visible luminous lead from the hero down into the first story beat, then race with scroll
  const drawnLength = useTransform(smoothProgress, [0, 1], [0.14, 1]);

  const ribbonPath =
    'M 640 0 C 1020 220, 140 420, 300 680 C 480 940, 1080 1040, 920 1380 C 760 1720, 120 1820, 260 2180 C 420 2540, 1100 2640, 920 3020 C 740 3380, 140 3500, 340 3880 C 540 4240, 1000 4400, 640 4800';

  return (
    <div className="light-thread-layer" aria-hidden="true">
      <svg
        className="light-thread-svg"
        viewBox="0 0 1200 4800"
        preserveAspectRatio="none"
        fill="none"
      >
        <defs>
          <linearGradient id="khatwaRibbonGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#8ee2ff" stopOpacity="0.98" />
            <stop offset="30%" stopColor="#6fc8ff" stopOpacity="0.95" />
            <stop offset="65%" stopColor="#1e3df5" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#8ee2ff" stopOpacity="0.92" />
          </linearGradient>
          <filter id="khatwaRibbonGlow" x="-25%" y="-5%" width="150%" height="110%">
            <feGaussianBlur stdDeviation="10" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Soft ambient cobalt halo path across the full page */}
        <path
          d={ribbonPath}
          stroke="rgba(30, 61, 245, 0.24)"
          strokeWidth="18"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />

        {/* Subtle permanent sky guide trace */}
        <path
          d={ribbonPath}
          stroke="rgba(111, 200, 255, 0.26)"
          strokeWidth="2.5"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />

        {/* Scroll-drawn high-luminance beam */}
        <motion.path
          d={ribbonPath}
          stroke="url(#khatwaRibbonGrad)"
          strokeWidth="4.5"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          filter="url(#khatwaRibbonGlow)"
          style={{ pathLength: drawnLength }}
        />
      </svg>
    </div>
  );
};
