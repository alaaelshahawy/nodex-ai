import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Edit3,
  FileText,
  Monitor,
  Plus,
  Trash2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import {
  LungRADSBadge,
  StatusBadge,
  UrgencyBadge,
} from '../../components/common/Badges';
import {
  WorkflowStepper,
  type WorkflowStepDef,
} from '../../components/common/WorkflowStepper';
import { useAppState } from '../../context/AppStateContext';
import { localizePatientName } from '../../i18n/clinicalLocalization';
import type { ClinicalFinding } from '../../types/clinical';

export const FindingsVerificationPage: React.FC = () => {
  const { studyId } = useParams<{ studyId: string }>();
  const { studies, updateStudyFindings, generateDraftReport, setStudyStage } =
    useAppState();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const study = studies.find((s) => s.id === studyId);
  const [findings, setFindings] = useState<ClinicalFinding[]>(
    study?.findings ?? []
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [newCategory, setNewCategory] =
    useState<ClinicalFinding['category']>('Pulmonary Nodule');
  const [newStatement, setNewStatement] = useState('');
  const [clinicalObs, setClinicalObs] = useState(
    study?.report.doctorNotes ?? ''
  );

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
          {t('common.backToDashboard')}
        </button>
      </div>
    );
  }

  const toggleVerify = (id: string) => {
    const next = findings.map((f) =>
      f.id === id ? { ...f, verified: !f.verified } : f
    );
    setFindings(next);
    updateStudyFindings(study.id, next, false);
  };

  const handleSaveEdit = (id: string) => {
    if (!editText.trim()) return;
    const next = findings.map((f) =>
      f.id === id ? { ...f, statement: editText.trim(), verified: true } : f
    );
    setFindings(next);
    setEditingId(null);
    updateStudyFindings(study.id, next, false);
  };

  const handleRemove = (id: string) => {
    const next = findings.filter((f) => f.id !== id);
    setFindings(next);
    updateStudyFindings(study.id, next, false);
  };

  const handleAddFinding = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStatement.trim()) return;
    const item: ClinicalFinding = {
      id: `FND-DOC-${Date.now().toString().slice(-4)}`,
      category: newCategory,
      statement: newStatement.trim(),
      source: 'Doctor-Added',
      verified: true,
    };
    const next = [...findings, item];
    setFindings(next);
    setNewStatement('');
    updateStudyFindings(study.id, next, false);
  };

  const handleConfirmAllAndGenerateReport = () => {
    const allVerified = findings.map((f) => ({ ...f, verified: true }));
    setFindings(allVerified);
    updateStudyFindings(study.id, allVerified, true);
    if (study.report.status === 'Not Started') {
      generateDraftReport(study.id);
    }
    navigate(`/doctor/study/${study.id}/report`);
  };

  const handleStepClick = (step: WorkflowStepDef) => {
    setStudyStage(study.id, step.id);
    navigate(`/doctor/study/${study.id}/${step.routeSuffix}`);
  };

  const verifiedCount = findings.filter((f) => f.verified).length;
  const patientNameLoc = localizePatientName(study.patientName, i18n.language);

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(`/doctor/study/${study.id}/workstation`)}
            className="rounded-xl border lc-border lc-bg-card p-2 lc-text-secondary hover:lc-text-primary"
            title={t('findings.returnWorkstation')}
          >
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold lc-text-primary">
                {t('findings.title')}
              </h1>
              <UrgencyBadge urgency={study.urgency} />
              <StatusBadge status={study.status} />
            </div>
            <p className="text-xs lc-text-secondary mt-0.5">
              {patientNameLoc} ({study.patientId}) • {study.id} •{' '}
              {t('findings.verifiedSummary', {
                verified: verifiedCount,
                total: findings.length,
              })}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate(`/doctor/study/${study.id}/workstation`)}
          className="flex items-center gap-1.5 rounded-xl border lc-border lc-bg-card hover:border-[#527FEF]/50 px-3.5 py-2 text-xs font-semibold lc-text-primary"
        >
          <Monitor className="h-4 w-4 text-[#527FEF]" />
          <span>{t('findings.returnWorkstation')}</span>
        </button>
      </div>

      <WorkflowStepper
        study={study}
        activeStage="findings"
        onSelectStep={handleStepClick}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Structured Findings Checklist */}
        <div className="lg:col-span-8 lc-bg-card border lc-border rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold lc-text-primary">
                {t('findings.structuredTitle')}
              </h2>
              <p className="text-xs lc-text-secondary mt-0.5">
                {t('findings.structuredSub')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const next = findings.map((f) => ({ ...f, verified: true }));
                setFindings(next);
                updateStudyFindings(study.id, next, false);
              }}
              className="rounded-xl bg-[#10B981]/15 hover:bg-[#10B981]/25 border border-[#10B981]/35 px-3 py-1.5 text-xs font-semibold text-[#10B981]"
            >
              {t('findings.confirmAll')}
            </button>
          </div>

          <div className="space-y-2.5">
            {findings.length === 0 ? (
              <div className="rounded-xl lc-bg-elevated border lc-border p-6 text-center text-xs lc-text-secondary">
                {t('findings.empty')}
              </div>
            ) : (
              findings.map((f) => (
                <div
                  key={f.id}
                  className={`rounded-xl border p-3.5 transition-all ${
                    f.verified
                      ? 'bg-[#10B981]/8 border-[#10B981]/35'
                      : 'lc-bg-elevated lc-border'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleVerify(f.id)}
                        className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          f.verified
                            ? 'bg-[#10B981] border-[#10B981] text-white'
                            : 'lc-bg-input lc-border hover:border-[#527FEF]'
                        }`}
                      >
                        {f.verified && <Check className="h-3.5 w-3.5" />}
                      </button>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-[#527FEF]/15 text-[#527FEF]">
                            {t(`clinical.findingCategory.${f.category}`)}
                          </span>
                          <span
                            className={`text-[10px] font-medium px-2 py-0.5 rounded ${
                              f.source === 'AI-Suggested'
                                ? 'bg-[#A69AF5]/15 text-[#A69AF5]'
                                : 'bg-[#10B981]/15 text-[#10B981]'
                            }`}
                          >
                            {t(`clinical.findingSource.${f.source}`)}
                          </span>
                        </div>

                        {editingId === f.id ? (
                          <div className="space-y-2 mt-1">
                            <textarea
                              rows={2}
                              value={editText}
                              onChange={(e) => setEditText(e.target.value)}
                              className="w-full rounded-lg lc-bg-input border lc-border px-3 py-2 text-xs lc-text-primary focus:outline-none focus:border-[#527FEF]"
                            />
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => handleSaveEdit(f.id)}
                                className="rounded-lg bg-[#527FEF] px-3 py-1 text-xs font-semibold text-white"
                              >
                                {t('findings.saveEdit')}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="rounded-lg border lc-border px-3 py-1 text-xs lc-text-secondary"
                              >
                                {t('common.cancel')}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="text-xs lc-text-primary leading-relaxed">
                            {f.statement}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(f.id);
                          setEditText(f.statement);
                        }}
                        className="rounded-lg p-1.5 lc-text-muted hover:text-[#527FEF] hover:bg-[#527FEF]/10"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemove(f.id)}
                        className="rounded-lg p-1.5 lc-text-muted hover:text-[#F43F5E] hover:bg-[#F43F5E]/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Add New Finding Form */}
          <form
            onSubmit={handleAddFinding}
            className="rounded-xl lc-bg-elevated border lc-border p-3.5 space-y-2.5"
          >
            <p className="text-xs font-semibold lc-text-primary">
              {t('findings.addTitle')}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <select
                value={newCategory}
                onChange={(e) =>
                  setNewCategory(e.target.value as ClinicalFinding['category'])
                }
                className="rounded-xl lc-bg-input border lc-border px-3 py-2 text-xs lc-text-primary"
              >
                <option value="Pulmonary Nodule">
                  {t('clinical.findingCategory.Pulmonary Nodule')}
                </option>
                <option value="Parenchyma">
                  {t('clinical.findingCategory.Parenchyma')}
                </option>
                <option value="Airways">
                  {t('clinical.findingCategory.Airways')}
                </option>
                <option value="Pleura & Mediastinum">
                  {t('clinical.findingCategory.Pleura & Mediastinum')}
                </option>
                <option value="Incidental">
                  {t('clinical.findingCategory.Incidental')}
                </option>
              </select>
              <input
                type="text"
                value={newStatement}
                onChange={(e) => setNewStatement(e.target.value)}
                placeholder={t('findings.addPlaceholder')}
                className="sm:col-span-2 rounded-xl lc-bg-input border lc-border px-3 py-2 text-xs lc-text-primary focus:outline-none focus:border-[#527FEF]"
              />
              <button
                type="submit"
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#527FEF] hover:bg-[#6A94FF] px-3 py-2 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t('findings.addButton')}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right: Nodule & Lung-RADS Summary + Action */}
        <div className="lg:col-span-4 space-y-4">
          <div className="lc-bg-card border lc-border rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-semibold lc-text-primary">
              {t('findings.noduleConfirmTitle')}
            </h2>
            {study.nodules.length === 0 ? (
              <p className="text-xs lc-text-secondary">
                {t('findings.noDiscreteNodules')}
              </p>
            ) : (
              <div className="space-y-2.5">
                {study.nodules.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl lc-bg-elevated border lc-border p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold lc-text-primary">
                        {n.label} ({n.lobe})
                      </span>
                      <LungRADSBadge category={n.lungRads} />
                    </div>
                    <p className="lc-text-secondary" dir="ltr">
                      {n.maxDiameterMm} x {n.minDiameterMm} mm • {n.volumeMm3}{' '}
                      mm³ • {n.meanDensityHU} HU
                    </p>
                    <p className="text-[11px] lc-text-muted">
                      {t('findings.segmentationLabel')}{' '}
                      <span
                        className={
                          n.segmentationVerified
                            ? 'text-[#10B981] font-semibold'
                            : 'text-[#F59E0B] font-semibold'
                        }
                      >
                        {n.segmentationVerified
                          ? t('findings.doctorVerified')
                          : t('findings.pendingReview')}
                      </span>
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium lc-text-secondary mb-1">
                {t('findings.observationsLabel')}
              </label>
              <textarea
                rows={3}
                value={clinicalObs}
                onChange={(e) => setClinicalObs(e.target.value)}
                placeholder={t('findings.observationsPlaceholder')}
                className="w-full rounded-xl lc-bg-input border lc-border px-3 py-2 text-xs lc-text-primary focus:outline-none focus:border-[#527FEF]"
              />
            </div>

            <button
              type="button"
              onClick={handleConfirmAllAndGenerateReport}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#10B981] hover:bg-[#059669] py-3 px-4 text-xs font-semibold text-white shadow-md transition-colors"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{t('findings.verifyAndGenerate')}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </button>

            <button
              type="button"
              onClick={() => navigate(`/doctor/study/${study.id}/report`)}
              className="w-full flex items-center justify-center gap-2 rounded-xl border lc-border lc-bg-elevated py-2.5 px-4 text-xs font-medium lc-text-secondary hover:lc-text-primary"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>{t('findings.skipToReport')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
