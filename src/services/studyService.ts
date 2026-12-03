import type { CTStudy, UrgencyLevel, ValidationCheckItem } from '../types/clinical';

/**
 * Simulated CT Study Upload & Technical Validation Service.
 * Placeholder for future DICOMweb / PACS ingestion API.
 */
export const studyService = {
  runSimulatedValidation(study: CTStudy): {
    isValid: boolean;
    checks: ValidationCheckItem[];
    rejectionReason?: string;
  } {
    const allPassed = study.validationChecks.every((c) => c.passed);
    if (allPassed && study.imageQualityStatus === 'Valid') {
      return {
        isValid: true,
        checks: study.validationChecks,
      };
    }

    return {
      isValid: false,
      checks: study.validationChecks,
      rejectionReason:
        study.rejectionReason ||
        'Study failed automated DICOM completeness or motion artifact checks.',
    };
  },

  createSimulatedCTUpload(params: {
    patientId: string;
    patientName: string;
    patientAge: number;
    patientSex: 'M' | 'F';
    modality: string;
    urgency: UrgencyLevel;
    clinicalIndication: string;
    simulatePoorQuality: boolean;
    assignedDoctorId: string;
    assignedDoctorName: string;
  }): CTStudy {
    const idNum = Math.floor(8900 + Math.random() * 900);
    const id = `STU-2026-${idNum}`;
    const today = new Date().toISOString().slice(0, 10);
    const valid = !params.simulatePoorQuality;

    return {
      id,
      accessionNumber: `ACC-${Math.floor(993000 + Math.random() * 999)}`,
      patientId: params.patientId,
      patientName: params.patientName,
      patientAge: params.patientAge,
      patientSex: params.patientSex,
      studyDate: today,
      modality: params.modality,
      seriesDescription: valid
        ? 'Axial 1.0mm Lung Kernel B70f (Demo Upload)'
        : 'Incomplete Series — Motion Artifact (Demo Upload)',
      sliceCount: valid ? 240 : 138,
      sliceThicknessMm: valid ? 1.0 : 2.5,
      kvp: 120,
      urgency: params.urgency,
      status: 'Pending Validation',
      assignedDoctorId: params.assignedDoctorId,
      assignedDoctorName: params.assignedDoctorName,
      clinicalIndication: params.clinicalIndication,
      imageQualityStatus: valid ? 'Valid' : 'Poor Quality - Rejected',
      rejectionReason: valid
        ? undefined
        : 'Simulated quality failure: respiratory motion blur and slice thickness > 1.5 mm.',
      validationCompleted: false,
      validationChecks: [
        {
          id: 'chk-1',
          label: 'CT Modality & Protocol',
          description: 'Verify thin-slice thoracic CT protocol.',
          passed: valid,
          details: valid
            ? 'Confirmed 1.0 mm LDCT protocol.'
            : 'FAILED: 2.5 mm thickness exceeds 1.5 mm requirement.',
        },
        {
          id: 'chk-2',
          label: 'Series Completeness',
          description: 'Confirm apex-to-base slice coverage.',
          passed: valid,
          details: valid
            ? '240/240 contiguous slices verified.'
            : 'FAILED: 138 slices only; apices truncated.',
        },
        {
          id: 'chk-3',
          label: 'Image Quality & Motion',
          description: 'Verify absence of motion artifact.',
          passed: valid,
          details: valid
            ? 'Diagnostic SNR verified.'
            : 'FAILED: Significant respiratory motion artifact.',
        },
        {
          id: 'chk-4',
          label: 'Orientation & Metadata',
          description: 'Verify DICOM orientation & calibration.',
          passed: true,
          details: 'HFS orientation & HU calibration intact.',
        },
      ],
      nodules: valid
        ? [
            {
              id: `NOD-${idNum}-1`,
              label: 'NOD-01',
              location: 'Right Upper Lobe (RUL), Anterior Segment',
              lobe: 'RUL',
              type: 'Solid',
              margins: 'Lobulated',
              maxDiameterMm: 8.6,
              minDiameterMm: 7.4,
              volumeMm3: 328.4,
              meanDensityHU: 22,
              lungRads: '4A',
              malignancyRiskPct: 44,
              aiConfidencePct: 88,
              uncertaintyLevel: 'Moderate',
              coords: { x: 0.33, y: 0.41, z: 0.36 },
              sliceIndexAxial: 86,
              xaiSummary:
                'Simulated AI detection on uploaded demo CT: 8.6 mm RUL solid nodule with mild lobulation.',
              attentionRegions: ['Lobulated peripheral contour', 'Central solid attenuation'],
              featureContributions: [
                {
                  feature: 'Nodule Size (8.6 mm)',
                  impact: 28,
                  valueText: '8.6 mm',
                  explanation: 'Exceeds 8 mm Lung-RADS 4A baseline threshold.',
                },
                {
                  feature: 'Upper Lobe Location',
                  impact: 14,
                  valueText: 'RUL',
                  explanation: 'Upper lobe location contributes moderately to risk estimate.',
                },
              ],
              segmentationVerified: false,
              segmentationOffsetMm: 0,
            },
          ]
        : [],
      segmentationHistory: [],
      findings: valid
        ? [
            {
              id: `FND-${idNum}-1`,
              category: 'Pulmonary Nodule',
              statement: '8.6 mm lobulated solid nodule in the right upper lobe (NOD-01).',
              source: 'AI-Suggested',
              verified: false,
              noduleId: `NOD-${idNum}-1`,
            },
          ]
        : [],
      findingsVerified: false,
      currentStage: 'validation',
      report: {
        id: `REP-${idNum}`,
        studyId: id,
        patientId: params.patientId,
        title: 'Thoracic CT Diagnostic Report',
        clinicalIndication: params.clinicalIndication,
        technique: 'Non-contrast helical chest CT reconstructed at 1.0 mm.',
        comparisonText: 'No prior CT comparison selected.',
        findingsText: '',
        noduleSummaryText: '',
        lungRadsOverall: valid ? '4A' : '1',
        impression: '',
        recommendations: '',
        doctorNotes: '',
        status: 'Not Started',
        lastUpdated: `${today} 12:00`,
        draftedBy: 'Nodex AI Template Engine (Simulated)',
      },
    };
  },
};
