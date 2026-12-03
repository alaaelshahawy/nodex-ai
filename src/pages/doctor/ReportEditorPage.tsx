import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Eye,
  FileSignature,
  FileText,
  Lock,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  LungRADSBadge,
  StatusBadge,
  UrgencyBadge,
} from '../../components/common/Badges';
import { Modal } from '../../components/common/Modal';
import {
  WorkflowStepper,
  type WorkflowStepDef,
} from '../../components/common/WorkflowStepper';
import { useAppState } from '../../context/AppStateContext';
import {
  localizeDoctorName,
  localizePatientName,
  localizeSex,
} from '../../i18n/clinicalLocalization';
import { reportService } from '../../services/reportService';
import type { DiagnosticReport, LungRADSCategory } from '../../types/clinical';

export const ReportEditorPage: React.FC = () => {
  const { studyId } = useParams<{ studyId: string }>();
  const [searchParams] = useSearchParams();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const {
    studies,
    currentUser,
    generateDraftReport,
    updateStudyReport,
    approveAndSignReport,
    releaseReportToPatient,
    setStudyStage,
  } = useAppState();

  const study = studies.find((s) => s.id === studyId);

  const [draftEdits, setDraftEdits] = useState<Partial<DiagnosticReport>>({});
  const draft: DiagnosticReport | null = study
    ? { ...study.report, ...draftEdits }
    : null;
  const setDraft = (next: DiagnosticReport) => setDraftEdits(next);
  const [previewMode, setPreviewMode] = useState(false);
  const [approvalModalOpen, setApprovalModalOpen] = useState(
    searchParams.get('mode') === 'approve'
  );
  const [signatureConfirm, setSignatureConfirm] = useState(false);

  if (!study || !draft) {
    return (
      <div className="max-w-4xl mx-auto lc-bg-card border lc-border rounded-2xl p-8 text-center">
        <p className="text-base font-semibold lc-text-primary">
          {t('reportEditor.notFound')}
        </p>
        <button
          type="button"
          onClick={() => navigate('/doctor')}
          className="mt-4 rounded-xl bg-[#527FEF] px-4 py-2 text-xs font-semibold text-white"
        >
          {t('common.backToDashboard')}
        </button>
      </div>
    );
  }

  const isLockedAfterApproval =
    study.report.status === 'Approved' ||
    study.report.status === 'Released to Patient';

  const handleGenerateDraft = () => {
    setDraftEdits({});
    generateDraftReport(study.id);
  };

  const handleSaveDraft = () => {
    updateStudyReport(study.id, {
      ...draft,
      status: 'Doctor Edited',
    });
  };

  const handleVerifyReport = () => {
    updateStudyReport(study.id, {
      ...draft,
      status: 'Verified',
    });
  };

  const handleConfirmApproval = () => {
    if (!signatureConfirm) return;
    approveAndSignReport(study.id);
    setApprovalModalOpen(false);
    setSignatureConfirm(false);
  };

  const handleRelease = () => {
    releaseReportToPatient(study.id);
  };

  const handleStepClick = (step: WorkflowStepDef) => {
    setStudyStage(study.id, step.id);
    navigate(`/doctor/study/${study.id}/${step.routeSuffix}`);
  };

  const activeStage =
    study.report.status === 'Released to Patient' ||
    study.report.status === 'Approved'
      ? 'release'
      : study.report.status === 'Verified'
      ? 'approval'
      : 'report';

  const patientNameLoc = localizePatientName(study.patientName, i18n.language);
  const doctorNameLoc = localizeDoctorName(
    currentUser?.name ?? study.assignedDoctorName,
    i18n.language
  );

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(`/doctor/study/${study.id}/findings`)}
            className="rounded-xl border lc-border lc-bg-card p-2 lc-text-secondary hover:lc-text-primary"
            title={t('common.back')}
          >
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold lc-text-primary">
                {t('reportEditor.title')}
              </h1>
              <UrgencyBadge urgency={study.urgency} />
              <StatusBadge status={study.status} />
            </div>
            <p className="text-xs lc-text-secondary mt-0.5">
              {patientNameLoc} ({study.patientId}) • {study.id} •{' '}
              {t('reportEditor.reportStatusLabel')}{' '}
              <strong className="lc-text-primary">
                {t(`status.${study.report.status}`)}
              </strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewMode((p) => !p)}
            className="flex items-center gap-1.5 rounded-xl border lc-border lc-bg-card px-3 py-2 text-xs font-semibold lc-text-primary hover:border-[#527FEF]/50"
          >
            <Eye className="h-3.5 w-3.5 text-[#527FEF]" />
            <span>
              {previewMode
                ? t('reportEditor.backToEditor')
                : t('reportEditor.previewReport')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => reportService.downloadPlainTextReport(study)}
            className="flex items-center gap-1.5 rounded-xl border lc-border lc-bg-card px-3 py-2 text-xs font-semibold lc-text-primary hover:border-[#527FEF]/50"
          >
            <Download className="h-3.5 w-3.5 text-[#A69AF5]" />
            <span>{t('reportEditor.downloadTxt')}</span>
          </button>
        </div>
      </div>

      <WorkflowStepper
        study={study}
        activeStage={activeStage}
        onSelectStep={handleStepClick}
      />

      {/* Draft Provenance & Action Banner */}
      <div className="lc-bg-card border lc-border rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-start gap-3">
          <Sparkles className="h-5 w-5 text-[#A69AF5] shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="font-semibold lc-text-primary">
              {t(`reportEditor.provenance.${study.report.status}`)}
            </p>
            <p className="lc-text-secondary mt-0.5">
              {t('reportEditor.templateNotice', {
                date: study.report.lastUpdated,
              })}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isLockedAfterApproval && (
            <button
              type="button"
              onClick={handleGenerateDraft}
              className="flex items-center gap-1.5 rounded-xl bg-[#A69AF5]/18 hover:bg-[#A69AF5]/28 border border-[#A69AF5]/40 px-3.5 py-2 text-xs font-semibold text-[#A69AF5] transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                {study.report.status === 'Not Started'
                  ? t('reportEditor.generateDraft')
                  : t('reportEditor.regenerateDraft')}
              </span>
            </button>
          )}

          {!isLockedAfterApproval && (
            <>
              <button
                type="button"
                onClick={handleSaveDraft}
                className="flex items-center gap-1.5 rounded-xl border lc-border lc-bg-elevated px-3.5 py-2 text-xs font-semibold lc-text-primary hover:border-[#527FEF]/50"
              >
                <Save className="h-3.5 w-3.5 text-[#527FEF]" />
                <span>{t('reportEditor.saveDraft')}</span>
              </button>

              <button
                type="button"
                onClick={handleVerifyReport}
                className="flex items-center gap-1.5 rounded-xl bg-[#527FEF] hover:bg-[#6A94FF] px-3.5 py-2 text-xs font-semibold text-white"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{t('reportEditor.verifyReport')}</span>
              </button>

              <button
                type="button"
                onClick={() => setApprovalModalOpen(true)}
                className="flex items-center gap-1.5 rounded-xl bg-[#10B981] hover:bg-[#059669] px-4 py-2 text-xs font-semibold text-white shadow-sm"
              >
                <FileSignature className="h-3.5 w-3.5" />
                <span>{t('reportEditor.approveSign')}</span>
              </button>
            </>
          )}

          {study.report.status === 'Approved' && (
            <button
              type="button"
              onClick={handleRelease}
              className="flex items-center gap-2 rounded-xl bg-[#10B981] hover:bg-[#059669] px-4 py-2.5 text-xs font-semibold text-white shadow-md"
            >
              <Send className="h-4 w-4" />
              <span>{t('reportEditor.releaseToPatient')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Released / Approved Audit Banner */}
      {isLockedAfterApproval && (
        <div className="rounded-2xl bg-[#10B981]/10 border border-[#10B981]/35 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-[#10B981] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#10B981]">
                {study.report.status === 'Released to Patient'
                  ? t('reportEditor.releasedBanner')
                  : t('reportEditor.approvedBanner')}
              </p>
              <p className="lc-text-secondary mt-0.5">
                {t('reportEditor.approvedMeta', {
                  doctor: localizeDoctorName(
                    study.report.approvedBy ?? '',
                    i18n.language
                  ),
                  time: study.report.approvedAt,
                  sig: study.report.digitalSignature,
                })}
                {study.report.releasedAt &&
                  t('reportEditor.releasedAt', {
                    time: study.report.releasedAt,
                  })}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full bg-[#10B981]/20 px-3 py-1 font-semibold text-[#10B981]">
            <Lock className="h-3.5 w-3.5" /> {t('reportEditor.lockedFinal')}
          </span>
        </div>
      )}

      {/* Editor OR Formatted Preview */}
      {previewMode || isLockedAfterApproval ? (
        <div className="lc-bg-card border lc-border rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b lc-border pb-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#527FEF]">
                {t('reportEditor.previewHeader')}
              </p>
              <h2 className="text-xl font-bold lc-text-primary mt-1">
                {draft.title}
              </h2>
              <p className="text-xs lc-text-secondary mt-1">
                {t('validation.patient')}: <strong>{patientNameLoc}</strong> (
                {study.patientId}, {study.patientAge}
                {t('common.yearsShort')}{' '}
                {localizeSex(study.patientSex, i18n.language)}) •{' '}
                {t('validation.examDate')}:{' '}
                <span className="font-mono-clinical">{study.studyDate}</span> •{' '}
                {study.accessionNumber}
              </p>
            </div>
            <LungRADSBadge category={draft.lungRadsOverall} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <p className="font-semibold uppercase tracking-wider lc-text-muted mb-1">
                {t('reportEditor.sections.clinicalIndication')}
              </p>
              <p className="lc-text-primary leading-relaxed">
                {draft.clinicalIndication}
              </p>
            </div>
            <div>
              <p className="font-semibold uppercase tracking-wider lc-text-muted mb-1">
                {t('reportEditor.sections.technique')}
              </p>
              <p className="lc-text-primary leading-relaxed">
                {draft.technique}
              </p>
            </div>
          </div>

          <div className="text-xs space-y-4">
            <div>
              <p className="font-semibold uppercase tracking-wider lc-text-muted mb-1">
                {t('reportEditor.sections.comparison')}
              </p>
              <p className="lc-text-primary leading-relaxed">
                {draft.comparisonText}
              </p>
            </div>

            <div>
              <p className="font-semibold uppercase tracking-wider lc-text-muted mb-1">
                {t('reportEditor.sections.findings')}
              </p>
              <pre className="whitespace-pre-wrap font-sans lc-text-primary leading-relaxed">
                {draft.findingsText || '—'}
              </pre>
            </div>

            <div>
              <p className="font-semibold uppercase tracking-wider lc-text-muted mb-1">
                {t('reportEditor.sections.noduleSummary')}
              </p>
              <pre className="whitespace-pre-wrap font-sans lc-text-primary leading-relaxed">
                {draft.noduleSummaryText || '—'}
              </pre>
            </div>

            <div className="rounded-xl lc-bg-elevated border lc-border p-4">
              <p className="font-semibold uppercase tracking-wider text-[#527FEF] mb-1">
                {t('reportEditor.sections.impression')}
              </p>
              <pre className="whitespace-pre-wrap font-sans lc-text-primary leading-relaxed font-medium">
                {draft.impression || '—'}
              </pre>
            </div>

            <div>
              <p className="font-semibold uppercase tracking-wider lc-text-muted mb-1">
                {t('reportEditor.sections.recommendations')}
              </p>
              <p className="lc-text-primary leading-relaxed">
                {draft.recommendations || '—'}
              </p>
            </div>
          </div>
        </div>
      ) : (
        /* Editable Report Form */
        <div className="lc-bg-card border lc-border rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold lc-text-secondary mb-1">
                {t('reportEditor.sections.title')}
              </label>
              <input
                type="text"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                className="w-full rounded-xl lc-bg-input border lc-border px-3 py-2 text-sm lc-text-primary focus:outline-none focus:border-[#527FEF]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold lc-text-secondary mb-1">
                {t('reportEditor.sections.lungRads')}
              </label>
              <select
                value={draft.lungRadsOverall}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    lungRadsOverall: e.target.value as LungRADSCategory,
                  })
                }
                className="w-full rounded-xl lc-bg-input border lc-border px-3 py-2 text-sm lc-text-primary focus:outline-none focus:border-[#527FEF]"
              >
                <option value="1">Lung-RADS 1</option>
                <option value="2">Lung-RADS 2</option>
                <option value="3">Lung-RADS 3</option>
                <option value="4A">Lung-RADS 4A</option>
                <option value="4B">Lung-RADS 4B</option>
                <option value="4X">Lung-RADS 4X</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold lc-text-secondary mb-1">
                {t('reportEditor.sections.clinicalIndication')}
              </label>
              <textarea
                rows={2}
                value={draft.clinicalIndication}
                onChange={(e) =>
                  setDraft({ ...draft, clinicalIndication: e.target.value })
                }
                className="w-full rounded-xl lc-bg-input border lc-border px-3 py-2 text-xs lc-text-primary focus:outline-none focus:border-[#527FEF]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold lc-text-secondary mb-1">
                {t('reportEditor.sections.technique')}
              </label>
              <textarea
                rows={2}
                value={draft.technique}
                onChange={(e) =>
                  setDraft({ ...draft, technique: e.target.value })
                }
                className="w-full rounded-xl lc-bg-input border lc-border px-3 py-2 text-xs lc-text-primary focus:outline-none focus:border-[#527FEF]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold lc-text-secondary mb-1">
              {t('reportEditor.sections.comparison')}
            </label>
            <input
              type="text"
              value={draft.comparisonText}
              onChange={(e) =>
                setDraft({ ...draft, comparisonText: e.target.value })
              }
              className="w-full rounded-xl lc-bg-input border lc-border px-3 py-2 text-xs lc-text-primary focus:outline-none focus:border-[#527FEF]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold lc-text-secondary mb-1">
              {t('reportEditor.sections.findings')}
            </label>
            <textarea
              rows={5}
              value={draft.findingsText}
              onChange={(e) =>
                setDraft({ ...draft, findingsText: e.target.value })
              }
              placeholder={t('reportEditor.placeholders.findings')}
              className="w-full rounded-xl lc-bg-input border lc-border px-3 py-2 text-xs lc-text-primary leading-relaxed focus:outline-none focus:border-[#527FEF]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold lc-text-secondary mb-1">
              {t('reportEditor.sections.noduleSummary')}
            </label>
            <textarea
              rows={3}
              value={draft.noduleSummaryText}
              onChange={(e) =>
                setDraft({ ...draft, noduleSummaryText: e.target.value })
              }
              className="w-full rounded-xl lc-bg-input border lc-border px-3 py-2 text-xs lc-text-primary leading-relaxed focus:outline-none focus:border-[#527FEF]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold lc-text-secondary mb-1">
                {t('reportEditor.sections.impression')}
              </label>
              <textarea
                rows={4}
                value={draft.impression}
                onChange={(e) =>
                  setDraft({ ...draft, impression: e.target.value })
                }
                className="w-full rounded-xl lc-bg-input border lc-border px-3 py-2 text-xs lc-text-primary leading-relaxed focus:outline-none focus:border-[#527FEF]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold lc-text-secondary mb-1">
                {t('reportEditor.sections.recommendations')}
              </label>
              <textarea
                rows={4}
                value={draft.recommendations}
                onChange={(e) =>
                  setDraft({ ...draft, recommendations: e.target.value })
                }
                className="w-full rounded-xl lc-bg-input border lc-border px-3 py-2 text-xs lc-text-primary leading-relaxed focus:outline-none focus:border-[#527FEF]"
              />
            </div>
          </div>
        </div>
      )}

      {/* Explicit Report Approval & Digital Signature Modal */}
      <Modal
        open={approvalModalOpen}
        onClose={() => setApprovalModalOpen(false)}
        title={t('reportEditor.modal.title')}
        subtitle={t('reportEditor.modal.subtitle')}
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4 text-xs">
          <div className="rounded-xl lc-bg-elevated border lc-border p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold lc-text-primary flex items-center gap-1.5">
                <FileText className="h-4 w-4 text-[#527FEF]" />
                {t('reportEditor.modal.previewSummary')}
              </span>
              <LungRADSBadge category={draft.lungRadsOverall} />
            </div>
            <p className="lc-text-secondary">
              {t('validation.patient')}: <strong>{patientNameLoc}</strong> (
              {study.patientId}) • {study.studyDate}
            </p>
            <div className="border-t lc-border pt-2 mt-2">
              <p className="font-semibold lc-text-primary mb-1">
                {t('reportEditor.sections.impression')}:
              </p>
              <pre className="whitespace-pre-wrap font-sans lc-text-secondary">
                {draft.impression || '—'}
              </pre>
            </div>
          </div>

          <label className="flex items-start gap-2.5 rounded-xl bg-[#10B981]/10 border border-[#10B981]/35 p-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={signatureConfirm}
              onChange={(e) => setSignatureConfirm(e.target.checked)}
              className="mt-0.5 rounded accent-[#10B981]"
            />
            <div>
              <p className="font-semibold lc-text-primary">
                {t('reportEditor.modal.confirmText')}
              </p>
              <p className="lc-text-secondary mt-0.5">
                {t('reportEditor.modal.confirmSub', { doctor: doctorNameLoc })}
              </p>
            </div>
          </label>

          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setApprovalModalOpen(false)}
              className="rounded-xl border lc-border px-4 py-2 font-semibold lc-text-secondary hover:lc-text-primary"
            >
              {t('reportEditor.modal.noReturn')}
            </button>
            <button
              type="button"
              disabled={!signatureConfirm}
              onClick={handleConfirmApproval}
              className="flex items-center gap-2 rounded-xl bg-[#10B981] hover:bg-[#059669] disabled:opacity-45 px-5 py-2 font-semibold text-white transition-colors"
            >
              <FileSignature className="h-4 w-4" />
              <span>{t('reportEditor.modal.yesApprove')}</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
