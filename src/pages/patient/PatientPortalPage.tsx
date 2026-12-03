import React, { useState } from 'react';
import {
  BookOpen,
  Calendar,
  Check,
  Download,
  FileCheck2,
  HeartHandshake,
  Info,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAppState } from '../../context/AppStateContext';
import {
  localizeDoctorName,
  localizeModality,
  localizePatient,
  localizeUser,
} from '../../i18n/clinicalLocalization';
import {
  patientPortalService,
  type PatientPortalStudyView,
} from '../../services/patientPortalService';
import { reportService } from '../../services/reportService';

const PORTAL_STAGES: PatientPortalStudyView['portalStage'][] = [
  'CT Received',
  'Under Review',
  'Report Being Prepared',
  'Report Approved',
  'Report Released',
];

export const PatientPortalPage: React.FC = () => {
  const { currentUser, patients, studies } = useAppState();
  const { t, i18n } = useTranslation();
  const [glossaryOpen, setGlossaryOpen] = useState(true);

  if (!currentUser || currentUser.role !== 'patient') return null;

  const displayUser = localizeUser(currentUser, i18n.language);
  const rawProfile = patientPortalService.getPatientProfile(
    patients,
    currentUser.patientId
  );
  const profile = rawProfile
    ? localizePatient(rawProfile, i18n.language)
    : null;
  const myStudies = patientPortalService.getPatientStudies(
    studies,
    currentUser.patientId
  );

  const glossaryItems = t('patientPortal.glossary', {
    returnObjects: true,
  }) as Array<{ term: string; explanation: string }>;

  const handleDownload = (studyId: string) => {
    const fullStudy = studies.find(
      (s) => s.id === studyId && s.patientId === currentUser.patientId
    );
    if (fullStudy && fullStudy.report.status === 'Released to Patient') {
      reportService.downloadPlainTextReport(fullStudy);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Reassuring Welcome Card */}
      <section className="lc-bg-card border lc-border rounded-2xl p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981]/15 border border-[#10B981]/30 px-3 py-1 text-xs font-semibold text-[#10B981]">
            <HeartHandshake className="h-3.5 w-3.5" />
            <span>{t('patientPortal.badge')}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold lc-text-primary">
            {t('patientPortal.welcome', { name: displayUser.name })}
          </h1>
          <p className="text-sm lc-text-secondary max-w-2xl">
            {t('patientPortal.subtitle')}
          </p>
        </div>

        {profile && (
          <div className="rounded-xl lc-bg-elevated border lc-border px-4 py-3 text-xs space-y-1 shrink-0">
            <p className="lc-text-muted">{t('patientPortal.patientIdTitle')}</p>
            <p className="font-mono-clinical font-semibold lc-text-primary">
              {profile.id} • {profile.mrn}
            </p>
            <p className="lc-text-secondary">
              {t('patientPortal.primaryDoctor', {
                name: profile.primaryPhysician,
              })}
            </p>
          </div>
        )}
      </section>

      {/* Patient CT Studies & Timeline */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold lc-text-primary">
          {t('patientPortal.examsTitle', { count: myStudies.length })}
        </h2>

        {myStudies.length === 0 ? (
          <div className="lc-bg-card border lc-border rounded-2xl p-8 text-center text-sm lc-text-secondary">
            {t('patientPortal.noExams')}
          </div>
        ) : (
          myStudies.map((st) => {
            const currentIdx = PORTAL_STAGES.indexOf(st.portalStage);
            const report = st.releasedReport;
            const doctorLoc = localizeDoctorName(
              st.reviewingDoctor,
              i18n.language
            );

            return (
              <div
                key={st.studyId}
                className="lc-bg-card border lc-border rounded-2xl p-5 sm:p-6 space-y-5"
              >
                {/* Study Info Header */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b lc-border pb-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-bold lc-text-primary">
                        <Calendar className="h-4 w-4 text-[#527FEF]" />
                        {t('patientPortal.examDateLabel')}{' '}
                        <span className="font-mono-clinical">
                          {st.studyDate}
                        </span>
                      </span>
                      <span className="text-xs font-mono-clinical lc-text-muted">
                        ({st.studyId})
                      </span>
                    </div>
                    <p className="text-xs lc-text-secondary">
                      {t('patientPortal.scanType')}{' '}
                      <strong>
                        {localizeModality(st.modality, i18n.language)}
                      </strong>
                    </p>
                    <p className="text-xs lc-text-secondary flex items-center gap-1.5">
                      <Stethoscope className="h-3.5 w-3.5 text-[#10B981]" />
                      {t('patientPortal.reviewingRadiologist')}{' '}
                      <strong className="lc-text-primary">{doctorLoc}</strong>
                    </p>
                  </div>

                  <div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                        report
                          ? 'bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/35'
                          : 'bg-[#527FEF]/15 text-[#527FEF] border border-[#527FEF]/35'
                      }`}
                    >
                      <FileCheck2 className="h-3.5 w-3.5" />
                      {report
                        ? t('patientPortal.reportAvailableBadge')
                        : t(`patientPortal.stages.${st.portalStage}`)}
                    </span>
                  </div>
                </div>

                {/* Simple 5-Stage Progress Timeline */}
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider lc-text-muted mb-3">
                    {t('patientPortal.timelineLabel')}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {PORTAL_STAGES.map((stage, idx) => {
                      const done = idx <= currentIdx;
                      const isCurrent = idx === currentIdx;
                      return (
                        <div
                          key={stage}
                          className={`rounded-xl border p-2.5 text-center transition-all ${
                            isCurrent
                              ? 'border-[#10B981] bg-[#10B981]/12'
                              : done
                              ? 'border-[#527FEF]/40 bg-[#527FEF]/10'
                              : 'lc-border lc-bg-elevated opacity-55'
                          }`}
                        >
                          <div
                            className={`mx-auto mb-1.5 h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                              done
                                ? 'bg-[#10B981] text-white'
                                : 'bg-black/20 lc-text-muted'
                            }`}
                          >
                            {done ? <Check className="h-3 w-3" /> : idx + 1}
                          </div>
                          <p className="text-[11px] font-semibold lc-text-primary leading-tight">
                            {t(`patientPortal.stages.${stage}`)}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Released Report Content OR Pending Reassurance */}
                {report ? (
                  <div className="rounded-2xl lc-bg-elevated border border-[#10B981]/35 p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#10B981]">
                          {t('patientPortal.officialReportBadge')}
                        </p>
                        <h3 className="text-base font-bold lc-text-primary mt-0.5">
                          {report.title}
                        </h3>
                        <p className="text-xs lc-text-secondary">
                          {t('patientPortal.signedBy', {
                            doctor: localizeDoctorName(
                              report.approvedBy ?? '',
                              i18n.language
                            ),
                            date: report.releasedAt,
                          })}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDownload(st.studyId)}
                        className="flex items-center gap-2 rounded-xl bg-[#10B981] hover:bg-[#059669] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors"
                      >
                        <Download className="h-4 w-4" />
                        <span>{t('patientPortal.downloadReport')}</span>
                      </button>
                    </div>

                    <div className="space-y-3 text-xs">
                      <div className="rounded-xl lc-bg-card border lc-border p-3.5">
                        <p className="font-semibold text-[#527FEF] uppercase tracking-wider text-[11px] mb-1">
                          {t('patientPortal.summaryImpression')}
                        </p>
                        <pre className="whitespace-pre-wrap font-sans lc-text-primary leading-relaxed">
                          {report.impression}
                        </pre>
                      </div>

                      <div className="rounded-xl lc-bg-card border lc-border p-3.5">
                        <p className="font-semibold lc-text-muted uppercase tracking-wider text-[11px] mb-1">
                          {t('patientPortal.detailedFindings')}
                        </p>
                        <pre className="whitespace-pre-wrap font-sans lc-text-secondary leading-relaxed">
                          {report.findingsText}
                        </pre>
                      </div>

                      <div className="rounded-xl lc-bg-card border lc-border p-3.5">
                        <p className="font-semibold text-[#10B981] uppercase tracking-wider text-[11px] mb-1">
                          {t('patientPortal.nextSteps')}
                        </p>
                        <p className="lc-text-primary leading-relaxed">
                          {report.recommendations}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#527FEF]/10 border border-[#527FEF]/25 p-3 flex items-start gap-2.5 text-xs lc-text-secondary">
                      <Info className="h-4 w-4 text-[#527FEF] shrink-0 mt-0.5" />
                      <span>
                        <strong>{t('patientPortal.reminderTitle')}</strong>{' '}
                        {t('patientPortal.reminderBody')}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl lc-bg-elevated border lc-border p-4 flex items-start gap-3 text-xs">
                    <ShieldCheck className="h-5 w-5 text-[#527FEF] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold lc-text-primary">
                        {t('patientPortal.inStagePrefix')}{' '}
                        <span className="text-[#527FEF]">
                          {t(`patientPortal.stages.${st.portalStage}`)}
                        </span>
                        {t('patientPortal.inStageSuffix')}
                      </p>
                      <p className="lc-text-secondary mt-1 leading-relaxed">
                        {t('patientPortal.inStageDesc')}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>

      {/* Plain-Language Medical Terms Guide */}
      <section className="lc-bg-card border lc-border rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-[#A69AF5]" />
            <div>
              <h2 className="text-base font-semibold lc-text-primary">
                {t('patientPortal.glossaryTitle')}
              </h2>
              <p className="text-xs lc-text-secondary">
                {t('patientPortal.glossarySub')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setGlossaryOpen((o) => !o)}
            className="text-xs font-semibold text-[#527FEF] hover:underline"
          >
            {glossaryOpen
              ? t('patientPortal.hideGuide')
              : t('patientPortal.showGuide')}
          </button>
        </div>

        {glossaryOpen && Array.isArray(glossaryItems) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {glossaryItems.map((item) => (
              <div
                key={item.term}
                className="rounded-xl lc-bg-elevated border lc-border p-3.5 text-xs space-y-1"
              >
                <p className="font-semibold lc-text-primary">{item.term}</p>
                <p className="lc-text-secondary leading-relaxed">
                  {item.explanation}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
