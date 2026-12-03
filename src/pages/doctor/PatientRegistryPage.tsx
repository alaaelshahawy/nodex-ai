import React, { useState } from 'react';
import { FolderOpen, Search, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { StatusBadge } from '../../components/common/Badges';
import { useAppState } from '../../context/AppStateContext';
import {
  localizeModality,
  localizePatient,
  localizePatientName,
  localizeSex,
} from '../../i18n/clinicalLocalization';

export const PatientRegistryPage: React.FC = () => {
  const { patients, studies } = useAppState();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const filtered = patients.filter((p) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const arName = localizePatientName(p.name, 'ar').toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      arName.includes(q) ||
      p.id.toLowerCase().includes(q) ||
      p.mrn.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold lc-text-primary">
            {t('doctorPages.registryTitle')}
          </h1>
          <p className="text-xs lc-text-secondary mt-0.5">
            {t('doctorPages.registrySub')}
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute start-3.5 top-1/2 -translate-y-1/2 h-4 w-4 lc-text-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('doctorPages.registrySearch')}
            className="w-full rounded-xl lc-bg-card border lc-border ps-10 pe-4 py-2 text-xs lc-text-primary focus:outline-none focus:border-[#527FEF]"
          />
        </div>
      </div>

      <div className="space-y-4">
        {filtered.map((rawPat) => {
          const pat = localizePatient(rawPat, i18n.language);
          const patStudies = studies.filter((s) => s.patientId === pat.id);
          return (
            <div
              key={pat.id}
              className="lc-bg-card border lc-border rounded-2xl p-5 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-[#527FEF]/15 border border-[#527FEF]/35 flex items-center justify-center text-[#527FEF]">
                    <User className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold lc-text-primary">
                      {pat.name}{' '}
                      <span className="font-mono-clinical text-xs font-normal lc-text-muted">
                        ({pat.id} • {pat.mrn})
                      </span>
                    </h2>
                    <p className="text-xs lc-text-secondary">
                      {pat.age}
                      {t('common.yearsShort')}{' '}
                      {localizeSex(pat.sex, i18n.language)} •{' '}
                      {t('doctorPages.dob', { dob: pat.dob })} •{' '}
                      {pat.smokingHistory}
                    </p>
                  </div>
                </div>
                <span className="text-xs lc-text-muted">
                  {t('doctorPages.referring', { name: pat.primaryPhysician })}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {patStudies.map((st) => (
                  <div
                    key={st.id}
                    className="rounded-xl lc-bg-elevated border lc-border p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold font-mono-clinical lc-text-primary">
                        {st.id} ({st.studyDate})
                      </p>
                      <p className="text-[11px] lc-text-secondary truncate">
                        {localizeModality(st.modality, i18n.language)}
                      </p>
                      <div className="mt-1.5">
                        <StatusBadge status={st.status} />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          st.validationCompleted
                            ? `/doctor/study/${st.id}/workstation`
                            : `/doctor/study/${st.id}/validate`
                        )
                      }
                      className="shrink-0 flex items-center gap-1.5 rounded-lg bg-[#527FEF]/15 hover:bg-[#527FEF] text-[#527FEF] hover:text-white px-3 py-1.5 text-xs font-semibold transition-colors"
                    >
                      <FolderOpen className="h-3.5 w-3.5" />
                      <span>{t('common.open')}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
