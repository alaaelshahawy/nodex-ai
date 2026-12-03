import React from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Bell,
  CheckCheck,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAppState } from '../../context/AppStateContext';
import { localizeNotification } from '../../i18n/clinicalLocalization';

export const NotificationsPage: React.FC = () => {
  const {
    currentUser,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useAppState();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  if (!currentUser) return null;
  const isDoctor = currentUser.role === 'doctor';

  const visibleNotifications = notifications.filter((n) => {
    if (n.recipientRole !== currentUser.role) return false;
    if (!isDoctor && n.recipientPatientId !== currentUser.patientId) {
      return false;
    }
    return true;
  });

  const iconFor = (type: string) => {
    if (type === 'urgent')
      return <AlertOctagon className="h-5 w-5 text-[#F43F5E] shrink-0" />;
    if (type === 'warning')
      return <AlertTriangle className="h-5 w-5 text-[#F59E0B] shrink-0" />;
    if (type === 'success')
      return <CheckCircle2 className="h-5 w-5 text-[#10B981] shrink-0" />;
    return <Info className="h-5 w-5 text-[#527FEF] shrink-0" />;
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold lc-text-primary flex items-center gap-2">
            <Bell className="h-5 w-5 text-[#527FEF]" />
            <span>{t('common.notifications')}</span>
          </h1>
          <p className="text-xs lc-text-secondary mt-0.5">
            {isDoctor
              ? t('notifications.doctorSub')
              : t('notifications.patientSub')}
          </p>
        </div>

        <button
          type="button"
          onClick={markAllNotificationsRead}
          className="flex items-center gap-1.5 rounded-xl border lc-border lc-bg-card px-3.5 py-2 text-xs font-semibold lc-text-primary hover:border-[#527FEF]/50"
        >
          <CheckCheck className="h-4 w-4 text-[#10B981]" />
          <span>{t('common.markAllRead')}</span>
        </button>
      </div>

      {visibleNotifications.length === 0 ? (
        <div className="lc-bg-card border lc-border rounded-2xl p-10 text-center text-sm lc-text-secondary">
          {t('common.noNotifications')}
        </div>
      ) : (
        <div className="space-y-3">
          {visibleNotifications.map((rawN) => {
            const n = localizeNotification(rawN, i18n.language);
            return (
              <div
                key={n.id}
                onClick={() => markNotificationRead(n.id)}
                className={`lc-bg-card border rounded-2xl p-4 flex items-start justify-between gap-4 cursor-pointer transition-colors ${
                  n.read
                    ? 'lc-border opacity-80'
                    : 'border-[#527FEF]/45 bg-[#527FEF]/6'
                }`}
              >
                <div className="flex items-start gap-3">
                  {iconFor(n.type)}
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-semibold lc-text-primary">
                        {n.title}
                      </h2>
                      {!n.read && (
                        <span className="h-2 w-2 rounded-full bg-[#527FEF]" />
                      )}
                    </div>
                    <p className="text-xs lc-text-secondary mt-1">{n.message}</p>
                    <p className="text-[11px] lc-text-muted mt-1.5">
                      {n.timestamp}
                    </p>
                  </div>
                </div>

                {n.studyId && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      markNotificationRead(n.id);
                      navigate(
                        isDoctor
                          ? `/doctor/study/${n.studyId}/validate`
                          : '/patient/reports'
                      );
                    }}
                    className="shrink-0 rounded-lg bg-[#527FEF]/15 hover:bg-[#527FEF] text-[#527FEF] hover:text-white px-3 py-1.5 text-xs font-semibold transition-colors"
                  >
                    {isDoctor
                      ? t('notifications.openCase')
                      : t('notifications.viewPortal')}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
