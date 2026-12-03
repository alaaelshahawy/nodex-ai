import React from 'react';
import { Download, FileCheck2, Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAppState } from '../../context/AppStateContext';
import { localizeDoctorName } from '../../i18n/clinicalLocalization';
import { patientPortalService } from '../../services/patientPortalService';
import { reportService } from '../../services/reportService';

export const PatientReportsPage: React.FC = () => {
  const { currentUser, studies } = useAppState();
  const { t, i18n } = useTranslation();

  if (!currentUser || currentUser.role !== 'patient') return null;

  const myStudies = patientPortalService.getPatientStudies(
    studies,
    currentUser.patientId
  );
  const releasedList = myStudies.filter((s) => s.releasedReport !== null);

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold lc-text-primary">
          {t('patientPortal.myReportsTitle')}
        </h1>
        <p className="text-xs lc-text-secondary mt-0.5">
          {t('patientPortal.myReportsSub')}
        </p>
      </div>

      {releasedList.length === 0 ? (
        <div className="lc-bg-card border lc-border rounded-2xl p-10 text-center space-y-2">
          <Lock className="h-8 w-8 lc-text-muted mx-auto" />
          <p className="text-sm font-semibold lc-text-primary">
            {t('patientPortal.noReleasedTitle')}
          </p>
          <p className="text-xs lc-text-secondary max-w-md mx-auto">
            {t('patientPortal.noReleasedDesc')}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {releasedList.map((st) => {
            const report = st.releasedReport!;
            const fullStudy = studies.find((s) => s.id === st.studyId);
            return (
              <div
                key={st.studyId}
                className="lc-bg-card border lc-border rounded-2xl p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b lc-border pb-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-[#10B981]/15 border border-[#10B981]/30 flex items-center justify-center text-[#10B981]">
                      <FileCheck2 className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold lc-text-primary">
                        {report.title}
                      </h2>
                      <p className="text-xs lc-text-secondary">
                        {t('patientPortal.approvedByMeta', {
                          date: st.studyDate,
                          doctor: localizeDoctorName(
                            report.approvedBy ?? '',
                            i18n.language
                          ),
                        })}
                      </p>
                    </div>
                  </div>

                  {fullStudy && (
                    <button
                      type="button"
                      onClick={() =>
                        reportService.downloadPlainTextReport(fullStudy)
                      }
                      className="flex items-center gap-1.5 rounded-xl bg-[#10B981] hover:bg-[#059669] px-4 py-2 text-xs font-semibold text-white"
                    >
                      <Download className="h-4 w-4" />
                      <span>{t('patientPortal.downloadReport')}</span>
                    </button>
                  )}
                </div>

                <div className="space-y-2 text-xs">
                  <p className="font-semibold text-[#527FEF]">
                    {t('reportEditor.sections.impression')}
                  </p>
                  <pre className="whitespace-pre-wrap font-sans lc-text-primary leading-relaxed">
                    {report.impression}
                  </pre>
                  <p className="font-semibold text-[#10B981] pt-2">
                    {t('reportEditor.sections.recommendations')}
                  </p>
                  <p className="lc-text-secondary leading-relaxed">
                    {report.recommendations}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
