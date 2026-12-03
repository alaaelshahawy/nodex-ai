import React from 'react';
import {
  Check,
  FileCheck2,
  FileSignature,
  FileText,
  GitCompare,
  Layers,
  Microscope,
  Monitor,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { CTStudy, WorkflowStageId } from '../../types/clinical';

export interface WorkflowStepDef {
  id: WorkflowStageId;
  routeSuffix: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const WORKFLOW_STEPS: WorkflowStepDef[] = [
  { id: 'validation', routeSuffix: 'validate', icon: ShieldCheck },
  { id: 'workstation', routeSuffix: 'workstation', icon: Monitor },
  { id: 'comparison', routeSuffix: 'workstation?tab=compare', icon: GitCompare },
  { id: 'xai', routeSuffix: 'workstation?tab=xai', icon: Microscope },
  { id: 'segmentation', routeSuffix: 'workstation?tab=segmentation', icon: Layers },
  { id: 'findings', routeSuffix: 'findings', icon: FileCheck2 },
  { id: 'report', routeSuffix: 'report', icon: FileText },
  { id: 'approval', routeSuffix: 'report?mode=approve', icon: FileSignature },
  { id: 'release', routeSuffix: 'report?mode=release', icon: Send },
];

interface WorkflowStepperProps {
  study: CTStudy;
  activeStage: WorkflowStageId;
  onSelectStep: (step: WorkflowStepDef) => void;
}

export const WorkflowStepper: React.FC<WorkflowStepperProps> = ({
  study,
  activeStage,
  onSelectStep,
}) => {
  const { t } = useTranslation();
  const activeIdx = WORKFLOW_STEPS.findIndex((s) => s.id === activeStage);

  const isStepDone = (stepId: WorkflowStageId, idx: number) => {
    if (stepId === 'validation') return study.validationCompleted;
    if (stepId === 'findings') return study.findingsVerified;
    if (stepId === 'report')
      return (
        study.report.status === 'Verified' ||
        study.report.status === 'Approved' ||
        study.report.status === 'Released to Patient'
      );
    if (stepId === 'approval')
      return (
        study.report.status === 'Approved' ||
        study.report.status === 'Released to Patient'
      );
    if (stepId === 'release') return study.report.status === 'Released to Patient';
    return idx < activeIdx && study.validationCompleted;
  };

  return (
    <div className="lc-bg-card border lc-border rounded-xl px-3 py-2.5 overflow-x-auto">
      <div className="flex items-center gap-1.5 min-w-max">
        {WORKFLOW_STEPS.map((step, idx) => {
          const Icon = step.icon;
          const isActive = step.id === activeStage;
          const done = isStepDone(step.id, idx);
          const locked =
            idx > 0 &&
            (!study.validationCompleted || study.status === 'Awaiting New CT');

          return (
            <React.Fragment key={step.id}>
              <button
                type="button"
                disabled={locked}
                onClick={() => onSelectStep(step)}
                title={
                  locked
                    ? t('workflow.lockedTooltip')
                    : t(`workflow.${step.id}.label`)
                }
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-[#527FEF] text-white shadow-sm'
                    : done
                    ? 'bg-[#10B981]/12 text-[#10B981] hover:bg-[#10B981]/20 border border-[#10B981]/25'
                    : locked
                    ? 'opacity-40 cursor-not-allowed lc-text-muted'
                    : 'lc-text-secondary hover:bg-[#527FEF]/10 hover:text-[#527FEF]'
                }`}
              >
                {done && !isActive ? (
                  <Check className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>{t(`workflow.${step.id}.short`)}</span>
              </button>
              {idx < WORKFLOW_STEPS.length - 1 && (
                <div className="h-px w-3 bg-current opacity-15 shrink-0" />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
