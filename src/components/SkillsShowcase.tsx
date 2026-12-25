import React, { useRef, useState } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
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
      return <SkillMotionIcon size={19} />;
    case 'landing-craft':
      return <SkillLayoutIcon size={19} />;
    case 'brand-system':
      return <SkillBrandIcon size={19} />;
    case 'ad-storyboard':
      return <SkillScriptIcon size={19} />;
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
    <section className="band-dark" id="skills" aria-labelledby="showcase-heading">
      <div className="shell">
        <div className="section-head">
          <h2 id="showcase-heading">{t.title}</h2>
          <p>{t.subtitle}</p>
        </div>

        <div className="showcase-grid">
          {/* Modular Skills Selector List */}
          <div className="skill-selector-list" role="tablist" aria-label={t.title}>
            {SKILLS_CATALOG.map((skill) => {
              const copy = skill[locale];
              const isSelected = skill.id === selectedSkill.id;
              return (
                <button
                  key={skill.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className="skill-tab-btn"
                  onClick={() => {
                    setSelectedId(skill.id);
                    setIsPlaying(true);
                  }}
                >
                  <div className="skill-tab-top">
                    <span className="skill-tab-title-row">
                      <span className="skill-tab-icon">{getSkillIcon(skill.demoVariant)}</span>
                      <span>{copy.title}</span>
                    </span>
                    <span className="status-pill" data-status={skill.status}>
                      {skill.status === 'available' ? t.statusAvailable : t.statusSoon}
                    </span>
                  </div>
                  <p className="skill-tab-summary">{copy.summary}</p>
                </button>
              );
            })}
            <p className="showcase-roadmap-note">{t.comingSoonNote}</p>
          </div>

          {/* Live Remotion Player Stage + Direct Purchase Actions */}
          <div className="skill-stage-panel" id="showcase">
            <div className="remotion-frame-shell">
              <div className="remotion-toolbar">
                <span className="remotion-file-tag">
                  <DownloadFileIcon size={17} />
                  <span>{t.fileLabel}</span>
                  <span className="ltr-inline tabular">{selectedSkill.fileName}</span>
                </span>
                <button
                  type="button"
                  className="remotion-play-btn"
                  onClick={togglePlayback}
                  aria-label={isPlaying ? t.pauseLabel : t.playLabel}
                >
                  {isPlaying ? <PauseIcon size={15} /> : <PlayIcon size={15} />}
                  <span>{isPlaying ? t.pauseLabel : t.playLabel}</span>
                </button>
              </div>

              <div className="remotion-player-wrap" dir="ltr">
                <Player
                  key={`${selectedSkill.id}-${locale}`}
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
              </div>
            </div>

            <div className="skill-detail-footer">
              <ul className="skill-highlights">
                {skillCopy.highlights.map((hl) => (
                  <li key={hl}>
                    <CheckIcon size={17} />
                    <span>{hl}</span>
                  </li>
                ))}
              </ul>

              <div className="skill-detail-actions">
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
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
