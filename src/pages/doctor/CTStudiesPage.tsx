import React, { useState } from 'react';
import { Monitor, Search, ShieldCheck, UploadCloud } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
  LungRADSBadge,
  StatusBadge,
  UrgencyBadge,
} from '../../components/common/Badges';
import { UploadCTModal } from '../../components/doctor/UploadCTModal';
import { useAppState } from '../../context/AppStateContext';
import {
  localizeModality,
  localizePatientName,
} from '../../i18n/clinicalLocalization';

export const CTStudiesPage: React.FC = () => {
  const { studies } = useAppState();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);

  const filtered = studies.filter((s) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const arName = localizePatientName(s.patientName, 'ar').toLowerCase();
    return (
      s.patientName.toLowerCase().includes(q) ||
      arName.includes(q) ||
      s.id.toLowerCase().includes(q) ||
      s.modality.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold lc-text-primary">
            {t('doctorPages.studiesTitle')}
          </h1>
          <p className="text-xs lc-text-secondary mt-0.5">
            {t('doctorPages.studiesSub')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setUploadOpen(true)}
          className="flex items-center gap-2 rounded-xl bg-[#527FEF] hover:bg-[#6A94FF] px-4 py-2 text-xs font-semibold text-white"
        >
          <UploadCloud className="h-4 w-4" />
          <span>{t('dashboard.uploadDemoCt')}</span>
        </button>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute start-3.5 top-1/2 -translate-y-1/2 h-4 w-4 lc-text-muted" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('doctorPages.studiesSearch')}
          className="w-full rounded-xl lc-bg-card border lc-border ps-10 pe-4 py-2 text-xs lc-text-primary focus:outline-none focus:border-[#527FEF]"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((s) => (
          <div
            key={s.id}
            className="lc-bg-card border lc-border rounded-2xl p-4 space-y-3 flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold lc-text-primary">
                      {localizePatientName(s.patientName, i18n.language)}
                    </span>
                    <span className="text-xs font-mono-clinical lc-text-muted">
                      ({s.patientId})
                    </span>
                  </div>
                  <p className="text-xs font-mono-clinical lc-text-secondary mt-0.5">
                    {s.id} • {s.studyDate} • {s.sliceCount} {t('common.slices')}{' '}
                    ({s.sliceThicknessMm} {t('common.mm')})
                  </p>
                </div>
                <UrgencyBadge urgency={s.urgency} />
              </div>

              <p className="text-xs lc-text-secondary">
                {localizeModality(s.modality, i18n.language)}
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={s.status} />
                {s.nodules[0] && (
                  <LungRADSBadge category={s.nodules[0].lungRads} />
                )}
                {s.priorStudy && (
                  <span className="rounded-md bg-[#A69AF5]/15 text-[#A69AF5] px-2 py-0.5 text-[11px] font-medium">
                    {t('doctorPages.priorAvailableBadge')}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t lc-border">
              <button
                type="button"
                onClick={() => navigate(`/doctor/study/${s.id}/validate`)}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border lc-border lc-bg-elevated py-2 text-xs font-semibold lc-text-primary hover:border-[#527FEF]/50"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#527FEF]" />
                <span>{t('doctorPages.validateBtn')}</span>
              </button>
              <button
                type="button"
                disabled={!s.validationCompleted}
                onClick={() => navigate(`/doctor/study/${s.id}/workstation`)}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-[#527FEF] hover:bg-[#6A94FF] disabled:opacity-40 py-2 text-xs font-semibold text-white"
              >
                <Monitor className="h-3.5 w-3.5" />
                <span>{t('doctorPages.workstationBtn')}</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      <UploadCTModal open={uploadOpen} onClose={() => setUploadOpen(false)} />
    </div>
  );
};
