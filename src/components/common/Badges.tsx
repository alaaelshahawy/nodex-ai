import React from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileEdit,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { CaseStatus, LungRADSCategory, UrgencyLevel } from '../../types/clinical';

export const UrgencyBadge: React.FC<{ urgency: UrgencyLevel }> = ({ urgency }) => {
  const { t } = useTranslation();
  const styles: Record<UrgencyLevel, { cls: string; icon: React.ReactNode }> = {
    Critical: {
      cls: 'bg-[#F43F5E]/15 text-[#F43F5E] border-[#F43F5E]/35',
      icon: <AlertOctagon className="h-3.5 w-3.5 shrink-0" />,
    },
    High: {
      cls: 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/35',
      icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0" />,
    },
    Routine: {
      cls: 'bg-[#527FEF]/15 text-[#527FEF] border-[#527FEF]/35',
      icon: <Clock className="h-3.5 w-3.5 shrink-0" />,
    },
  };

  const s = styles[urgency];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${s.cls}`}
    >
      {s.icon}
      {t(`urgency.${urgency}`)}
    </span>
  );
};

export const StatusBadge: React.FC<{ status: CaseStatus }> = ({ status }) => {
  const { t } = useTranslation();
  const map: Record<CaseStatus, { cls: string; icon: React.ReactNode }> = {
    'Pending Validation': {
      cls: 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/35',
      icon: <Clock className="h-3.5 w-3.5 shrink-0" />,
    },
    'Awaiting New CT': {
      cls: 'bg-[#F43F5E]/15 text-[#F43F5E] border-[#F43F5E]/35',
      icon: <ShieldAlert className="h-3.5 w-3.5 shrink-0" />,
    },
    'Under Evaluation': {
      cls: 'bg-[#527FEF]/15 text-[#527FEF] border-[#527FEF]/35',
      icon: <Clock className="h-3.5 w-3.5 shrink-0" />,
    },
    'Findings Verified': {
      cls: 'bg-[#A69AF5]/15 text-[#A69AF5] border-[#A69AF5]/35',
      icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />,
    },
    'Report Drafted': {
      cls: 'bg-[#A69AF5]/15 text-[#A69AF5] border-[#A69AF5]/35',
      icon: <FileEdit className="h-3.5 w-3.5 shrink-0" />,
    },
    'Awaiting Approval': {
      cls: 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/35',
      icon: <FileCheck2 className="h-3.5 w-3.5 shrink-0" />,
    },
    Approved: {
      cls: 'bg-[#10B981]/15 text-[#10B981] border-[#10B981]/35',
      icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />,
    },
    'Released to Patient': {
      cls: 'bg-[#10B981]/20 text-[#10B981] border-[#10B981]/45',
      icon: <Send className="h-3.5 w-3.5 shrink-0" />,
    },
  };

  const s = map[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${s.cls}`}
    >
      {s.icon}
      {t(`status.${status}`)}
    </span>
  );
};

export const LungRADSBadge: React.FC<{ category: LungRADSCategory }> = ({
  category,
}) => {
  const highRisk = category === '4A' || category === '4B' || category === '4X';
  const medRisk = category === '3';
  const cls = highRisk
    ? 'bg-[#F43F5E]/15 text-[#F43F5E] border-[#F43F5E]/35'
    : medRisk
    ? 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/35'
    : 'bg-[#10B981]/15 text-[#10B981] border-[#10B981]/35';

  return (
    <span
      dir="ltr"
      className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-mono-clinical font-semibold ${cls}`}
      title={`Lung-RADS ${category}`}
    >
      LR-{category}
    </span>
  );
};
