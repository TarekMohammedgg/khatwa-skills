import React from 'react';

interface IconProps {
  className?: string;
  size?: number;
}

/** Khatwa signature 3-step ascending geometric mark */
export const KhatwaStepMark: React.FC<IconProps> = ({ className, size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <rect x="2" y="16" width="20" height="5" rx="1.5" fill="currentColor" opacity="0.45" />
    <rect x="6" y="10" width="16" height="5" rx="1.5" fill="currentColor" opacity="0.72" />
    <rect x="11" y="4" width="11" height="5" rx="1.5" fill="currentColor" />
  </svg>
);

/** Crisp Gumroad brand mark */
export const GumroadIcon: React.FC<IconProps> = ({ className, size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="10" fill="#FF90E8" stroke="#00072D" strokeWidth="1.5" />
    <path
      d="M15.8 9.2A4.5 4.5 0 1 0 16.5 12H12.2v2.2h2.1a2.4 2.4 0 1 1-.6-3.7l2.1-1.3Z"
      fill="#00072D"
    />
  </svg>
);

/** Crisp Vodafone Cash circular emblem */
export const VodafoneCashIcon: React.FC<IconProps> = ({ className, size = 22 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="10.5" fill="#E60000" />
    <path
      d="M14.2 6.2c-2.6.4-4.6 2.5-4.6 5.4 0 3.1 2.2 5.4 5.1 5.4 2.1 0 3.7-1.4 3.7-3.4 0-1.9-1.4-3.2-3.2-3.2-1 0-1.9.4-2.4 1.1.1-2.1 1.4-3.7 3.4-4.2l-2-1.1Z"
      fill="#FFFFFF"
    />
  </svg>
);

/** Crisp InstaPay geometric transfer emblem */
export const InstaPayIcon: React.FC<IconProps> = ({ className, size = 22 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <rect x="1.5" y="1.5" width="21" height="21" rx="6" fill="#5B21B6" />
    <path
      d="M7 9.2h7.6m0 0-2.5-2.4m2.5 2.4-2.5 2.4"
      stroke="#FFFFFF"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M17 14.8H9.4m0 0 2.5-2.4m-2.5 2.4 2.5 2.4"
      stroke="#FB923C"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** Crisp WhatsApp vector mark */
export const WhatsAppIcon: React.FC<IconProps> = ({ className, size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M12 2.5a9.5 9.5 0 0 0-8.2 14.2L2.5 21.5l4.9-1.3A9.5 9.5 0 1 0 12 2.5Z"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path
      d="M9.3 8.8c-.3-.5-.6-.5-.9-.5h-.5c-.3 0-.8.2-1.1.6-.4.5-1.2 1.3-1.2 2.9s1.2 3.2 1.4 3.5c.2.3 2.4 3.7 5.8 5 2.8 1.1 3.4.9 4 .8.6-.1 2-.8 2.3-1.6.3-.8.3-1.5.2-1.6-.1-.2-.4-.3-.9-.5s-2.1-1-2.4-1.1c-.3-.1-.6-.2-.8.2-.2.4-.9 1.1-1.1 1.3-.2.2-.4.3-.9.1-.4-.2-1.7-.6-3.3-2-1.2-1.1-2-2.4-2.2-2.8-.2-.4 0-.6.2-.8.2-.2.4-.4.5-.7.2-.2.2-.4.3-.6.1-.2 0-.5-.1-.7l-.8-1.9Z"
      fill="currentColor"
    />
  </svg>
);

/** Claude spark mark */
export const ClaudeIcon: React.FC<IconProps> = ({ className, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 2.5v19M2.5 12h19M5.3 5.3l13.4 13.4M18.7 5.3 5.3 18.7"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <circle cx="12" cy="12" r="2.2" fill="currentColor" />
  </svg>
);

/** Codex / Terminal mark */
export const CodexIcon: React.FC<IconProps> = ({ className, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="3" y="4" width="18" height="16" rx="3.5" stroke="currentColor" strokeWidth="1.75" />
    <path d="m8 10 2.5 2L8 14m4.5 0H16" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Antigravity orbit mark */
export const AntigravityIcon: React.FC<IconProps> = ({ className, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 4 5.5 19.5c2.2-1.8 4.4-2.7 6.5-2.7s4.3.9 6.5 2.7L12 4Z"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="11.5" r="1.5" fill="currentColor" />
  </svg>
);

/** Cursor / IDE mark */
export const CursorIcon: React.FC<IconProps> = ({ className, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M5 3.5 19.5 10l-6.4 2.1L11 18.5 5 3.5Z"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
  </svg>
);

export const CopyIcon: React.FC<IconProps> = ({ className, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="9" y="9" width="11" height="11" rx="2.5" stroke="currentColor" strokeWidth="1.75" />
    <path
      d="M6 15H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v1"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
    />
  </svg>
);

export const CheckIcon: React.FC<IconProps> = ({ className, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="m5 12.5 4.5 4.5L19 7.5"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const ArrowIcon: React.FC<IconProps> = ({ className, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M19 12H5m0 0 5.5-5.5M5 12l5.5 5.5"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const DownloadFileIcon: React.FC<IconProps> = ({ className, size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M14 3H7a2.5 2.5 0 0 0-2.5 2.5v13A2.5 2.5 0 0 0 7 21h10a2.5 2.5 0 0 0 2.5-2.5V8.5L14 3Z"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path d="M14 3v5.5h5.5M12 11.5v5m0 0-2.2-2.2m2.2 2.2 2.2-2.2" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const LayersIcon: React.FC<IconProps> = ({ className, size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M12 3.5 3.5 8 12 12.5 20.5 8 12 3.5Z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
    <path d="M3.5 12.5 12 17l8.5-4.5M3.5 16.5 12 21l8.5-4.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const RefreshSparkIcon: React.FC<IconProps> = ({ className, size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M20 11a8 8 0 0 0-14.3-4.8M4 13a8 8 0 0 0 14.3 4.8" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    <path d="M5.5 3.5v3.2h3.2M18.5 20.5v-3.2h-3.2" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ShieldCheckIcon: React.FC<IconProps> = ({ className, size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 3 4.5 6.2v5.4c0 4.6 3.2 8.2 7.5 9.4 4.3-1.2 7.5-4.8 7.5-9.4V6.2L12 3Z"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path d="m9 12 2.1 2.1L15.5 9.8" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const PlayIcon: React.FC<IconProps> = ({ className, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M8 6.5v11l9.5-5.5L8 6.5Z" fill="currentColor" />
  </svg>
);

export const PauseIcon: React.FC<IconProps> = ({ className, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="6.5" y="6" width="3.8" height="12" rx="1" fill="currentColor" />
    <rect x="13.7" y="6" width="3.8" height="12" rx="1" fill="currentColor" />
  </svg>
);

export const ChevronDownIcon: React.FC<IconProps> = ({ className, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="m6.5 9.5 5.5 5.5 5.5-5.5" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const GlobeIcon: React.FC<IconProps> = ({ className, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" />
    <path d="M3.6 9h16.8M3.6 15h16.8M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

export const DeviceDesktopIcon: React.FC<IconProps> = ({ className, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="3" y="4.5" width="18" height="12" rx="2.2" stroke="currentColor" strokeWidth="1.75" />
    <path d="M8.5 20h7M12 16.5V20" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
  </svg>
);

export const DevicePhoneIcon: React.FC<IconProps> = ({ className, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="7" y="3" width="10" height="18" rx="2.5" stroke="currentColor" strokeWidth="1.75" />
    <path d="M11 17.5h2" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
  </svg>
);

export const SkillMotionIcon: React.FC<IconProps> = ({ className, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="3.5" y="5" width="17" height="14" rx="3" stroke="currentColor" strokeWidth="1.75" />
    <path d="m10 9.2 5 2.8-5 2.8V9.2Z" fill="currentColor" />
  </svg>
);

export const SkillLayoutIcon: React.FC<IconProps> = ({ className, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" stroke="currentColor" strokeWidth="1.75" />
    <path d="M3.5 9.5h17M9.5 9.5v10" stroke="currentColor" strokeWidth="1.75" />
  </svg>
);

export const SkillBrandIcon: React.FC<IconProps> = ({ className, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="9.5" cy="10" r="4.5" stroke="currentColor" strokeWidth="1.75" />
    <circle cx="15" cy="14" r="4.5" stroke="currentColor" strokeWidth="1.75" />
  </svg>
);

export const SkillScriptIcon: React.FC<IconProps> = ({ className, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M5 6.5h14M5 12h10M5 17.5h12" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" />
  </svg>
);
