import type { CTStudy, DiagnosticReport, Patient } from '../types/clinical';

export interface PatientPortalStudyView {
  studyId: string;
  studyDate: string;
  modality: string;
  reviewingDoctor: string;
  portalStage:
    | 'CT Received'
    | 'Under Review'
    | 'Report Being Prepared'
    | 'Report Approved'
    | 'Report Released';
  releasedReport: DiagnosticReport | null;
}

/**
 * Strictly Scoped Patient Portal Service.
 * Enforces that patients ONLY see their own studies and ONLY see
 * diagnostic report contents once status === 'Released to Patient'.
 * Internal AI confidence, malignancy risk percentages, XAI heatmaps,
 * and unapproved drafts are NEVER exposed here.
 */
export const patientPortalService = {
  getPatientProfile(patients: Patient[], patientId?: string): Patient | null {
    if (!patientId) return null;
    return patients.find((p) => p.id === patientId) ?? null;
  },

  getPatientStudies(
    studies: CTStudy[],
    patientId?: string
  ): PatientPortalStudyView[] {
    if (!patientId) return [];

    return studies
      .filter((s) => s.patientId === patientId)
      .sort((a, b) => b.studyDate.localeCompare(a.studyDate))
      .map((s) => {
        let portalStage: PatientPortalStudyView['portalStage'] = 'CT Received';

        if (s.report.status === 'Released to Patient') {
          portalStage = 'Report Released';
        } else if (s.report.status === 'Approved') {
          portalStage = 'Report Approved';
        } else if (
          s.report.status === 'AI Draft' ||
          s.report.status === 'Doctor Edited' ||
          s.report.status === 'Verified' ||
          s.status === 'Awaiting Approval' ||
          s.status === 'Report Drafted'
        ) {
          portalStage = 'Report Being Prepared';
        } else if (
          s.status === 'Under Evaluation' ||
          s.status === 'Findings Verified'
        ) {
          portalStage = 'Under Review';
        } else {
          portalStage = 'CT Received';
        }

        return {
          studyId: s.id,
          studyDate: s.studyDate,
          modality: s.modality,
          reviewingDoctor: s.assignedDoctorName,
          portalStage,
          // Security gate: ONLY expose report if explicitly released to patient
          releasedReport:
            s.report.status === 'Released to Patient' ? s.report : null,
        };
      });
  },
};
