import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { SkillDemoVariant } from '../config/skills';

export interface SkillReelProps {
  variant: SkillDemoVariant;
  title: string;
  tagline: string;
  fileName: string;
  steps: [string, string, string];
}

/**
 * Live Remotion composition rendered directly inside the landing page via @remotion/player.
 * Pure Egyptian Arabic RTL showcase with spring-driven motion and Egypt payment preview.
 */
export const SkillReelComposition: React.FC<SkillReelProps> = ({
  variant,
  title,
  tagline,
  fileName,
  steps,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const activeStep = frame < 60 ? 0 : frame < 120 ? 1 : 2;
  const progressPct = interpolate(frame, [0, durationInFrames - 1], [6, 100], {
    extrapolateRight: 'clamp',
  });

  const wave = Math.sin((frame / fps) * 2.6);
  const pulseSpring = spring({
    frame: frame % 60,
    fps,
    config: { damping: 16, stiffness: 120 },
  });

  return (
    <AbsoluteFill
      style={{
        background: 'linear-gradient(135deg, #00072d 0%, #051650 54%, #0f2c82 100%)',
        color: '#f6f8ff',
        fontFamily: '"Thmanyah Sans", system-ui, sans-serif',
        direction: 'rtl',
        padding: 44,
        overflow: 'hidden',
        justifyContent: 'space-between',
      }}
    >
      {/* Subtle architectural glow */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background:
            'radial-gradient(circle at 18% 16%, rgba(111, 200, 255, 0.24), transparent 46%), radial-gradient(circle at 86% 84%, rgba(30, 61, 245, 0.34), transparent 50%)',
        }}
      />

      {/* Top Studio Bar */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            background: 'rgba(246, 248, 255, 0.09)',
            border: '1px solid rgba(111, 200, 255, 0.32)',
            borderRadius: 999,
            padding: '10px 20px',
            fontSize: 20,
            fontWeight: 700,
            color: '#eaf8ff',
          }}
        >
          <span
            style={{
              width: 11,
              height: 11,
              borderRadius: '50%',
              background: '#5eaf73',
              display: 'inline-block',
            }}
          />
          <span style={{ fontVariantNumeric: 'tabular-nums', direction: 'ltr' }}>{fileName}</span>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            fontSize: 19,
            fontWeight: 700,
            color: '#9edbff',
            fontVariantNumeric: 'tabular-nums',
            direction: 'ltr',
          }}
        >
          <span>30 FPS</span>
          <span style={{ opacity: 0.45 }}>•</span>
          <span>
            {String(frame + 1).padStart(3, '0')} / {durationInFrames}
          </span>
        </div>
      </div>

      {/* Center Stage Split: Copy + Variant-Specific Live Graphic */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'grid',
          gridTemplateColumns: '1.05fr 0.95fr',
          gap: 36,
          alignItems: 'center',
          flex: 1,
          marginBlock: 18,
        }}
      >
        {/* Copy Side */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
          }}
        >
          <div
            style={{
              fontFamily: '"Thmanyah Display", "Thmanyah Sans", serif',
              fontSize: 52,
              lineHeight: 1.18,
              fontWeight: 700,
              color: '#f6f8ff',
            }}
          >
            {title}
          </div>

          <div
            style={{
              fontSize: 24,
              lineHeight: 1.6,
              color: '#c4d6ff',
              maxWidth: 540,
            }}
          >
            {tagline}
          </div>

          {/* 3 Live Pipeline Step Pills */}
          <div style={{ display: 'flex', gap: 12, marginTop: 8, flexWrap: 'wrap' }}>
            {steps.map((label, idx) => {
              const isActive = idx === activeStep;
              const stepScale = isActive ? 1.04 : 0.98;
              return (
                <div
                  key={label}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '12px 18px',
                    borderRadius: 14,
                    background: isActive ? '#1e3df5' : 'rgba(246, 248, 255, 0.08)',
                    border: isActive
                      ? '1.5px solid #6fc8ff'
                      : '1px solid rgba(246, 248, 255, 0.16)',
                    color: isActive ? '#ffffff' : '#b7cbf8',
                    fontSize: 20,
                    fontWeight: 700,
                    transform: `scale(${stepScale})`,
                  }}
                >
                  <span
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 999,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: isActive ? '#6fc8ff' : 'rgba(246, 248, 255, 0.14)',
                      color: isActive ? '#00072d' : '#eaf8ff',
                      fontSize: 15,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {idx + 1}
                  </span>
                  <span>{label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Interactive Visual Canvas tailored to each skill variant */}
        <div
          style={{
            height: 390,
            borderRadius: 22,
            background: 'rgba(0, 7, 45, 0.76)',
            border: '1.5px solid rgba(111, 200, 255, 0.36)',
            padding: 26,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            transform: `scale(${interpolate(pulseSpring, [0, 1], [0.985, 1])})`,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {variant === 'motion-reel' && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 18, color: '#9edbff', fontWeight: 700 }}>
                  مسار الحركة الحي
                </span>
                <span style={{ fontSize: 16, color: '#5eaf73', fontWeight: 700, direction: 'ltr' }}>
                  1080×1920
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                  alignItems: 'flex-start',
                  marginBlock: 'auto',
                }}
              >
                {[0, 1, 2].map((barIdx) => {
                  const barSpring = spring({
                    frame: (frame + barIdx * 10) % 90,
                    fps,
                    config: { damping: 14, stiffness: 120 },
                  });
                  const widthPct = 46 + barIdx * 22 + Math.sin(frame * 0.08 + barIdx) * 8;
                  return (
                    <div
                      key={barIdx}
                      style={{
                        width: `${Math.min(100, Math.max(36, widthPct))}%`,
                        height: 48,
                        borderRadius: 12,
                        background:
                          barIdx === 0
                            ? 'linear-gradient(90deg, #6fc8ff, #1e3df5)'
                            : barIdx === 1
                              ? 'linear-gradient(90deg, #254cc2, #1e3df5)'
                              : 'linear-gradient(90deg, #123499, #254cc2)',
                        transform: `translateX(${interpolate(barSpring, [0, 1], [14, 0])}px)`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingInline: 18,
                        fontSize: 18,
                        fontWeight: 700,
                        color: '#ffffff',
                      }}
                    >
                      <span>
                        {barIdx === 0
                          ? 'مشهد الهوك'
                          : barIdx === 1
                            ? 'تايبوجرافي حركي'
                            : 'تزامن الإيقاع'}
                      </span>
                      <span style={{ opacity: 0.85, fontVariantNumeric: 'tabular-nums', direction: 'ltr' }}>
                        0{barIdx + 1}s
                      </span>
                    </div>
                  );
                })}
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 42 }}>
                {Array.from({ length: 24 }).map((_, i) => {
                  const h = 10 + Math.abs(Math.sin(frame * 0.16 + i * 0.55)) * 30;
                  return (
                    <div
                      key={i}
                      style={{
                        flex: 1,
                        height: h,
                        borderRadius: 4,
                        background: i % 3 === 0 ? '#6fc8ff' : '#254cc2',
                      }}
                    />
                  );
                })}
              </div>
            </>
          )}

          {variant === 'landing-craft' && (
            <>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#6fc8ff' }} />
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#1e3df5' }} />
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#123499' }} />
                <span style={{ fontSize: 16, color: '#9edbff', marginInlineStart: 8, direction: 'ltr' }}>
                  khatwa.skills/checkout
                </span>
              </div>
              <div
                style={{
                  display: 'grid',
                  gap: 14,
                  marginBlock: 'auto',
                  transform: `translateY(${wave * 5}px)`,
                }}
              >
                <div
                  style={{
                    height: 82,
                    borderRadius: 14,
                    background: 'linear-gradient(125deg, #123499, #1e3df5)',
                    padding: 16,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    gap: 8,
                  }}
                >
                  <div style={{ width: '68%', height: 14, borderRadius: 7, background: '#f6f8ff' }} />
                  <div style={{ width: '44%', height: 10, borderRadius: 5, background: '#9edbff' }} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div
                    style={{
                      height: 92,
                      borderRadius: 14,
                      background: 'rgba(230, 0, 0, 0.16)',
                      border: '1px solid rgba(255, 118, 118, 0.55)',
                      padding: 14,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span style={{ fontSize: 16, color: '#ff9b9b', fontWeight: 700 }}>فودافون كاش</span>
                    <span style={{ fontSize: 22, fontWeight: 700 }}>250 ج.م · 4 بـ 500 ج.م</span>
                  </div>
                  <div
                    style={{
                      height: 92,
                      borderRadius: 14,
                      background: 'rgba(124, 58, 237, 0.2)',
                      border: '1px solid rgba(196, 181, 253, 0.55)',
                      padding: 14,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span style={{ fontSize: 16, color: '#d8b4fe', fontWeight: 700 }}>إنستا باي</span>
                    <span style={{ fontSize: 22, fontWeight: 700 }}>250 ج.م · 4 بـ 500 ج.م</span>
                  </div>
                </div>
              </div>
              <div style={{ fontSize: 17, color: '#c4d6ff' }}>
                أقسام بيع مترتبة + دفع مصري مباشر
              </div>
            </>
          )}

          {variant === 'brand-system' && (
            <>
              <div style={{ fontSize: 18, color: '#9edbff', fontWeight: 700 }}>
                نظام هوية خطوة
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBlock: 'auto' }}>
                {[
                  { hex: '#00072D', label: 'Ink' },
                  { hex: '#123499', label: 'Cobalt' },
                  { hex: '#1E3DF5', label: 'Royal' },
                  { hex: '#6FC8FF', label: 'Sky' },
                ].map((swatch, idx) => {
                  const lift = Math.sin(frame * 0.1 + idx * 1.1) * 7;
                  return (
                    <div
                      key={swatch.hex}
                      style={{
                        borderRadius: 14,
                        background: swatch.hex,
                        border: '1px solid rgba(246, 248, 255, 0.25)',
                        height: 160,
                        padding: 12,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'flex-end',
                        transform: `translateY(${lift}px)`,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 14,
                          fontWeight: 700,
                          color: idx === 3 ? '#00072d' : '#f6f8ff',
                          direction: 'ltr',
                        }}
                      >
                        {swatch.hex}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, color: '#eaf8ff' }}>
                <span>Thmanyah Display</span>
                <span style={{ color: '#9edbff' }}>عربي RTL</span>
              </div>
            </>
          )}

          {variant === 'ad-storyboard' && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, color: '#9edbff', fontWeight: 700 }}>
                <span>ستوري بورد الإعلان</span>
                <span>00:15</span>
              </div>
              <div style={{ display: 'grid', gap: 12, marginBlock: 'auto' }}>
                {[
                  { sec: '00-03s', label: 'هوك بصري يوقف السكرول' },
                  { sec: '03-10s', label: 'النتيجة شغالة قدام العين' },
                  { sec: '10-15s', label: 'عرض واضح وخطوة شراء سريعة' },
                ].map((shot, idx) => {
                  const highlighted = idx === activeStep;
                  return (
                    <div
                      key={shot.sec}
                      style={{
                        padding: '16px 18px',
                        borderRadius: 14,
                        background: highlighted ? '#1e3df5' : 'rgba(246, 248, 255, 0.08)',
                        border: highlighted
                          ? '1.5px solid #6fc8ff'
                          : '1px solid rgba(246, 248, 255, 0.14)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 12,
                        fontSize: 19,
                        fontWeight: 700,
                      }}
                    >
                      <span>{shot.label}</span>
                      <span style={{ color: '#9edbff', fontVariantNumeric: 'tabular-nums', direction: 'ltr' }}>
                        {shot.sec}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div style={{ fontSize: 17, color: '#5eaf73', fontWeight: 700 }}>
                متاحة للشراء المنفصل أول ما تنزل
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bottom Scrubber Timeline */}
      <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div
          style={{
            height: 8,
            width: '100%',
            borderRadius: 999,
            background: 'rgba(246, 248, 255, 0.14)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${progressPct}%`,
              height: '100%',
              borderRadius: 999,
              background: 'linear-gradient(90deg, #1e3df5, #6fc8ff)',
            }}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};
