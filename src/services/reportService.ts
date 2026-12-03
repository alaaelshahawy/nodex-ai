import type { CTStudy, DiagnosticReport, LungRADSCategory } from '../types/clinical';

const LUNG_RADS_GUIDANCE: Record<LungRADSCategory, string> = {
  '1': 'Negative — Continue annual screening with LDCT in 12 months.',
  '2': 'Benign appearance or behavior — Continue annual screening with LDCT in 12 months.',
  '3': 'Probably benign — Recommend 6-month follow-up low-dose chest CT.',
  '4A': 'Suspicious — Recommend 3-month LDCT follow-up; PET/CT may be considered if solid component >= 8 mm.',
  '4B': 'Very suspicious — Recommend chest CT with or without contrast, PET/CT, and/or tissue sampling depending on clinical context.',
  '4X': 'Very suspicious with additional suspicious features — Recommend urgent multidisciplinary thoracic oncology evaluation, PET/CT, and/or biopsy.',
};

/**
 * Simulated Radiology Report Generation, Approval, and Release Service.
 * Uses structured clinical templates (not a live LLM) and simulated digital signatures.
 */
export const reportService = {
  generateGuidelineDraft(study: CTStudy, doctorName: string): DiagnosticReport {
    const verifiedFindings = study.findings.filter((f) => f.verified);
    const activeFindings =
      verifiedFindings.length > 0 ? verifiedFindings : study.findings;

    const highestLungRads = study.nodules.reduce<LungRADSCategory>((acc, n) => {
      const order: LungRADSCategory[] = ['1', '2', '3', '4A', '4B', '4X'];
      return order.indexOf(n.lungRads) > order.indexOf(acc) ? n.lungRads : acc;
    }, '1');

    const noduleSummaryText =
      study.nodules.length > 0
        ? study.nodules
            .map((n) => {
              const priorNote = n.priorMetrics
                ? ` (Prior: ${n.priorMetrics.maxDiameterMm} mm — ${n.priorMetrics.status})`
                : ' (No prior comparison)';
              return `${n.label} — ${n.location}: ${n.maxDiameterMm} x ${n.minDiameterMm} mm ${n.type.toLowerCase()} nodule, ${n.margins.toLowerCase()} margins, volume ${n.volumeMm3} mm³, mean ${n.meanDensityHU} HU, Lung-RADS ${n.lungRads}${priorNote}.`;
            })
            .join('\n')
        : 'No discrete suspicious pulmonary nodules identified.';

    const findingsBody =
      activeFindings.length > 0
        ? activeFindings.map((f) => `• [${f.category}] ${f.statement}`).join('\n')
        : '• No acute parenchymal consolidation, pleural effusion, or pneumothorax identified.';

    const comparisonText = study.priorStudy
      ? `Compared with prior ${study.priorStudy.modality} dated ${study.priorStudy.studyDate} (${study.priorStudy.id}). ${study.priorStudy.summary}`
      : 'No prior chest CT examinations are available in the Nodex AI archive for comparison.';

    const primaryNodule = study.nodules[0];
    const impression = primaryNodule
      ? `1. ${primaryNodule.maxDiameterMm} mm ${primaryNodule.margins.toLowerCase()} ${primaryNodule.type.toLowerCase()} nodule in the ${primaryNodule.location} (Lung-RADS ${highestLungRads})${
          primaryNodule.priorMetrics
            ? `, demonstrating ${primaryNodule.priorMetrics.status.toLowerCase()} compared with ${study.priorStudy?.studyDate ?? 'prior study'}`
            : ''
        }.\n2. ${
          study.nodules.length > 1
            ? `${study.nodules.length - 1} additional pulmonary nodule(s) documented above.`
            : 'No additional suspicious pulmonary lesions identified.'
        }`
      : '1. No suspicious pulmonary nodules detected on current evaluation (Lung-RADS 1).';

    const recommendations = `${LUNG_RADS_GUIDANCE[highestLungRads]} Clinical correlation with the ordering physician is advised.`;

    return {
      ...study.report,
      clinicalIndication: study.clinicalIndication,
      technique: `Helical ${study.modality} acquired at ${study.kvp} kVp and reconstructed at ${study.sliceThicknessMm} mm contiguous slice thickness (${study.sliceCount} images).`,
      comparisonText,
      findingsText: `PULMONARY FINDINGS:\n${findingsBody}\n\nMEDIASTINUM & PLEURA:\nEvaluated with dedicated soft-tissue windowing; no unexpected acute thoracic emergency identified.`,
      noduleSummaryText,
      lungRadsOverall: highestLungRads,
      impression,
      recommendations,
      status: 'AI Draft',
      lastUpdated: new Date().toISOString().replace('T', ' ').slice(0, 16),
      draftedBy: `${doctorName} (Template Draft — Research Demo)`,
    };
  },

  approveAndSignReport(
    report: DiagnosticReport,
    doctorName: string
  ): DiagnosticReport {
    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const sigSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
    return {
      ...report,
      status: 'Approved',
      approvedBy: doctorName,
      approvedAt: now,
      lastUpdated: now,
      digitalSignature: `SIG-DEMO-${report.studyId.slice(-4)}-${sigSuffix}`,
    };
  },

  releaseReportToPatient(
    report: DiagnosticReport,
    doctorName: string
  ): DiagnosticReport {
    if (report.status !== 'Approved') {
      throw new Error('Only signed and approved reports may be released.');
    }
    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
    return {
      ...report,
      status: 'Released to Patient',
      releasedAt: now,
      releasedBy: doctorName,
      lastUpdated: now,
    };
  },

  downloadPlainTextReport(study: CTStudy) {
    const r = study.report;
    const content = [
      '====================================================================',
      'NODEX AI RADIOLOGY REPORT (RESEARCH DEMONSTRATION — FICTIONAL DATA)',
      '====================================================================',
      `Report Title:    ${r.title}`,
      `Study ID:        ${study.id} (Accession: ${study.accessionNumber})`,
      `Patient Name:    ${study.patientName} (ID: ${study.patientId})`,
      `Age / Sex:       ${study.patientAge}y / ${study.patientSex}`,
      `Exam Date:       ${study.studyDate}`,
      `Modality:        ${study.modality}`,
      `Report Status:   ${r.status}`,
      '--------------------------------------------------------------------',
      'CLINICAL INDICATION:',
      r.clinicalIndication,
      '',
      'TECHNIQUE:',
      r.technique,
      '',
      'COMPARISON:',
      r.comparisonText,
      '',
      'FINDINGS:',
      r.findingsText,
      '',
      'NODULE SUMMARY:',
      r.noduleSummaryText,
      '',
      `LUNG-RADS CATEGORY: ${r.lungRadsOverall}`,
      '',
      'IMPRESSION:',
      r.impression,
      '',
      'RECOMMENDATIONS:',
      r.recommendations,
      '--------------------------------------------------------------------',
      `Approved By:       ${r.approvedBy ?? 'Pending'}`,
      `Digital Signature: ${r.digitalSignature ?? 'Not Signed'}`,
      `Released At:       ${r.releasedAt ?? 'Not Released'}`,
      '====================================================================',
      'NOTICE: Simulated university research demonstration. Discuss all',
      'medical findings and follow-up plans directly with your physician.',
      '====================================================================',
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NodexAI_Report_${study.id}_${study.patientName.replace(/\s+/g, '_')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },
};
