import React from 'react';

interface IconProps {
  className?: string;
  size?: number;
}

/** Official Vodafone Cash circular emblem (authentic Vodafone 2017 vector asset) */
export const VodafoneCashLogo: React.FC<IconProps> = ({ className, size = 24 }) => (
  <img
    src="/brand/vodafone-cash-icon.svg"
    alt="فودافون كاش"
    width={size}
    height={size}
    className={className}
    decoding="async"
    style={{ width: size, height: size, objectFit: 'contain', display: 'block', flexShrink: 0 }}
  />
);

/** Official InstaPay Egypt full logo (transparent PNG from instapay.eg) */
export const InstaPayLogo: React.FC<{ className?: string; height?: number; onDark?: boolean }> = ({
  className,
  height = 20,
  onDark = false,
}) => (
  <img
    src={onDark ? '/brand/instapay-wordmark.png' : '/brand/instapay-official.png'}
    alt="إنستا باي InstaPay"
    height={height}
    className={className}
    decoding="async"
    style={{
      height,
      width: 'auto',
      objectFit: 'contain',
      display: 'block',
      flexShrink: 0,
    }}
  />
);

/** Official WhatsApp brand icon (official Wikimedia color asset & Simple Icons white asset) */
export const WhatsAppIcon: React.FC<IconProps & { variant?: 'official' | 'white' }> = ({
  className,
  size = 19,
  variant = 'official',
}) => (
  <img
    src={variant === 'white' ? '/brand/whatsapp-white.svg' : '/brand/whatsapp-official.svg'}
    alt=""
    aria-hidden="true"
    width={size}
    height={size}
    className={className}
    decoding="async"
    style={{ width: size, height: size, objectFit: 'contain', display: 'block', flexShrink: 0 }}
  />
);

function toolIcon(file: string, scale = 1): React.FC<IconProps> {
  return function ToolIcon({ className, size = 18 }) {
    return (
      <img
        src={`/brand/${file}`}
        alt=""
        width={size}
        height={size}
        className={className}
        style={{ objectFit: 'contain', flexShrink: 0, transform: `scale(${scale})` }}
      />
    );
  };
}

// The official PNGs include padding around the mark.
export const ClaudeIcon = toolIcon('claude.svg');
export const CodexIcon = toolIcon('codex.png', 1.15);
export const AntigravityIcon = toolIcon('antigravity.png', 1.35);
export const CursorIcon = toolIcon('cursor.svg');

export const CopyIcon: React.FC<IconProps> = ({ className, size = 17 }) => (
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

export const CheckIcon: React.FC<IconProps> = ({ className, size = 17 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="m5 12.5 4.5 4.5L19 7.5"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const ArrowIcon: React.FC<IconProps> = ({ className, size = 17 }) => (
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

export const DownloadFileIcon: React.FC<IconProps> = ({ className, size = 18 }) => (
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

export const PlayIcon: React.FC<IconProps> = ({ className, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M8 6.5v11l9.5-5.5L8 6.5Z" fill="currentColor" />
  </svg>
);

export const PauseIcon: React.FC<IconProps> = ({ className, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="6.5" y="6" width="3.8" height="12" rx="1" fill="currentColor" />
    <rect x="13.7" y="6" width="3.8" height="12" rx="1" fill="currentColor" />
  </svg>
);

export const ChevronDownIcon: React.FC<IconProps> = ({ className, size = 19 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="m6.5 9.5 5.5 5.5 5.5-5.5" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const SkillMotionIcon: React.FC<IconProps> = ({ className, size = 17 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="3.5" y="5" width="17" height="14" rx="3" stroke="currentColor" strokeWidth="1.75" />
    <path d="m10 9.2 5 2.8-5 2.8V9.2Z" fill="currentColor" />
  </svg>
);

export const SkillLayoutIcon: React.FC<IconProps> = ({ className, size = 17 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" stroke="currentColor" strokeWidth="1.75" />
    <path d="M3.5 9.5h17M9.5 9.5v10" stroke="currentColor" strokeWidth="1.75" />
  </svg>
);

export const SkillBrandIcon: React.FC<IconProps> = ({ className, size = 17 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="9.5" cy="10" r="4.5" stroke="currentColor" strokeWidth="1.75" />
    <circle cx="15" cy="14" r="4.5" stroke="currentColor" strokeWidth="1.75" />
  </svg>
);

export const SkillScriptIcon: React.FC<IconProps> = ({ className, size = 17 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M5 6.5h14M5 12h10M5 17.5h12" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" />
  </svg>
);

export const SearchIcon: React.FC<IconProps> = ({ className, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
    <path d="m16 16 4.2 4.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const CloseIcon: React.FC<IconProps> = ({ className, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
    />
  </svg>
);

export const LockIcon: React.FC<IconProps> = ({ className, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="5" y="11" width="14" height="9.5" rx="2.5" stroke="currentColor" strokeWidth="1.75" />
    <path
      d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
    />
  </svg>
);

export const UnlockIcon: React.FC<IconProps> = ({ className, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="5" y="11" width="14" height="9.5" rx="2.5" stroke="currentColor" strokeWidth="1.75" />
    <path
      d="M8.5 11V8a3.5 3.5 0 0 1 6.7-1.4"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
    />
  </svg>
);

export const UploadIcon: React.FC<IconProps> = ({ className, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 15.5V5.5m0 0-3.8 3.8M12 5.5l3.8 3.8"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M4.5 15.5v2A2.5 2.5 0 0 0 7 20h10a2.5 2.5 0 0 0 2.5-2.5v-2"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
    />
  </svg>
);

export const RefreshIcon: React.FC<IconProps> = ({ className, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M20 12a8 8 0 1 1-2.34-5.66L20 8.5M20 4v4.5h-4.5"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const PlusIcon: React.FC<IconProps> = ({ className, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 5v14M5 12h14"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
    />
  </svg>
);

export const LogOutIcon: React.FC<IconProps> = ({ className, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M15 4H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8M10 12h10m0 0-3.2-3.2M20 12l-3.2 3.2"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

