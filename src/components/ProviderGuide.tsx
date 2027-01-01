import React, { useState } from 'react';
import { getSkillRuntimeInfo, PROVIDER_GUIDES, type ProviderId } from '../config/providerGuides';
import type { SkillItem } from '../config/skills';
import { AntigravityIcon, CheckIcon, ClaudeIcon, CodexIcon, CopyIcon, DownloadFileIcon } from './Icons';

interface ProviderGuideProps {
  skill: SkillItem;
  onDownload?: () => void;
  downloadBusy?: boolean;
  compact?: boolean;
}

function renderProviderIcon(id: ProviderId) {
  if (id === 'claude') return <ClaudeIcon size={15} />;
  if (id === 'antigravity') return <AntigravityIcon size={15} />;
  return <CodexIcon size={15} />;
}

export const ProviderGuide: React.FC<ProviderGuideProps> = ({
  skill,
  onDownload,
  downloadBusy = false,
  compact = false,
}) => {
  const [provider, setProvider] = useState<ProviderId>('claude');
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const activeGuide =
    PROVIDER_GUIDES.find((item) => item.id === provider) ?? PROVIDER_GUIDES[0];
  const runtimeInfo = getSkillRuntimeInfo(skill.id);
  const starterText =
    skill.examplePrompt ||
    `عايز أستخدم مهارة ${skill.shortTitle || skill.title} عشان أعمل ريل جاهز، ابدأ معايا خطوة بخطوة.`;

  const handleCopyStarter = async () => {
    try {
      await navigator.clipboard.writeText(starterText);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = starterText;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedPrompt(true);
    window.setTimeout(() => setCopiedPrompt(false), 1800);
  };

  return (
    <div className={`provider-guide ${compact ? 'is-compact' : ''}`}>
      <div className="provider-guide-head">
        <div>
          <strong>طريقة تركيب وتشغيل «{skill.shortTitle || skill.title}»</strong>
          <p>
            اختار المزوّد اللي شغال عليه وشوف خطوات التركيب اليدوي. الملف:{' '}
            <code className="inline-code">{skill.fileName}</code>
          </p>
        </div>
        {onDownload && (
          <button
            type="button"
            disabled={downloadBusy}
            onClick={onDownload}
            className="btn-primary btn-sm provider-guide-dl-btn"
          >
            <DownloadFileIcon size={15} />
            <span>{downloadBusy ? 'جاري التجهيز...' : 'حمّل الملف'}</span>
          </button>
        )}
      </div>

      <div className="provider-tabs" role="tablist" aria-label="اختار أداة الذكاء الاصطناعي">
        {PROVIDER_GUIDES.map((item) => {
          const isActive = item.id === provider;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setProvider(item.id)}
              className={`provider-tab-btn ${isActive ? 'is-active' : ''}`}
            >
              {renderProviderIcon(item.id)}
              <bdi dir="ltr">{item.label}</bdi>
            </button>
          );
        })}
      </div>

      <div className="provider-guide-panel" role="tabpanel">
        <span className="provider-guide-sub">{activeGuide.subtitle}</span>
        <ol className="provider-guide-steps">
          {activeGuide.steps.map((step, idx) => (
            <li key={`${activeGuide.id}-${idx}`}>
              <span className="provider-step-num" aria-hidden="true">
                {idx + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>

        <div className="provider-runtime-box">
          <div className="provider-runtime-head">
            <strong>متى تحتاج كمبيوتر؟</strong>
            <span className="provider-runtime-tools" dir="ltr">
              {runtimeInfo.tools}
            </span>
          </div>
          <p>{activeGuide.runtimeSummary}</p>
          <p className="provider-runtime-skill">{runtimeInfo.summary}</p>
        </div>

        <div className="provider-starter-box">
          <div className="provider-starter-head">
            <span>جملة بداية جاهزة (اختياري):</span>
            <button
              type="button"
              onClick={() => void handleCopyStarter()}
              className="provider-copy-btn"
            >
              {copiedPrompt ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
              <span>{copiedPrompt ? 'اتنسخت' : 'انسخ'}</span>
            </button>
          </div>
          <p className="provider-starter-text">{starterText}</p>
        </div>

        <p className="provider-guide-note">{activeGuide.note}</p>
      </div>
    </div>
  );
};
