import React, { useRef, useState } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import { AnimatePresence, motion } from 'motion/react';
import { SKILLS_CATALOG, type SkillItem } from '../config/skills';
import { SITE_CONFIG, type Locale } from '../config/site';
import { COPY } from '../config/copy';
import { SkillReelComposition } from '../remotion/SkillReelComposition';
import {
  CheckIcon,
  DownloadFileIcon,
  GumroadIcon,
  InstaPayIcon,
  PauseIcon,
  PlayIcon,
  SkillBrandIcon,
  SkillLayoutIcon,
  SkillMotionIcon,
  SkillScriptIcon,
  VodafoneCashIcon,
} from './Icons';

interface SkillsShowcaseProps {
  locale: Locale;
}

const getSkillIcon = (variant: SkillItem['demoVariant']) => {
  switch (variant) {
    case 'motion-reel':
      return <SkillMotionIcon size={18} />;
    case 'landing-craft':
      return <SkillLayoutIcon size={18} />;
    case 'brand-system':
      return <SkillBrandIcon size={18} />;
    case 'ad-storyboard':
      return <SkillScriptIcon size={18} />;
  }
};

export const SkillsShowcase: React.FC<SkillsShowcaseProps> = ({ locale }) => {
  const t = COPY[locale].showcase;
  const [selectedId, setSelectedId] = useState<string>(SKILLS_CATALOG[0].id);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const playerRef = useRef<PlayerRef>(null);

  const selectedSkill =
    SKILLS_CATALOG.find((item) => item.id === selectedId) ?? SKILLS_CATALOG[0];
  const skillCopy = selectedSkill[locale];
  const gumroadHref = selectedSkill.gumroadUrl ?? SITE_CONFIG.gumroadUrl;

  const togglePlayback = () => {
    const player = playerRef.current;
    if (!player) return;
    if (isPlaying) {
      player.pause();
      setIsPlaying(false);
    } else {
      player.play();
      setIsPlaying(true);
    }
  };

  return (
    <section className="story-sec" id="skills" aria-labelledby="showcase-heading">
      <div className="wrap">
        <h2 className="display-h2" id="showcase-heading">
          {t.title}
        </h2>
        <p className="lead-p">{t.subtitle}</p>

        <div className="showcase-wrap" id="showcase">
          {/* Phone-first horizontal snap pill switcher directly above the live player */}
          <div className="skill-snap-strip" role="tablist" aria-label={t.title}>
            {SKILLS_CATALOG.map((skill) => {
              const copy = skill[locale];
              const isSelected = skill.id === selectedSkill.id;
              return (
                <button
                  key={skill.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className="skill-pill-tab"
                  onClick={() => {
                    setSelectedId(skill.id);
                    setIsPlaying(true);
                  }}
                >
                  {getSkillIcon(skill.demoVariant)}
                  <span>{copy.shortTitle}</span>
                </button>
              );
            })}
          </div>

          {/* Live HD Remotion Cinema Stage */}
          <div className="skill-stage-frame">
            <div className="stage-bar">
              <span className="stage-file">
                <span className="live-eq" data-paused={!isPlaying ? 'true' : 'false'} aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <DownloadFileIcon size={16} />
                <span className="stage-file-name ltr-inline tabular">{selectedSkill.fileName}</span>
              </span>

              <button
                type="button"
                className="stage-play-btn"
                onClick={togglePlayback}
                aria-label={isPlaying ? t.pauseLabel : t.playLabel}
              >
                {isPlaying ? <PauseIcon size={14} /> : <PlayIcon size={14} />}
                <span>{isPlaying ? t.pauseLabel : t.playLabel}</span>
              </button>
            </div>

            <div className="remotion-box" dir="ltr">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${selectedSkill.id}-${locale}`}
                  initial={{ opacity: 0.72, scale: 0.985 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0.72, scale: 0.985 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  style={{ width: '100%', height: '100%' }}
                >
                  <Player
                    ref={playerRef}
                    component={SkillReelComposition}
                    inputProps={{
                      variant: selectedSkill.demoVariant,
                      locale,
                      title: skillCopy.shortTitle,
                      tagline: skillCopy.demoTagline,
                      fileName: selectedSkill.fileName,
                      steps: skillCopy.demoSteps,
                    }}
                    durationInFrames={180}
                    initialFrame={24}
                    compositionWidth={1280}
                    compositionHeight={720}
                    fps={30}
                    loop
                    autoPlay
                    controls={false}
                    style={{ width: '100%', height: '100%' }}
                  />
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Active Skill Details + Direct Payment Actions */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`${selectedSkill.id}-meta-${locale}`}
                className="skill-meta-panel"
                initial={{ opacity: 0.6, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0.6, y: -4 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className="skill-meta-head">
                  <h3>{skillCopy.title}</h3>
                  <span className="status-tag" data-status={selectedSkill.status}>
                    {selectedSkill.status === 'available' ? t.statusAvailable : t.statusSoon}
                  </span>
                </div>

                <p className="skill-meta-desc">{skillCopy.summary}</p>

                <ul className="skill-checks">
                  {skillCopy.highlights.map((hl) => (
                    <li key={hl}>
                      <CheckIcon size={17} />
                      <span>{hl}</span>
                    </li>
                  ))}
                </ul>

                <div className="skill-meta-ctas">
                  <a
                    href={gumroadHref}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-gumroad"
                  >
                    <GumroadIcon size={20} />
                    <span className="tabular">{t.buySkillGumroad}</span>
                  </a>
                  <a href="#payment" className="btn btn-local">
                    <span className="payment-icon-pair">
                      <VodafoneCashIcon size={19} />
                      <InstaPayIcon size={19} />
                    </span>
                    <span className="tabular">{t.buySkillLocal}</span>
                  </a>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <p className="inc-note" style={{ marginTop: 4 }}>
            {t.comingSoonNote}
          </p>
        </div>
      </div>
    </section>
  );
};
