import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Player, type PlayerRef } from '@remotion/player';
import { SKILLS_CATALOG, type SkillItem } from '../config/skills';
import { COPY } from '../config/copy';
import { SITE_CONFIG } from '../config/site';
import { SkillReelComposition } from '../remotion/SkillReelComposition';
import {
  ArrowIcon,
  CheckIcon,
  DownloadFileIcon,
  PauseIcon,
  PlayIcon,
  SkillBrandIcon,
  SkillLayoutIcon,
  SkillMotionIcon,
  SkillScriptIcon,
  WhatsAppIcon,
} from './Icons';

interface SkillsShowcaseProps {
  onSelectOffer: () => void;
}

const renderSkillIcon = (variant: SkillItem['demoVariant']) => {
  switch (variant) {
    case 'motion-reel':
      return <SkillMotionIcon size={16} />;
    case 'landing-craft':
      return <SkillLayoutIcon size={16} />;
    case 'brand-system':
      return <SkillBrandIcon size={16} />;
    case 'ad-storyboard':
      return <SkillScriptIcon size={16} />;
  }
};

export const SkillsShowcase: React.FC<SkillsShowcaseProps> = ({ onSelectOffer }) => {
  const [selectedId, setSelectedId] = useState<string>(SKILLS_CATALOG[0].id);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const playerRef = useRef<PlayerRef>(null);

  const activeSkill = useMemo(
    () => SKILLS_CATALOG.find((s) => s.id === selectedId) ?? SKILLS_CATALOG[0],
    [selectedId]
  );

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

  const handleSelectSkill = (id: string) => {
    setSelectedId(id);
    setIsPlaying(true);
  };

  return (
    <div id="skills" className="demo-studio-wrap">
      {/* 21st.dev Animated Segmented Skill Pill Bar */}
      <div className="skill-tabs-track" role="tablist" aria-label="اختار مهارة للمعاينة">
        {SKILLS_CATALOG.map((skill) => {
          const isActive = skill.id === activeSkill.id;
          return (
            <button
              key={skill.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleSelectSkill(skill.id)}
              className={`skill-tab-pill ${isActive ? 'is-active' : ''}`}
            >
              {isActive && (
                <motion.span
                  layoutId="activeSkillTabPill"
                  className="skill-tab-pill-bg"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                />
              )}
              <span className="skill-tab-pill-content">
                {renderSkillIcon(skill.demoVariant)}
                <span>{skill.shortTitle}</span>
                {skill.status === 'coming-soon' && (
                  <span className="skill-tab-soon-dot" aria-label="قريباً">
                    قريب
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* Unified Studio Window Frame (Remotion Stage + Attached Skill Strip) */}
      <div className="studio-window">
        {/* Window Top Chrome */}
        <div className="studio-window-bar">
          <div className="studio-window-file">
            <DownloadFileIcon size={15} />
            <code className="studio-filename">{activeSkill.fileName}</code>
          </div>

          <div className="studio-window-controls">
            <span
              className={`studio-status-tag ${
                activeSkill.status === 'available' ? 'is-ready' : 'is-soon'
              }`}
            >
              {activeSkill.status === 'available'
                ? COPY.showcase.statusAvailable
                : COPY.showcase.statusSoon}
            </span>
            <button
              type="button"
              onClick={togglePlayback}
              className="studio-play-btn"
              aria-label={isPlaying ? COPY.showcase.pauseLabel : COPY.showcase.playLabel}
            >
              {isPlaying ? <PauseIcon size={13} /> : <PlayIcon size={13} />}
              <span>{isPlaying ? COPY.showcase.pauseLabel : COPY.showcase.playLabel}</span>
            </button>
          </div>
        </div>

        {/* Live HD Remotion Stage (keep dir="ltr" on wrapper for RTL player accuracy) */}
        <div className="studio-player-stage" dir="ltr">
          <Player
            key={activeSkill.id}
            ref={playerRef}
            component={SkillReelComposition}
            inputProps={{
              variant: activeSkill.demoVariant,
              title: activeSkill.title,
              tagline: activeSkill.demoTagline,
              fileName: activeSkill.fileName,
              steps: activeSkill.demoSteps,
            }}
            durationInFrames={180}
            fps={30}
            compositionWidth={1280}
            compositionHeight={720}
            style={{ width: '100%', height: '100%' }}
            autoPlay
            loop
            controls={false}
            acknowledgeRemotionLicense
          />
        </div>

        {/* Attached Active Skill Footer Bar */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeSkill.id}
            className="studio-info-bar"
            initial={{ opacity: 0.72, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0.72, y: -4 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="studio-info-main">
              <div className="studio-info-head">
                <h2 className="studio-skill-title">{activeSkill.title}</h2>
                <p className="studio-skill-desc">{activeSkill.summary}</p>
              </div>
              <ul className="studio-skill-ticks">
                {activeSkill.highlights.map((item) => (
                  <li key={item}>
                    <CheckIcon size={15} className="tick-icon" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="studio-info-actions">
              <button type="button" onClick={onSelectOffer} className="btn-primary btn-sm">
                <span>اطلبها — 500 ج.م</span>
                <ArrowIcon size={15} />
              </button>
              <a
                href={SITE_CONFIG.buildWhatsappOrderUrl(activeSkill.title)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary btn-sm"
              >
                <WhatsAppIcon size={19} variant="official" />
                <span>اسأل عنها واتساب</span>
              </a>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};
