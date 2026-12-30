import React from 'react';
import { Player, Thumbnail, type PlayerRef } from '@remotion/player';
import { SkillReelComposition } from '../remotion/SkillReelComposition';
import type { SkillItem } from '../config/skills';

const THUMBNAIL_FRAME_BY_VARIANT: Record<SkillItem['demoVariant'], number> = {
  'motion-reel': 62,
  'landing-craft': 68,
  'brand-system': 64,
  'ad-storyboard': 58,
};

export const SkillRemotionThumbnail: React.FC<{ skill: SkillItem }> = ({ skill }) => (
  <Thumbnail
    component={SkillReelComposition}
    inputProps={{
      variant: skill.demoVariant,
      title: skill.title,
      tagline: skill.demoTagline,
      fileName: skill.fileName,
      steps: skill.demoSteps,
    }}
    compositionWidth={1280}
    compositionHeight={720}
    frameToDisplay={THUMBNAIL_FRAME_BY_VARIANT[skill.demoVariant] ?? 62}
    durationInFrames={180}
    fps={30}
    style={{ width: '100%', height: '100%', display: 'block' }}
  />
);

export const SkillRemotionPlayer: React.FC<{
  skill: SkillItem;
  playerRef: React.RefObject<PlayerRef | null>;
}> = ({ skill, playerRef }) => (
  <Player
    key={skill.id}
    ref={playerRef}
    component={SkillReelComposition}
    inputProps={{
      variant: skill.demoVariant,
      title: skill.title,
      tagline: skill.demoTagline,
      fileName: skill.fileName,
      steps: skill.demoSteps,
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
);
