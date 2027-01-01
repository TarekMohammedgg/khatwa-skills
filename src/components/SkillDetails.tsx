import { lazy, Suspense, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { SkillItem } from '../config/skills';
import { getSkillRuntimeInfo } from '../config/providerGuides';
import {
  ArrowIcon,
  CheckIcon,
  ChevronDownIcon,
  CloseIcon,
  CopyIcon,
  DownloadFileIcon,
  PlayIcon,
} from './Icons';

const LazyRemotionPlayer = lazy(() =>
  import('./SkillRemotionFallback').then((m) => ({ default: m.SkillRemotionPlayer }))
);

function SkillPreview({ skill, autoPlay }: { skill: SkillItem; autoPlay: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(autoPlay || !skill.videoPoster);
  const [failed, setFailed] = useState(false);
  const play = () => {
    const player = video.current;
    if (!player) return;
    if (failed) player.load();
    setFailed(false);
    setStarted(true);
    player.focus();
    player.play().catch(() => {
      if (player.error) setFailed(true);
    });
  };

  return (
    <div className="skill-preview" dir="ltr">
      {skill.videoSrc ? (
        <>
          {skill.videoPoster && <img className="skill-preview-glow" src={skill.videoPoster} alt="" />}
          <video
            ref={video}
            tabIndex={started && !failed ? 0 : -1}
            src={skill.videoSrc}
            poster={skill.videoPoster}
            aria-label={`مثال من مهارة ${skill.shortTitle}`}
            controls={started && !failed}
            autoPlay={autoPlay}
            playsInline
            preload={started ? 'metadata' : 'none'}
            onError={() => setFailed(true)}
          />
          {(!started || failed) && (
            <button
              type="button"
              className="skill-preview-play"
              onClick={play}
              aria-label={failed ? 'حاول تشغيل الفيديو تاني' : 'تشغيل الفيديو'}
            >
              {failed ? <span dir="rtl">الفيديو ما اشتغلش. حاول تاني</span> : <PlayIcon size={40} />}
            </button>
          )}
        </>
      ) : (
        <Suspense fallback={<span role="status">بنجهّز المعاينة…</span>}>
          <LazyRemotionPlayer skill={skill} autoPlay={autoPlay} />
        </Suspense>
      )}
    </div>
  );
}

function ExamplePrompt({ text }: { text: string }) {
  const [feedback, setFeedback] = useState<'done' | 'failed' | null>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setFeedback('done');
    } catch {
      setFeedback('failed');
    }
  };
  return (
    <div className="skill-example">
      <div>
        <strong>مثال لأول رسالة بعد التثبيت</strong>
        <button type="button" onClick={copy} aria-live="polite">
          {feedback === 'done' ? (
            <>
              <CheckIcon /> اتنسخ
            </>
          ) : (
            <>
              <CopyIcon /> نسخ
            </>
          )}
        </button>
      </div>
      <p>
        {text.split(/(\/[a-zA-Z][\w-]*)/g).map((part, i) =>
          i % 2 ? (
            <bdi key={i} dir="ltr">
              {part}
            </bdi>
          ) : (
            part
          )
        )}
      </p>
      {feedback === 'failed' && <small role="alert">حدّد الرسالة وانسخها يدويًا.</small>}
    </div>
  );
}

interface SkillDetailsProps {
  skill: SkillItem;
  skills: SkillItem[];
  onNavigate: (skill: SkillItem) => void;
  onClose: () => void;
  autoPlay: boolean;
  owned: boolean;
  children: ReactNode;
  actions: ReactNode;
}

export function SkillDetails({
  skill,
  skills,
  onNavigate,
  onClose,
  autoPlay,
  owned,
  children,
  actions,
}: SkillDetailsProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const index = skills.findIndex((item) => item.id === skill.id);
  const runtime = getSkillRuntimeInfo(skill.id);
  const [name, description] = skill.title.split(/ — (.*)/s);
  const navigate = (step: number) => onNavigate(skills[(index + step + skills.length) % skills.length]);

  useLayoutEffect(() => {
    const element = dialog.current!;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    element.showModal();
    return () => {
      document.body.style.overflow = overflow;
      element.close();
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      className="skill-dialog"
      aria-labelledby="skill-detail-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={(event) => {
        if (
          skills.length < 2 ||
          event.altKey ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          (event.target as HTMLElement).closest('input,video,.skill-preview,.provider-guide')
        )
          return;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          navigate(event.key === 'ArrowLeft' ? 1 : -1);
        }
      }}
    >
      <div className="skill-sheet">
        <header className="skill-nav">
          {skills.length > 1 && (
            <>
              <button type="button" onClick={() => navigate(-1)} aria-label="المهارة السابقة">
                <ArrowIcon className="skill-previous" size={21} />
              </button>
              <span>
                {index + 1} من {skills.length}
              </span>
              <button type="button" onClick={() => navigate(1)} aria-label="المهارة التالية">
                <ArrowIcon size={21} />
              </button>
            </>
          )}
          <button type="button" className="skill-close" onClick={onClose} aria-label="إغلاق التفاصيل">
            <CloseIcon size={20} />
          </button>
        </header>

        <div key={skill.id} className="skill-reading">
          <SkillPreview skill={skill} autoPlay={autoPlay} />
          <div className="skill-copy">
            <h2 id="skill-detail-title" aria-live="polite">
              {name}
              {description && <span> — {description}</span>}
            </h2>
            <p>{skill.summary}</p>
            {!owned && (
              <>
                {skill.examplePrompt && <ExamplePrompt text={skill.examplePrompt} />}
                {skill.deliverable && (
                  <details>
                    <summary>
                      <DownloadFileIcon size={20} />
                      هتستلم إيه؟
                      <ChevronDownIcon />
                    </summary>
                    <p>{skill.deliverable}</p>
                  </details>
                )}
                <details>
                  <summary>
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <rect x="3" y="4" width="18" height="13" rx="2" />
                      <path d="M12 17v4m-4 0h8" />
                    </svg>
                    {runtime.needsComputerForRender ? 'التصدير محتاج كمبيوتر' : 'متطلبات التشغيل'}
                    <ChevronDownIcon />
                  </summary>
                  <p>{runtime.summary}</p>
                </details>
              </>
            )}
            {children}
          </div>
        </div>
        <footer className="skill-actions">{actions}</footer>
      </div>
    </dialog>
  );
}
