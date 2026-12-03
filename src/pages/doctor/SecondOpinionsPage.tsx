import React, { useState } from 'react';
import { CheckCircle2, Clock, MessageSquarePlus, Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { UrgencyBadge } from '../../components/common/Badges';
import { useAppState } from '../../context/AppStateContext';
import {
  localizeDoctorName,
  localizePatientName,
  localizeSecondOpinion,
  localizeSpecialty,
} from '../../i18n/clinicalLocalization';
import type { UrgencyLevel } from '../../types/clinical';

export const SecondOpinionsPage: React.FC = () => {
  const { studies, secondOpinions, createSecondOpinion } = useAppState();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const [studyId, setStudyId] = useState(studies[0]?.id ?? '');
  const [consultantName, setConsultantName] = useState(
    'Dr. Marcus Thorne, MD'
  );
  const [consultantSpecialty, setConsultantSpecialty] = useState(
    'Pulmonary & Interventional Radiology'
  );
  const [urgency, setUrgency] = useState<UrgencyLevel>('High');
  const [reason, setReason] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studyId || !reason.trim()) return;
    createSecondOpinion({
      studyId,
      consultantName,
      consultantSpecialty,
      reason: reason.trim(),
      urgency,
    });
    setReason('');
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold lc-text-primary">
          {t('doctorPages.secondOpinionTitle')}
        </h1>
        <p className="text-xs lc-text-secondary mt-0.5">
          {t('doctorPages.secondOpinionSub')}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 lc-bg-card border lc-border rounded-2xl p-5 space-y-4 h-fit"
        >
          <h2 className="text-sm font-semibold lc-text-primary flex items-center gap-2">
            <MessageSquarePlus className="h-4 w-4 text-[#527FEF]" />
            <span>{t('doctorPages.requestSecondOpinion')}</span>
          </h2>

          <div>
            <label className="block text-xs font-medium lc-text-secondary mb-1">
              {t('doctorPages.selectCtCase')}
            </label>
            <select
              value={studyId}
              onChange={(e) => setStudyId(e.target.value)}
              className="w-full rounded-xl lc-bg-input border lc-border px-3 py-2 text-xs lc-text-primary"
            >
              {studies.map((s) => (
                <option key={s.id} value={s.id}>
                  {localizePatientName(s.patientName, i18n.language)} — {s.id} (
                  {t(`urgency.${s.urgency}`)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium lc-text-secondary mb-1">
              {t('doctorPages.consultingSpecialist')}
            </label>
            <select
              value={consultantName}
              onChange={(e) => {
                setConsultantName(e.target.value);
                setConsultantSpecialty(
                  e.target.value.includes('Thorne')
                    ? 'Pulmonary & Interventional Radiology'
                    : 'Thoracic Oncology Imaging'
                );
              }}
              className="w-full rounded-xl lc-bg-input border lc-border px-3 py-2 text-xs lc-text-primary"
            >
              <option value="Dr. Marcus Thorne, MD">
                {localizeDoctorName('Dr. Marcus Thorne, MD', i18n.language)} (
                {localizeSpecialty(
                  'Pulmonary & Interventional Radiology',
                  i18n.language
                )}
                )
              </option>
              <option value="Dr. Priya Nair, MD">
                {localizeDoctorName('Dr. Priya Nair, MD', i18n.language)} (
                {localizeSpecialty('Thoracic Oncology Imaging', i18n.language)})
              </option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium lc-text-secondary mb-1">
              {t('doctorPages.consultationUrgency')}
            </label>
            <select
              value={urgency}
              onChange={(e) => setUrgency(e.target.value as UrgencyLevel)}
              className="w-full rounded-xl lc-bg-input border lc-border px-3 py-2 text-xs lc-text-primary"
            >
              <option value="Critical">{t('urgency.Critical')}</option>
              <option value="High">{t('urgency.High')}</option>
              <option value="Routine">{t('urgency.Routine')}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium lc-text-secondary mb-1">
              {t('doctorPages.reviewFocus')}
            </label>
            <textarea
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t('doctorPages.reviewFocusPlaceholder')}
              className="w-full rounded-xl lc-bg-input border lc-border px-3 py-2 text-xs lc-text-primary focus:outline-none focus:border-[#527FEF]"
            />
          </div>

          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#527FEF] hover:bg-[#6A94FF] py-2.5 text-xs font-semibold text-white"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{t('doctorPages.submitRequest')}</span>
          </button>
        </form>

        <div className="lg:col-span-7 space-y-3">
          {secondOpinions.map((rawReq) => {
            const req = localizeSecondOpinion(rawReq, i18n.language);
            return (
              <div
                key={req.id}
                className="lc-bg-card border lc-border rounded-2xl p-5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold lc-text-primary">
                      {req.patientName}
                    </span>
                    <span className="text-xs font-mono-clinical lc-text-muted">
                      {req.studyId}
                    </span>
                    <UrgencyBadge urgency={req.urgency} />
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      req.status === 'Feedback Received'
                        ? 'bg-[#10B981]/15 text-[#10B981]'
                        : 'bg-[#F59E0B]/15 text-[#F59E0B]'
                    }`}
                  >
                    {req.status === 'Feedback Received' ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <Clock className="h-3 w-3" />
                    )}
                    {req.status === 'Feedback Received'
                      ? t('doctorPages.feedbackReceived')
                      : t('doctorPages.pendingReview')}
                  </span>
                </div>

                <p className="text-xs lc-text-secondary">
                  {t('doctorPages.consultantLabel')}{' '}
                  <strong className="lc-text-primary">
                    {req.consultantName}
                  </strong>{' '}
                  ({req.consultantSpecialty}) •{' '}
                  {t('doctorPages.requestedLabel', { date: req.requestedAt })}
                </p>

                <p className="text-xs lc-text-primary leading-relaxed">
                  {req.reason}
                </p>

                {req.consultantNote && (
                  <div className="rounded-xl bg-[#10B981]/10 border border-[#10B981]/30 p-3 text-xs">
                    <p className="font-semibold text-[#10B981] mb-0.5">
                      {t('doctorPages.specialistFeedback')}
                    </p>
                    <p className="lc-text-secondary">{req.consultantNote}</p>
                  </div>
                )}

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/doctor/study/${req.studyId}/workstation`)
                    }
                    className="text-xs font-semibold text-[#527FEF] hover:underline"
                  >
                    {t('doctorPages.openInWorkstation')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
