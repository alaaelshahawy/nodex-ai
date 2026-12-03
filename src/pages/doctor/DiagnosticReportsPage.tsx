import React, { useState } from 'react';
import { Download, FileEdit, Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { LungRADSBadge, StatusBadge } from '../../components/common/Badges';
import { useAppState } from '../../context/AppStateContext';
import { localizePatientName } from '../../i18n/clinicalLocalization';
import { reportService } from '../../services/reportService';

export const DiagnosticReportsPage: React.FC = () => {
  const { studies, releaseReportToPatient } = useAppState();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<
    'ALL' | 'PENDING' | 'APPROVED' | 'RELEASED'
  >('ALL');

  const filtered = studies.filter((s) => {
    if (filter === 'PENDING') {
      return (
        s.report.status === 'Not Started' ||
        s.report.status === 'AI Draft' ||
        s.report.status === 'Doctor Edited' ||
        s.report.status === 'Verified'
      );
    }
    if (filter === 'APPROVED') return s.report.status === 'Approved';
    if (filter === 'RELEASED') return s.report.status === 'Released to Patient';
    return true;
  });

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold lc-text-primary">
            {t('doctorPages.reportsTitle')}
          </h1>
          <p className="text-xs lc-text-secondary mt-0.5">
            {t('doctorPages.reportsSub')}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl lc-bg-card border lc-border p-1">
          {(
            [
              { id: 'ALL', label: t('doctorPages.filterAll') },
              { id: 'PENDING', label: t('doctorPages.filterPending') },
              { id: 'APPROVED', label: t('doctorPages.filterApproved') },
              { id: 'RELEASED', label: t('doctorPages.filterReleased') },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                filter === tab.id
                  ? 'bg-[#527FEF] text-white'
                  : 'lc-text-secondary hover:lc-text-primary'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="lc-bg-card border lc-border rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse text-xs">
            <thead>
              <tr className="border-b lc-border lc-bg-elevated/60 text-[11px] uppercase tracking-wider lc-text-secondary">
                <th className="py-3 px-4 text-start">{t('workflow.report.short')}</th>
                <th className="py-3 px-4 text-start">{t('validation.patient')}</th>
                <th className="py-3 px-4 text-start">{t('dashboard.table.studyDate')}</th>
                <th className="py-3 px-4 text-start">{t('dashboard.table.lungRads')}</th>
                <th className="py-3 px-4 text-start">{t('dashboard.table.caseStatus')}</th>
                <th className="py-3 px-4 text-start">{t('workflow.approval.short')}</th>
                <th className="py-3 px-4 text-end">{t('dashboard.table.action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y lc-border">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-[#527FEF]/6">
                  <td className="py-3 px-4">
                    <p className="font-semibold lc-text-primary">
                      {s.report.title}
                    </p>
                    <p className="font-mono-clinical text-[11px] lc-text-muted">
                      {s.report.id} • {s.id}
                    </p>
                  </td>
                  <td className="py-3 px-4 font-medium lc-text-primary">
                    {localizePatientName(s.patientName, i18n.language)}
                  </td>
                  <td className="py-3 px-4 font-mono-clinical lc-text-secondary">
                    {s.studyDate}
                  </td>
                  <td className="py-3 px-4">
                    <LungRADSBadge category={s.report.lungRadsOverall} />
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={s.status} />
                  </td>
                  <td className="py-3 px-4 font-mono-clinical text-[11px] lc-text-secondary">
                    {s.report.digitalSignature || t('doctorPages.unsigned')}
                  </td>
                  <td className="py-3 px-4 text-end whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => navigate(`/doctor/study/${s.id}/report`)}
                        className="inline-flex items-center gap-1 rounded-lg border lc-border lc-bg-elevated px-2.5 py-1.5 font-semibold lc-text-primary hover:border-[#527FEF]/50"
                      >
                        <FileEdit className="h-3.5 w-3.5 text-[#527FEF]" />
                        <span>{t('common.open')}</span>
                      </button>

                      {s.report.status === 'Approved' && (
                        <button
                          type="button"
                          onClick={() => releaseReportToPatient(s.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#10B981] hover:bg-[#059669] px-2.5 py-1.5 font-semibold text-white"
                        >
                          <Send className="h-3.5 w-3.5" />
                          <span>{t('doctorPages.releaseBtn')}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => reportService.downloadPlainTextReport(s)}
                        className="rounded-lg border lc-border p-1.5 lc-text-secondary hover:lc-text-primary"
                        title={t('common.download')}
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
