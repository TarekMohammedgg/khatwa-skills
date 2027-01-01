import React from 'react';
import { SITE_CONFIG } from '../config/site';
import type { PaymentStatusSnapshot, SavedTrackedRequest } from '../lib/tracking';
import { WhatsAppIcon } from './Icons';

interface PaymentTrackerProps {
  trackedRequests: SavedTrackedRequest[];
  statusesById: Record<string, PaymentStatusSnapshot>;
  errorsById: Record<string, string>;
  refreshing: boolean;
  onRefresh: () => void;
  onDismiss: (requestId: string) => void;
  hasActiveSession: boolean;
}

function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 16);
  }
}

export const PaymentTracker: React.FC<PaymentTrackerProps> = ({
  trackedRequests,
  statusesById,
  errorsById,
  refreshing,
  onRefresh,
  onDismiss,
  hasActiveSession,
}) => {
  if (trackedRequests.length === 0) return null;

  return (
    <div className="payment-tracker" role="region" aria-label="متابعة حالة طلبات الدفع">
      <div className="payment-tracker-head">
        <div>
          <strong>متابعة طلباتك</strong>
          <p>بنحفظ كود المتابعة العشوائي فقط على جهازك (بدون رقم موبايل أو اسم أو كود تفعيل).</p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="btn-secondary btn-sm"
        >
          {refreshing ? 'جاري التحديث...' : 'تحديث الحالة'}
        </button>
      </div>

      <ul className="payment-tracker-list">
        {trackedRequests.map((entry) => {
          const snapshot = statusesById[entry.requestId];
          const errorMsg = errorsById[entry.requestId];
          const status = snapshot?.status;
          const shortRef = entry.requestId.slice(0, 8).toUpperCase();

          return (
            <li key={entry.requestId} className="payment-tracker-item">
              <div className="payment-tracker-top">
                <div className="payment-tracker-ref">
                  <span>طلب</span>
                  <code dir="ltr">#{shortRef}</code>
                  {snapshot && (
                    <span
                      className={`manifest-pill ${
                        status === 'approved'
                          ? 'is-ready'
                          : status === 'rejected'
                            ? 'is-rejected'
                            : 'is-soon'
                      }`}
                    >
                      {status === 'approved'
                        ? 'تمت الموافقة'
                        : status === 'rejected'
                          ? 'مرفوض'
                          : 'قيد المراجعة'}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onDismiss(entry.requestId)}
                  className="payment-tracker-dismiss"
                  aria-label={`إخفاء متابعة الطلب ${shortRef}`}
                >
                  إخفاء
                </button>
              </div>

              {snapshot ? (
                <>
                  <div className="payment-tracker-meta">
                    <span>
                      {snapshot.skillTitles.length > 0
                        ? snapshot.skillTitles.join('، ')
                        : 'المهارات المطلوبة'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <strong>{snapshot.amountEgp} ج.م</strong>
                    <span aria-hidden="true">·</span>
                    <span>
                      {snapshot.paymentMethod === 'instapay' ? 'إنستا باي' : 'فودافون كاش'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatShortDate(snapshot.reviewedAt || snapshot.createdAt)}</span>
                  </div>

                  {status === 'pending' && (
                    <p className="payment-tracker-note is-pending">
                      الطلب وصل ولسه مستني مراجعة التحويل الفعلي يدوياً من الإدارة. التفعيل بيحصل بعد التأكد من وصول المبلغ.
                    </p>
                  )}
                  {status === 'approved' && (
                    <p className="payment-tracker-note is-approved">
                      {hasActiveSession
                        ? 'تمت الموافقة وتحديث مكتبتك! تقدر تحمّل مهاراتك المفعّلة من قسم مكتبتك فوق.'
                        : 'تمت الموافقة على الطلب. ادخل رقم موبايلك وكود التفعيل اللي استلمته على واتساب من «مشترياتي» لتحميل مهاراتك.'}
                    </p>
                  )}
                  {status === 'rejected' && (
                    <div className="payment-tracker-note is-rejected">
                      <p>
                        الطلب ده اترفض بعد المراجعة. لو في خطأ أو عايز تبعت سكرين أوضح، راسلنا على واتساب أو ارفع إيصال جديد.
                      </p>
                      <a
                        href={`https://wa.me/${SITE_CONFIG.whatsappInternational}?text=${encodeURIComponent(
                          `أهلاً خطوة، بخصوص طلب المتابعة #${shortRef} اللي اترفض على الموقع، ممكن أراجع معاكم السبب أو أبعت سكرين أوضح؟`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-whatsapp-sm"
                      >
                        <WhatsAppIcon size={14} variant="white" />
                        <span>تواصل على واتساب</span>
                      </a>
                    </div>
                  )}
                </>
              ) : errorMsg ? (
                <p className="payment-tracker-note is-pending">{errorMsg}</p>
              ) : (
                <p className="payment-tracker-note is-pending">جاري جلب حالة الطلب...</p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};
