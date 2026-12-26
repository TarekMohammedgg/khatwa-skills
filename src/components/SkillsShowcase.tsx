import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Player, type PlayerRef } from '@remotion/player';
import {
  SKILL_CATEGORIES,
  SKILLS_CATALOG,
  type SkillCategory,
  type SkillItem,
} from '../config/skills';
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

type InspectorTab = 'live' | 'source';

const renderSkillIcon = (variant: SkillItem['demoVariant'], size = 18) => {
  switch (variant) {
    case 'motion-reel':
      return <SkillMotionIcon size={size} />;
    case 'landing-craft':
      return <SkillLayoutIcon size={size} />;
    case 'brand-system':
      return <SkillBrandIcon size={size} />;
    case 'ad-storyboard':
      return <SkillScriptIcon size={size} />;
  }
};

export const SkillsShowcase: React.FC<SkillsShowcaseProps> = ({ onSelectOffer }) => {
  const [activeCategory, setActiveCategory] = useState<'all' | SkillCategory>('all');
  const [selectedId, setSelectedId] = useState<string>(SKILLS_CATALOG[0].id);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('live');
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const playerRef = useRef<PlayerRef>(null);
  const inspectorRef = useRef<HTMLDivElement>(null);

  const filteredSkills = useMemo(() => {
    if (activeCategory === 'all') return SKILLS_CATALOG;
    return SKILLS_CATALOG.filter((s) => s.category === activeCategory);
  }, [activeCategory]);

  const activeSkill = useMemo(() => {
    const inFiltered = filteredSkills.find((s) => s.id === selectedId);
    return inFiltered ?? filteredSkills[0] ?? SKILLS_CATALOG[0];
  }, [filteredSkills, selectedId]);

  const readyCount = useMemo(
    () => SKILLS_CATALOG.filter((s) => s.status === 'available').length,
    []
  );
  const soonCount = SKILLS_CATALOG.length - readyCount;

  const handleCategoryChange = (cat: 'all' | SkillCategory) => {
    setActiveCategory(cat);
    const nextList =
      cat === 'all' ? SKILLS_CATALOG : SKILLS_CATALOG.filter((s) => s.category === cat);
    if (nextList.length > 0 && !nextList.some((s) => s.id === selectedId)) {
      setSelectedId(nextList[0].id);
      setIsPlaying(true);
    }
  };

  const handleSelectSkill = (id: string) => {
    setSelectedId(id);
    setIsPlaying(true);
    if (typeof window !== 'undefined' && window.innerWidth <= 960) {
      window.setTimeout(() => {
        inspectorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  };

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
    <section id="skills" className="library-section">
      <div className="container">
      {/* Library Header + Filter Toolbar (inspired by skills.sh + ui.sh) */}
      <div className="library-header">
        <div className="library-header-copy">
          <h2>مكتبة مهارات خطوة</h2>
          <p>
            تصفّح المهارات اللي في الباقة، افتح أي مهارة وشوفها شغالة لايف أو افحص ملف الـ{' '}
            <code className="inline-code">SKILL.md</code> اللي جواها قبل ما تشتري.
          </p>
        </div>

        <div className="library-toolbar">
          <div className="library-filter-bar" role="tablist" aria-label="تصفية المكتبة حسب التخصص">
            {SKILL_CATEGORIES.map((cat) => {
              const isCurrent = activeCategory === cat.id;
              const count =
                cat.id === 'all'
                  ? SKILLS_CATALOG.length
                  : SKILLS_CATALOG.filter((s) => s.category === cat.id).length;

              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  onClick={() => handleCategoryChange(cat.id)}
                  className={`library-filter-pill ${isCurrent ? 'is-active' : ''}`}
                >
                  {isCurrent && (
                    <motion.span
                      layoutId="activeLibraryCategory"
                      className="library-filter-bg"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    />
                  )}
                  <span className="library-filter-label">
                    <span>{cat.label}</span>
                    <span className="library-filter-count">{count}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="library-inventory-stat" aria-label="حالة الباقة">
            <span className="inventory-dot" aria-hidden="true" />
            <span>
              {readyCount} جاهزة للتحميل · {soonCount} قريب ببلاش
            </span>
          </div>
        </div>
      </div>

      {/* Split Library Workbench: Scannable Catalog Cards (ui.sh) + Live Package Inspector (skills.sh) */}
      <div className="library-workbench">
        {/* Right Column (RTL start): Browseable Skill Directory */}
        <ul className="library-catalog-list" aria-label="قائمة المهارات">
          {filteredSkills.map((skill) => {
            const isSelected = skill.id === activeSkill.id;
            return (
              <li key={skill.id}>
                <button
                  type="button"
                  onClick={() => handleSelectSkill(skill.id)}
                  aria-pressed={isSelected}
                  className={`library-card ${isSelected ? 'is-selected' : ''}`}
                >
                  <div className="library-card-top">
                    <div className="library-card-id">
                      <span className="library-card-icon" aria-hidden="true">
                        {renderSkillIcon(skill.demoVariant, 17)}
                      </span>
                      <code className="library-card-cmd" dir="ltr">
                        {skill.command}
                      </code>
                    </div>

                    <span
                      className={`manifest-pill ${
                        skill.status === 'available' ? 'is-ready' : 'is-soon'
                      }`}
                    >
                      {skill.status === 'available' ? 'جاهزة' : 'قريب'}
                    </span>
                  </div>

                  <div className="library-card-body">
                    <h3>{skill.title}</h3>
                    <p>{skill.summary}</p>
                  </div>

                  <div className="library-card-foot">
                    <span className="library-card-meta">
                      <span>{skill.categoryLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{skill.bundleSummary}</span>
                    </span>
                    <span className="library-card-cue">
                      <span>{isSelected ? 'مفتوحة الآن' : 'افتح المعاينة'}</span>
                      <ArrowIcon size={14} />
                    </span>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>

        {/* Left Column (RTL end): Sticky Live Package & Remotion Inspector */}
        <div ref={inspectorRef} className="library-inspector">
          {/* Inspector Top Chrome */}
          <div className="inspector-bar">
            <div className="inspector-file-meta">
              <DownloadFileIcon size={15} />
              <code className="studio-filename" dir="ltr">
                {activeSkill.fileName}
              </code>
              <span className="inspector-version" dir="ltr">
                {activeSkill.version}
              </span>
            </div>

            <div className="inspector-mode-group" role="tablist" aria-label="وضع المعاينة">
              <button
                type="button"
                role="tab"
                aria-selected={inspectorTab === 'live'}
                onClick={() => setInspectorTab('live')}
                className={`inspector-mode-btn ${inspectorTab === 'live' ? 'is-active' : ''}`}
              >
                معاينة لايف
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={inspectorTab === 'source'}
                onClick={() => setInspectorTab('source')}
                className={`inspector-mode-btn ${inspectorTab === 'source' ? 'is-active' : ''}`}
              >
                جوا الملف
              </button>
            </div>
          </div>

          {/* Inspector Viewport: Live Remotion Stage OR SKILL.md File Inspector */}
          {inspectorTab === 'live' ? (
            <div className="inspector-stage-wrap">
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

              <button
                type="button"
                onClick={togglePlayback}
                className="inspector-play-float"
                aria-label={isPlaying ? COPY.showcase.pauseLabel : COPY.showcase.playLabel}
              >
                {isPlaying ? <PauseIcon size={13} /> : <PlayIcon size={13} />}
                <span>{isPlaying ? COPY.showcase.pauseLabel : COPY.showcase.playLabel}</span>
              </button>
            </div>
          ) : (
            <div className="inspector-source-stage">
              <div className="source-pane-block">
                <span className="source-pane-label">محتويات حزمة {activeSkill.fileName}</span>
                <ul className="source-tree-list" dir="ltr">
                  {activeSkill.packageFiles.map((filePath) => (
                    <li key={filePath}>
                      <DownloadFileIcon size={14} />
                      <code>{filePath}</code>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="source-pane-block source-pane-divider">
                <span className="source-pane-label">مقتطف من ملف التعليمات SKILL.md</span>
                <pre className="source-code-block">
                  <code>{activeSkill.skillMdPreview.join('\n')}</code>
                </pre>
              </div>
            </div>
          )}

          {/* Inspector Details + Example Prompt + Actions */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSkill.id}
              className="inspector-details"
              initial={{ opacity: 0.75, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0.75, y: -4 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="inspector-details-head">
                <div className="inspector-title-row">
                  <h3 className="inspector-skill-title">{activeSkill.title}</h3>
                  <span
                    className={`manifest-pill ${
                      activeSkill.status === 'available' ? 'is-ready' : 'is-soon'
                    }`}
                  >
                    {activeSkill.status === 'available'
                      ? COPY.showcase.statusAvailable
                      : COPY.showcase.statusSoon}
                  </span>
                </div>

                {/* Real Usage Prompt Preview (inspired by ui.sh / skills.sh) */}
                <div className="inspector-prompt-strip">
                  <span className="prompt-strip-label">مثال بتكتبه للأداة:</span>
                  <p className="prompt-strip-text">«{activeSkill.examplePrompt}»</p>
                </div>
              </div>

              <ul className="inspector-highlights">
                {activeSkill.highlights.map((item) => (
                  <li key={item}>
                    <CheckIcon size={15} className="tick-icon" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="inspector-footer-row">
                <div className="inspector-agents" aria-label="الأدوات المدعومة">
                  <span>Claude</span>
                  <span>Codex</span>
                  <span>Antigravity</span>
                  <span>Cursor</span>
                </div>

                <div className="inspector-cta-group">
                  <button type="button" onClick={onSelectOffer} className="btn-primary btn-sm">
                    <span>احصل على الباقة — 500 ج.م</span>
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
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
      </div>
    </section>
  );
};
