import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  ArrowUpDown,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  Monitor,
  Search,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react';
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
  localizeSex,
  localizeSpecialty,
  localizeUser,
} from '../../i18n/clinicalLocalization';
import type { CaseStatus, CTStudy, UrgencyLevel } from '../../types/clinical';

const URGENCY_RANK: Record<UrgencyLevel, number> = {
  Critical: 0,
  High: 1,
  Routine: 2,
};

export const DoctorDashboardPage: React.FC = () => {
  const { currentUser, studies } = useAppState();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [urgencyFilter, setUrgencyFilter] = useState<'ALL' | UrgencyLevel>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | CaseStatus>('ALL');
  const [sortBy, setSortBy] = useState<'priority' | 'date_desc' | 'date_asc'>(
    'priority'
  );
  const [page, setPage] = useState(1);
  const [uploadOpen, setUploadOpen] = useState(false);

  const pageSize = 6;
  const displayUser = currentUser
    ? localizeUser(currentUser, i18n.language)
    : null;

  const summary = useMemo(() => {
    const urgentReview = studies.filter(
      (s) =>
        (s.urgency === 'Critical' || s.urgency === 'High') &&
        s.status !== 'Approved' &&
        s.status !== 'Released to Patient'
    ).length;
    const underEvaluation = studies.filter(
      (s) =>
        s.status === 'Under Evaluation' ||
        s.status === 'Pending Validation' ||
        s.status === 'Findings Verified'
    ).length;
    const awaitingApproval = studies.filter(
      (s) => s.status === 'Awaiting Approval' || s.status === 'Report Drafted'
    ).length;
    const approvedReports = studies.filter(
      (s) => s.status === 'Approved' || s.status === 'Released to Patient'
    ).length;

    return {
      urgentReview,
      underEvaluation,
      awaitingApproval,
      approvedReports,
    };
  }, [studies]);

  const filteredStudies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = studies.filter((s) => {
      if (urgencyFilter !== 'ALL' && s.urgency !== urgencyFilter) return false;
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
      if (q) {
        const arName = localizePatientName(s.patientName, 'ar').toLowerCase();
        const match =
          s.patientName.toLowerCase().includes(q) ||
          arName.includes(q) ||
          s.patientId.toLowerCase().includes(q) ||
          s.id.toLowerCase().includes(q) ||
          s.modality.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'priority') {
        const rankDiff = URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency];
        if (rankDiff !== 0) return rankDiff;
        return b.studyDate.localeCompare(a.studyDate);
      }
      if (sortBy === 'date_desc') {
        return b.studyDate.localeCompare(a.studyDate);
      }
      return a.studyDate.localeCompare(b.studyDate);
    });
  }, [studies, searchQuery, urgencyFilter, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredStudies.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedStudies = filteredStudies.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const quickWorkstationStudy =
    studies.find(
      (s) =>
        s.validationCompleted &&
        s.status !== 'Released to Patient' &&
        s.urgency === 'Critical'
    ) ??
    studies.find((s) => s.validationCompleted) ??
    studies[0];

  const [nowDate] = useState(() => new Date());
  const todayFormatted = nowDate.toLocaleDateString(
    i18n.language === 'ar' ? 'ar-EG' : 'en-US',
    {
      weekday: 'long',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }
  );

  const openCaseAction = (study: CTStudy) => {
    if (
      !study.validationCompleted ||
      study.status === 'Pending Validation' ||
      study.status === 'Awaiting New CT'
    ) {
      navigate(`/doctor/study/${study.id}/validate`);
      return;
    }
    if (
      study.status === 'Awaiting Approval' ||
      study.status === 'Approved' ||
      study.status === 'Released to Patient'
    ) {
      navigate(`/doctor/study/${study.id}/report`);
      return;
    }
    navigate(`/doctor/study/${study.id}/workstation`);
  };

  const getActionLabel = (study: CTStudy) => {
    if (
      !study.validationCompleted ||
      study.status === 'Pending Validation' ||
      study.status === 'Awaiting New CT'
    ) {
      return t('dashboard.actions.validate');
    }
    if (study.status === 'Awaiting Approval')
      return t('dashboard.actions.approve');
    if (study.status === 'Approved') return t('dashboard.actions.release');
    if (study.status === 'Released to Patient')
      return t('dashboard.actions.viewReport');
    return t('dashboard.actions.openWorkstation');
  };

  return (
    <div className="max-w-[1440px] mx-auto space-y-6">
      {/* Welcome Banner */}
      <section className="lc-bg-card border lc-border rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs lc-text-secondary mb-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full lc-bg-elevated border lc-border px-2.5 py-0.5">
              <Calendar className="h-3.5 w-3.5 text-[#527FEF]" />
              {todayFormatted}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#527FEF]/12 border border-[#527FEF]/25 px-2.5 py-0.5 text-[#527FEF] font-medium">
              {t('dashboard.assignedCasesCount', { count: studies.length })}
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl font-bold tracking-tight lc-text-primary">
            {t('dashboard.welcomeBack', { name: displayUser?.name })}
          </h1>
          <p className="text-sm lc-text-secondary mt-0.5">
            {displayUser?.specialty} •{' '}
            {localizeSpecialty(currentUser?.institution, i18n.language)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="flex items-center gap-2 rounded-xl border lc-border lc-bg-elevated hover:border-[#527FEF]/50 px-4 py-2.5 text-xs font-semibold lc-text-primary transition-colors"
          >
            <UploadCloud className="h-4 w-4 text-[#A69AF5]" />
            <span>{t('dashboard.uploadDemoCt')}</span>
          </button>

          {quickWorkstationStudy && (
            <button
              type="button"
              onClick={() =>
                navigate(
                  `/doctor/study/${quickWorkstationStudy.id}/workstation`
                )
              }
              className="flex items-center gap-2 rounded-xl bg-[#527FEF] hover:bg-[#6A94FF] px-4 py-2.5 text-xs font-semibold text-white shadow-md transition-colors"
            >
              <Monitor className="h-4 w-4" />
              <span>
                {t('dashboard.openWorkstation', {
                  name: localizePatientName(
                    quickWorkstationStudy.patientName,
                    i18n.language
                  ).split(' ')[0],
                })}
              </span>
            </button>
          )}
        </div>
      </section>

      {/* Summary KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="lc-bg-card border lc-border rounded-2xl p-4 sm:p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium lc-text-secondary">
              {t('dashboard.cards.urgentTitle')}
            </p>
            <p className="text-2xl font-bold font-mono-clinical text-[#F43F5E] mt-1">
              {summary.urgentReview}
            </p>
            <p className="text-[11px] lc-text-muted mt-1">
              {t('dashboard.cards.urgentSub')}
            </p>
          </div>
          <div className="h-11 w-11 rounded-xl bg-[#F43F5E]/15 border border-[#F43F5E]/30 flex items-center justify-center text-[#F43F5E]">
            <AlertOctagon className="h-5 w-5" />
          </div>
        </div>

        <div className="lc-bg-card border lc-border rounded-2xl p-4 sm:p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium lc-text-secondary">
              {t('dashboard.cards.evalTitle')}
            </p>
            <p className="text-2xl font-bold font-mono-clinical text-[#527FEF] mt-1">
              {summary.underEvaluation}
            </p>
            <p className="text-[11px] lc-text-muted mt-1">
              {t('dashboard.cards.evalSub')}
            </p>
          </div>
          <div className="h-11 w-11 rounded-xl bg-[#527FEF]/15 border border-[#527FEF]/30 flex items-center justify-center text-[#527FEF]">
            <Activity className="h-5 w-5" />
          </div>
        </div>

        <div className="lc-bg-card border lc-border rounded-2xl p-4 sm:p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium lc-text-secondary">
              {t('dashboard.cards.awaitingTitle')}
            </p>
            <p className="text-2xl font-bold font-mono-clinical text-[#F59E0B] mt-1">
              {summary.awaitingApproval}
            </p>
            <p className="text-[11px] lc-text-muted mt-1">
              {t('dashboard.cards.awaitingSub')}
            </p>
          </div>
          <div className="h-11 w-11 rounded-xl bg-[#F59E0B]/15 border border-[#F59E0B]/30 flex items-center justify-center text-[#F59E0B]">
            <FileCheck2 className="h-5 w-5" />
          </div>
        </div>

        <div className="lc-bg-card border lc-border rounded-2xl p-4 sm:p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium lc-text-secondary">
              {t('dashboard.cards.approvedTitle')}
            </p>
            <p className="text-2xl font-bold font-mono-clinical text-[#10B981] mt-1">
              {summary.approvedReports}
            </p>
            <p className="text-[11px] lc-text-muted mt-1">
              {t('dashboard.cards.approvedSub')}
            </p>
          </div>
          <div className="h-11 w-11 rounded-xl bg-[#10B981]/15 border border-[#10B981]/30 flex items-center justify-center text-[#10B981]">
            <CheckCircle2 className="h-5 w-5" />
          </div>
        </div>
      </section>

      {/* Assigned CT Worklist */}
      <section className="lc-bg-card border lc-border rounded-2xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b lc-border flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold lc-text-primary">
              {t('dashboard.worklistTitle')}
            </h2>
            <p className="text-xs lc-text-secondary mt-0.5">
              {t('dashboard.worklistSub')}
            </p>
          </div>

          {/* Search & Filters */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-56">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 lc-text-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={t('dashboard.searchPlaceholder')}
                className="w-full rounded-xl lc-bg-input border lc-border ps-8 pe-3 py-1.5 text-xs lc-text-primary focus:outline-none focus:border-[#527FEF]"
              />
            </div>

            <select
              value={urgencyFilter}
              onChange={(e) => {
                setUrgencyFilter(e.target.value as 'ALL' | UrgencyLevel);
                setPage(1);
              }}
              aria-label={t('dashboard.allUrgencies')}
              className="rounded-xl lc-bg-input border lc-border px-2.5 py-1.5 text-xs lc-text-primary focus:outline-none focus:border-[#527FEF]"
            >
              <option value="ALL">{t('dashboard.allUrgencies')}</option>
              <option value="Critical">{t('urgency.Critical')}</option>
              <option value="High">{t('urgency.High')}</option>
              <option value="Routine">{t('urgency.Routine')}</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'ALL' | CaseStatus);
                setPage(1);
              }}
              aria-label={t('dashboard.allStatuses')}
              className="rounded-xl lc-bg-input border lc-border px-2.5 py-1.5 text-xs lc-text-primary focus:outline-none focus:border-[#527FEF]"
            >
              <option value="ALL">{t('dashboard.allStatuses')}</option>
              <option value="Pending Validation">
                {t('status.Pending Validation')}
              </option>
              <option value="Awaiting New CT">
                {t('status.Awaiting New CT')}
              </option>
              <option value="Under Evaluation">
                {t('status.Under Evaluation')}
              </option>
              <option value="Findings Verified">
                {t('status.Findings Verified')}
              </option>
              <option value="Report Drafted">
                {t('status.Report Drafted')}
              </option>
              <option value="Awaiting Approval">
                {t('status.Awaiting Approval')}
              </option>
              <option value="Approved">{t('status.Approved')}</option>
              <option value="Released to Patient">
                {t('status.Released to Patient')}
              </option>
            </select>

            <div className="flex items-center gap-1 rounded-xl lc-bg-input border lc-border px-2.5 py-1.5 text-xs">
              <ArrowUpDown className="h-3.5 w-3.5 lc-text-muted" />
              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(
                    e.target.value as 'priority' | 'date_desc' | 'date_asc'
                  )
                }
                className="bg-transparent lc-text-primary focus:outline-none"
              >
                <option value="priority">{t('dashboard.sortPriority')}</option>
                <option value="date_desc">{t('dashboard.sortNewest')}</option>
                <option value="date_asc">{t('dashboard.sortOldest')}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="border-b lc-border lc-bg-elevated/60 text-[11px] font-semibold uppercase tracking-wider lc-text-secondary">
                <th className="py-3 px-4 text-start">{t('dashboard.table.priority')}</th>
                <th className="py-3 px-4 text-start">{t('dashboard.table.patientName')}</th>
                <th className="py-3 px-4 text-start">{t('dashboard.table.patientId')}</th>
                <th className="py-3 px-4 text-start">{t('dashboard.table.ageSex')}</th>
                <th className="py-3 px-4 text-start">{t('dashboard.table.studyDate')}</th>
                <th className="py-3 px-4 text-start">{t('dashboard.table.modality')}</th>
                <th className="py-3 px-4 text-start">{t('dashboard.table.lungRads')}</th>
                <th className="py-3 px-4 text-start">{t('dashboard.table.exampleNodule')}</th>
                <th className="py-3 px-4 text-start">{t('dashboard.table.riskEst')}</th>
                <th className="py-3 px-4 text-start">{t('dashboard.table.caseStatus')}</th>
                <th className="py-3 px-4 text-end">{t('dashboard.table.action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y lc-border text-xs">
              {paginatedStudies.length === 0 ? (
                <tr>
                  <td
                    colSpan={11}
                    className="py-10 text-center lc-text-secondary"
                  >
                    {t('dashboard.table.empty')}
                  </td>
                </tr>
              ) : (
                paginatedStudies.map((study) => {
                  const primaryNodule = study.nodules[0];
                  return (
                    <tr
                      key={study.id}
                      className="hover:bg-[#527FEF]/6 transition-colors"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <UrgencyBadge urgency={study.urgency} />
                      </td>
                      <td className="py-3 px-4 font-semibold lc-text-primary whitespace-nowrap">
                        <div>
                          {localizePatientName(study.patientName, i18n.language)}
                        </div>
                        <div className="text-[11px] font-normal lc-text-muted font-mono-clinical">
                          {study.id}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono-clinical lc-text-secondary whitespace-nowrap">
                        {study.patientId}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap lc-text-secondary">
                        {study.patientAge}
                        {t('common.yearsShort')} /{' '}
                        {localizeSex(study.patientSex, i18n.language)}
                      </td>
                      <td className="py-3 px-4 font-mono-clinical lc-text-secondary whitespace-nowrap">
                        {study.studyDate}
                      </td>
                      <td className="py-3 px-4 lc-text-secondary max-w-[170px] truncate">
                        {localizeModality(study.modality, i18n.language)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {primaryNodule ? (
                          <LungRADSBadge category={primaryNodule.lungRads} />
                        ) : (
                          <span className="lc-text-muted">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 lc-text-secondary whitespace-nowrap">
                        {primaryNodule ? (
                          <div>
                            <span className="font-medium lc-text-primary">
                              {primaryNodule.lobe} •{' '}
                              {primaryNodule.maxDiameterMm} {t('common.mm')}
                            </span>
                            <span className="block text-[11px] lc-text-muted">
                              {t(`clinical.noduleType.${primaryNodule.type}`)}
                              {study.nodules.length > 1
                                ? ` ${t('dashboard.table.moreNodules', {
                                    count: study.nodules.length - 1,
                                  })}`
                                : ''}
                            </span>
                          </div>
                        ) : study.imageQualityStatus ===
                          'Poor Quality - Rejected' ? (
                          <span className="text-[#F43F5E] text-[11px] font-medium">
                            {t('dashboard.table.qualityHold')}
                          </span>
                        ) : (
                          <span className="lc-text-muted">
                            {t('dashboard.table.noneFlagged')}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono-clinical whitespace-nowrap">
                        {primaryNodule ? (
                          <span
                            className={`font-semibold ${
                              primaryNodule.malignancyRiskPct >= 60
                                ? 'text-[#F43F5E]'
                                : primaryNodule.malignancyRiskPct >= 25
                                ? 'text-[#F59E0B]'
                                : 'text-[#10B981]'
                            }`}
                          >
                            {primaryNodule.malignancyRiskPct}%
                          </span>
                        ) : (
                          <span className="lc-text-muted">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusBadge status={study.status} />
                      </td>
                      <td className="py-3 px-4 text-end whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              navigate(`/doctor/study/${study.id}/validate`)
                            }
                            title={t('dashboard.actions.validate')}
                            className="rounded-lg border lc-border p-1.5 lc-text-secondary hover:text-[#527FEF] hover:border-[#527FEF]/40 transition-colors"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openCaseAction(study)}
                            className="rounded-lg bg-[#527FEF]/15 hover:bg-[#527FEF] text-[#527FEF] hover:text-white border border-[#527FEF]/30 px-3 py-1.5 text-xs font-semibold transition-colors"
                          >
                            {getActionLabel(study)}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 border-t lc-border flex items-center justify-between text-xs lc-text-secondary">
          <span>
            {t('dashboard.pagination', {
              shown: paginatedStudies.length,
              total: filteredStudies.length,
            })}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border lc-border p-1.5 disabled:opacity-40 hover:bg-[#527FEF]/10"
              aria-label={t('common.back')}
            >
              <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
            </button>
            <span className="px-2 font-mono-clinical">
              {t('dashboard.pageOf', { page: safePage, total: totalPages })}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border lc-border p-1.5 disabled:opacity-40 hover:bg-[#527FEF]/10"
              aria-label={t('common.next')}
            >
              <ChevronRight className="h-4 w-4 rtl:rotate-180" />
            </button>
          </div>
        </div>
      </section>

      <UploadCTModal open={uploadOpen} onClose={() => setUploadOpen(false)} />
    </div>
  );
};
