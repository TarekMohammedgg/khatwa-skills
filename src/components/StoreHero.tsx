import { useState } from 'react';
import type { SkillItem } from '../config/skills';
import {
  AntigravityIcon,
  ArrowIcon,
  ClaudeIcon,
  CodexIcon,
  CursorIcon,
  InstaPayLogo,
  LockIcon,
  PlayIcon,
  VodafoneCashLogo,
} from './Icons';

const tools = [
  { name: 'Claude', Icon: ClaudeIcon },
  { name: 'Codex', Icon: CodexIcon },
  { name: 'Antigravity', Icon: AntigravityIcon },
  { name: 'Cursor', Icon: CursorIcon },
];

interface StoreHeroProps {
  skills: SkillItem[];
  singlePrice: number;
  bundlePrice: number;
  checkoutEnabled: boolean | null;
  onPlay: (skill: SkillItem) => void;
}

export function StoreHero({ skills, singlePrice, bundlePrice, checkoutEnabled, onPlay }: StoreHeroProps) {
  const reels = skills.filter((s) => s.videoPoster && s.videoSrc);
  const [currentId, setCurrentId] = useState<string>();
  const index = Math.max(
    0,
    reels.findIndex((s) => s.id === currentId)
  );
  const current = reels[index];
  const adjacent = (offset: number) => reels[(index + offset + reels.length) % reels.length];

  return (
    <>
      <section className="store-hero" aria-labelledby="hero-heading">
        <div className="container store-intro">
          <div className="intro-copy">
            <h1 id="hero-heading">
              حوّل فكرتك
              <span>
                لريل جاهز{' '}
                <span className="ink-stroke">
                  للنشر
                  <svg aria-hidden="true" viewBox="0 0 185 18" preserveAspectRatio="none">
                    <path
                      d="M2 12C50 0 133 -4 183 10Q186 14 180 13C119 5 62 8 9 17Q-2 19 2 12Z"
                      fill="currentColor"
                    />
                  </svg>
                </span>
              </span>
            </h1>
            <p>
              مهارات مونتاج بتشتغل جوّه أداة الذكاء الاصطناعي بتاعتك. اختار ستايل الفيديو وسيب للمهارة
              ترتيب السكريبت والصوت والمشاهد.
            </p>
            <div className="intro-actions">
              <a href="#skills" className="btn-primary">
                استكشف المهارات <ArrowIcon size={20} />
              </a>
              <a href="#offer" className="btn-secondary">
                الباقات والأسعار
              </a>
            </div>
            <div className="intro-payment">
              <span>
                مهارة بـ <strong>{singlePrice} ج.م</strong> أو 4 بـ <strong>{bundlePrice} ج.م</strong>
              </span>
              {checkoutEnabled === null ? null : checkoutEnabled ? (
                <span>
                  <LockIcon size={16} /> الدفع عبر <bdi>Paymob</bdi>
                </span>
              ) : (
                <span>
                  <VodafoneCashLogo size={21} /> فودافون كاش <InstaPayLogo height={18} />
                </span>
              )}
            </div>
          </div>
          {current && (
            <div className="reel-show" role="region" aria-label="نماذج ريلز المهارات">
              <div className="reel-stack">
                <svg
                  className="reel-marks"
                  viewBox="0 0 76 68"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M10 13 37 40M50 5l5 25M4 52l24 5" />
                </svg>
                {reels.map((skill) => {
                  const active = skill === current;
                  const side = skill === adjacent(-1) ? 'right' : 'left';
                  if (!active && skill !== adjacent(-1) && skill !== adjacent(1)) return null;
                  return (
                    <button
                      key={skill.id}
                      type="button"
                      className={`reel-print ${active ? 'front' : side}`}
                      aria-label={`${active ? 'شغّل' : 'اعرض'} مثال ${skill.shortTitle}`}
                      onClick={() => (active ? onPlay(skill) : setCurrentId(skill.id))}
                    >
                      <img src={skill.videoPoster} alt="" width="270" height="480" />
                      {active && (
                        <span className="reel-play">
                          <PlayIcon size={35} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              {reels.length > 1 && (
                <div className="reel-control">
                  <button
                    type="button"
                    aria-label="المثال السابق"
                    onClick={() => setCurrentId(adjacent(-1).id)}
                  >
                    <ArrowIcon />
                  </button>
                  <span aria-live="polite">{current.title}</span>
                  <button
                    type="button"
                    aria-label="المثال التالي"
                    onClick={() => setCurrentId(adjacent(1).id)}
                  >
                    <ArrowIcon />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
      <div className="tool-band">
        <div className="container tool-row">
          <span>بتشتغل مع أدواتك</span>
          {tools.map(({ name, Icon }) => (
            <bdi key={name} dir="ltr">
              <Icon size={27} />
              {name}
            </bdi>
          ))}
        </div>
      </div>
    </>
  );
}
