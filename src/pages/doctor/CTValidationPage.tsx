import React, { useState } from 'react';
import {
  AlertOctagon,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileWarning,
  Monitor,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { StatusBadge, UrgencyBadge } from '../../components/common/Badges';
import {
  WorkflowStepper,
  type WorkflowStepDef,
} from '../../components/common/WorkflowStepper';
import { useAppState } from '../../context/AppStateContext';
import {
  localizeModality,
  localizePatientName,
  localizeSex,
  localizeStudyCheckDesc,
  localizeStudyCheckLabel,
} from '../../i18n/clinicalLocalization';

export const CTValidationPage: React.FC = () => {
  const { studyId } = useParams<{ studyId: string }>();
  const { studies, validateStudy, requestNewCTScan, setStudyStage } =
    useAppState();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const study = studies.find((s) => s.id === studyId);
  const [rejectionNote, setRejectionNote] = useState(
    study?.rejectionReason ?? ''
  );
  const [validating, setValidating] = useState(false);

  if (!study) {
    return (
      <div className="max-w-4xl mx-auto lc-bg-card border lc-border rounded-2xl p-8 text-center">
        <p className="text-base font-semibold lc-text-primary">
          {t('common.studyNotFound')}
        </p>
        <button
          type="button"
          onClick={() => navigate('/doctor')}
          className="mt-4 rounded-xl bg-[#527FEF] px-4 py-2 text-xs font-semibold text-white"
        >
          {t('common.returnToDashboard')}
        </button>
      </div>
    );
  }

  const isQualityRejected =
    study.imageQualityStatus === 'Poor Quality - Rejected';

  const handleRunValidation = () => {
    setValidating(true);
    setTimeout(() => {
      validateStudy(study.id);
      setValidating(false);
    }, 350);
  };

  const handleRequestNewCT = () => {
    requestNewCTScan(study.id, rejectionNote);
  };

  const handleStepClick = (step: WorkflowStepDef) => {
    setStudyStage(study.id, step.id);
    navigate(`/doctor/study/${study.id}/${step.routeSuffix}`);
  };

  const patientNameLoc = localizePatientName(study.patientName, i18n.language);

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Header & Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/doctor')}
            className="rounded-xl border lc-border lc-bg-card p-2 lc-text-secondary hover:lc-text-primary"
            title={t('common.backToDashboard')}
          >
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold lc-text-primary">
                {t('validation.title')}
              </h1>
              <UrgencyBadge urgency={study.urgency} />
              <StatusBadge status={study.status} />
            </div>
            <p className="text-xs lc-text-secondary mt-0.5">
              {patientNameLoc} ({study.patientId}) • {study.id} •{' '}
              {t('validation.examDate')}{' '}
              <span className="font-mono-clinical">{study.studyDate}</span>
            </p>
          </div>
        </div>

        <div className="text-xs lc-text-secondary rounded-xl lc-bg-card border lc-border px-3 py-2">
          <span className="font-semibold lc-text-primary">
            {t('validation.nextStep')}
          </span>{' '}
          {study.validationCompleted
            ? t('validation.nextWorkstation')
            : isQualityRejected
            ? t('validation.nextRepeat')
            : t('validation.nextRun')}
        </div>
      </div>

      {/* Workflow Stepper */}
      <WorkflowStepper
        study={study}
        activeStage="validation"
        onSelectStep={handleStepClick}
      />

      {/* Study Metadata Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 lc-bg-card border lc-border rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-semibold lc-text-primary flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#527FEF]" />
            <span>{t('validation.metadataTitle')}</span>
          </h2>

          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl lc-bg-elevated border lc-border p-3">
              <dt className="lc-text-muted">{t('validation.patient')}</dt>
              <dd className="font-semibold lc-text-primary mt-0.5">
                {patientNameLoc}
              </dd>
              <dd className="lc-text-secondary">
                {study.patientAge}
                {t('common.yearsShort')}{' '}
                {localizeSex(study.patientSex, i18n.language)} • {study.patientId}
              </dd>
            </div>
            <div className="rounded-xl lc-bg-elevated border lc-border p-3">
              <dt className="lc-text-muted">{t('validation.dateAccession')}</dt>
              <dd className="font-semibold font-mono-clinical lc-text-primary mt-0.5">
                {study.studyDate}
              </dd>
              <dd className="font-mono-clinical lc-text-secondary">
                {study.accessionNumber}
              </dd>
            </div>
            <div className="rounded-xl lc-bg-elevated border lc-border p-3 col-span-2">
              <dt className="lc-text-muted">
                {t('validation.modalitySeries')}
              </dt>
              <dd className="font-semibold lc-text-primary mt-0.5">
                {localizeModality(study.modality, i18n.language)}
              </dd>
              <dd className="lc-text-secondary">{study.seriesDescription}</dd>
            </div>
            <div className="rounded-xl lc-bg-elevated border lc-border p-3">
              <dt className="lc-text-muted">
                {t('validation.sliceCountThickness')}
              </dt>
              <dd className="font-semibold font-mono-clinical lc-text-primary mt-0.5">
                {study.sliceCount} {t('common.slices')} • {study.sliceThicknessMm}{' '}
                {t('common.mm')}
              </dd>
            </div>
            <div className="rounded-xl lc-bg-elevated border lc-border p-3">
              <dt className="lc-text-muted">{t('validation.qualityStatus')}</dt>
              <dd
                className={`font-semibold mt-0.5 ${
                  isQualityRejected ? 'text-[#F43F5E]' : 'text-[#10B981]'
                }`}
              >
                {isQualityRejected
                  ? t('validation.qualityRejected')
                  : t('validation.qualityValid')}
              </dd>
            </div>
          </dl>

          <div className="rounded-xl lc-bg-input border lc-border p-3 text-xs">
            <span className="font-semibold lc-text-primary">
              {t('validation.clinicalIndication')}{' '}
            </span>
            <span className="lc-text-secondary">
              {study.clinicalIndication}
            </span>
          </div>
        </div>

        {/* Validation Checklist & Action Panel */}
        <div className="lg:col-span-7 lc-bg-card border lc-border rounded-2xl p-5 flex flex-col justify-between space-y-5">
          <div>
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-sm font-semibold lc-text-primary">
                  {t('validation.checklistTitle')}
                </h2>
                <p className="text-xs lc-text-secondary mt-0.5">
                  {t('validation.checklistSub')}
                </p>
              </div>
              <button
                type="button"
                onClick={handleRunValidation}
                disabled={validating}
                className="flex items-center gap-1.5 rounded-xl border lc-border lc-bg-elevated hover:border-[#527FEF]/50 px-3 py-1.5 text-xs font-semibold lc-text-primary transition-colors"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-[#527FEF] ${
                    validating ? 'animate-spin' : ''
                  }`}
                />
                <span>
                  {validating
                    ? t('validation.checking')
                    : t('validation.reRunCheck')}
                </span>
              </button>
            </div>

            <div className="space-y-2.5">
              {study.validationChecks.map((chk) => (
                <div
                  key={chk.id}
                  className={`rounded-xl border p-3.5 flex items-start gap-3 ${
                    chk.passed
                      ? 'bg-[#10B981]/8 border-[#10B981]/30'
                      : 'bg-[#F43F5E]/10 border-[#F43F5E]/35'
                  }`}
                >
                  {chk.passed ? (
                    <CheckCircle2 className="h-5 w-5 text-[#10B981] shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="h-5 w-5 text-[#F43F5E] shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold lc-text-primary">
                        {localizeStudyCheckLabel(chk.label, i18n.language)}
                      </p>
                      <span
                        className={`text-[11px] font-semibold ${
                          chk.passed ? 'text-[#10B981]' : 'text-[#F43F5E]'
                        }`}
                      >
                        {chk.passed
                          ? t('validation.passed')
                          : t('validation.failed')}
                      </span>
                    </div>
                    <p className="text-[11px] lc-text-muted mt-0.5">
                      {localizeStudyCheckDesc(chk.description, i18n.language)}
                    </p>
                    <p className="text-xs lc-text-secondary mt-1">
                      {chk.details}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Outcome Banner & Actions */}
          {isQualityRejected ? (
            <div className="rounded-xl bg-[#F43F5E]/12 border border-[#F43F5E]/40 p-4 space-y-3">
              <div className="flex items-start gap-3">
                <AlertOctagon className="h-5 w-5 text-[#F43F5E] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-[#F43F5E]">
                    {t('validation.rejectedTitle')}
                  </h3>
                  <p className="text-xs lc-text-secondary mt-1 leading-relaxed">
                    {study.rejectionReason}
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium lc-text-secondary mb-1">
                  {t('validation.repeatNoteLabel')}
                </label>
                <textarea
                  rows={2}
                  value={rejectionNote}
                  onChange={(e) => setRejectionNote(e.target.value)}
                  className="w-full rounded-xl lc-bg-input border lc-border px-3 py-2 text-xs lc-text-primary focus:outline-none focus:border-[#F43F5E]"
                  placeholder={t('validation.repeatNotePlaceholder')}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-xs lc-text-secondary">
                  {t('validation.currentStatus')}{' '}
                  <strong className="lc-text-primary">
                    {t(`status.${study.status}`)}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={handleRequestNewCT}
                  disabled={study.status === 'Awaiting New CT'}
                  className="flex items-center gap-2 rounded-xl bg-[#F43F5E] hover:bg-[#E11D48] disabled:opacity-60 px-4 py-2.5 text-xs font-semibold text-white transition-colors"
                >
                  <FileWarning className="h-4 w-4" />
                  <span>
                    {study.status === 'Awaiting New CT'
                      ? t('validation.alreadyRequested')
                      : t('validation.requestNewCt')}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-[#10B981]/10 border border-[#10B981]/35 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-[#10B981] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-[#10B981]">
                    {t('validation.validTitle')}
                  </h3>
                  <p className="text-xs lc-text-secondary mt-0.5">
                    {t('validation.validDesc', { count: study.sliceCount })}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                {!study.validationCompleted && (
                  <button
                    type="button"
                    onClick={handleRunValidation}
                    className="rounded-xl bg-[#10B981] hover:bg-[#059669] px-4 py-2.5 text-xs font-semibold text-white transition-colors"
                  >
                    {t('validation.confirmValidation')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (!study.validationCompleted) {
                      validateStudy(study.id);
                    }
                    navigate(`/doctor/study/${study.id}/workstation`);
                  }}
                  className="flex items-center gap-2 rounded-xl bg-[#527FEF] hover:bg-[#6A94FF] px-4 py-2.5 text-xs font-semibold text-white shadow-md transition-colors"
                >
                  <Monitor className="h-4 w-4" />
                  <span>{t('validation.openWorkstation')}</span>
                  <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
