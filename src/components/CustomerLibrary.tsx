import React, { useMemo, useState } from 'react';
import type { SkillItem } from '../config/skills';
import { requestSkillDownload, type BuyerAccessSession } from '../lib/access';
import { ArrowIcon, DownloadFileIcon, UnlockIcon } from './Icons';
import { ProviderGuide } from './ProviderGuide';

interface CustomerLibraryProps {
  skills: SkillItem[];
  buyerSession: BuyerAccessSession;
  refreshing: boolean;
  onRefreshAccess: () => void;
  onSignOut: () => void;
  onRevoked: (message: string) => void;
  onGoToOffer: () => void;
}

function getOwnedPackageLabel(count: number): string {
  if (count <= 0) return 'لا توجد مهارات مفعّلة حالياً';
  if (count === 1) return 'مهارة واحدة مفعّلة';
  if (count === 2) return 'مهارتين مفعّلتين';
  return `${count} مهارات مفعّلة`;
}

export const CustomerLibrary: React.FC<CustomerLibraryProps> = ({
  skills,
  buyerSession,
  refreshing,
  onRefreshAccess,
  onSignOut,
  onRevoked,
  onGoToOffer,
}) => {
  const [busySkillId, setBusySkillId] = useState<string | null>(null);
  const [openGuideSkillId, setOpenGuideSkillId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const ownedSet = useMemo(
    () => new Set(buyerSession.ownedSkillIds),
    [buyerSession.ownedSkillIds]
  );

  // Derive owned list strictly from ownedSkillIds only.
  const ownedSkills = useMemo(
    () => skills.filter((s) => ownedSet.has(s.id)),
    [skills, ownedSet]
  );

  const unownedAvailableCount = useMemo(
    () => skills.filter((s) => s.status === 'available' && !ownedSet.has(s.id)).length,
    [skills, ownedSet]
  );

  const handleDownload = async (skill: SkillItem) => {
    setErrorMsg(null);
    setBusySkillId(skill.id);
    const result = await requestSkillDownload(buyerSession.token, skill.fileName, skill.id);
    setBusySkillId(null);

    if (!result.ok) {
      if (result.expired) {
        onRevoked(result.error);
        return;
      }
      if (result.notEntitled) {
        onRefreshAccess();
      }
      setErrorMsg(result.error);
      return;
    }

    setOpenGuideSkillId(skill.id);
    window.location.assign(result.downloadUrl);
  };

  return (
    <div id="my-library" className="customer-library" role="region" aria-label="مكتبة المهارات المفعّلة">
      <div className="customer-library-head">
        <div className="customer-library-title-wrap">
          <span className="customer-library-badge">
            <UnlockIcon size={14} />
            <span>{getOwnedPackageLabel(buyerSession.ownedSkillIds.length)}</span>
          </span>
          <h3>
            {buyerSession.fullName ? `أهلاً يا ${buyerSession.fullName}` : 'مكتبتك المفعّلة'}
          </h3>
          <p className="customer-library-sub">
            الحساب المفعّل: <code dir="ltr">{buyerSession.phone}</code> · التحميل والتركيب محسوبين من المهارات المفعّلة فعلياً فقط.
          </p>
        </div>

        <div className="customer-library-actions">
          <button
            type="button"
            disabled={refreshing}
            onClick={onRefreshAccess}
            className="btn-secondary btn-sm"
          >
            {refreshing ? 'جاري التحديث...' : 'تحديث المكتبة'}
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="buyer-signout-link customer-signout-btn"
          >
            خروج
          </button>
        </div>
      </div>

      {errorMsg && <p className="verify-error-text customer-library-error">{errorMsg}</p>}

      {ownedSkills.length === 0 ? (
        <div className="customer-library-empty">
          <p>مفيش مهارات مفعّلة بالكود ده حاليًا. لو معاك كود طلب تاني، سجّل خروج واستخدمه لفتح ملفاته.</p>
          <button type="button" onClick={onGoToOffer} className="btn-primary btn-sm">
            <span>اختار مهارة واطلبها</span>
            <ArrowIcon size={14} />
          </button>
        </div>
      ) : (
        <ul className="customer-owned-list">
          {ownedSkills.map((skill) => {
            const isGuideOpen = openGuideSkillId === skill.id;
            const isDownloading = busySkillId === skill.id;
            return (
              <li key={skill.id} className="customer-owned-card">
                <div className="customer-owned-row">
                  <div className="customer-owned-info">
                    <div className="customer-owned-name-line">
                      <strong>{skill.shortTitle || skill.title}</strong>
                      <span className="manifest-pill is-ready">مفعّلة</span>
                    </div>
                    <span className="customer-owned-full">{skill.title}</span>
                  </div>

                  <div className="customer-owned-btns">
                    <button
                      type="button"
                      disabled={isDownloading}
                      onClick={() => void handleDownload(skill)}
                      className="btn-primary btn-sm"
                    >
                      <DownloadFileIcon size={15} />
                      <span>{isDownloading ? 'جاري التجهيز...' : 'حمّل الملف'}</span>
                    </button>
                    <button
                      type="button"
                      aria-expanded={isGuideOpen}
                      onClick={() =>
                        setOpenGuideSkillId((prev) => (prev === skill.id ? null : skill.id))
                      }
                      className={`btn-secondary btn-sm ${isGuideOpen ? 'is-active-guide' : ''}`}
                    >
                      <span>{isGuideOpen ? 'إخفاء الشرح' : 'طريقة التركيب'}</span>
                    </button>
                  </div>
                </div>

                {isGuideOpen && (
                  <ProviderGuide
                    skill={skill}
                    compact
                    downloadBusy={isDownloading}
                    onDownload={() => void handleDownload(skill)}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}

      <div className="customer-library-foot">
        {unownedAvailableCount > 0 ? (
          <>
            <span>
              متاح تضيف {unownedAvailableCount === 1 ? 'مهارة واحدة تانية' : `${unownedAvailableCount} مهارات تانية`} في طلب جديد.
            </span>
            <button type="button" onClick={onGoToOffer} className="customer-add-more-btn">
              <span>أضف مهارات لباقتك</span>
              <ArrowIcon size={14} />
            </button>
          </>
        ) : (
          <span>كل المهارات المتاحة حالياً مفعّلة في مكتبتك بالفعل.</span>
        )}
      </div>
    </div>
  );
};
