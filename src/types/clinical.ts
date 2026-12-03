export type UserRole = 'doctor' | 'patient';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  specialty?: string;
  institution?: string;
  licenseNumber?: string;
  patientId?: string;
  avatarInitials: string;
}

export type UrgencyLevel = 'Critical' | 'High' | 'Routine';

export type CaseStatus =
  | 'Pending Validation'
  | 'Awaiting New CT'
  | 'Under Evaluation'
  | 'Findings Verified'
  | 'Report Drafted'
  | 'Awaiting Approval'
  | 'Approved'
  | 'Released to Patient';

export type WorkflowStageId =
  | 'validation'
  | 'workstation'
  | 'comparison'
  | 'xai'
  | 'segmentation'
  | 'findings'
  | 'report'
  | 'approval'
  | 'release';

export interface ValidationCheckItem {
  id: string;
  label: string;
  description: string;
  passed: boolean;
  details: string;
}

export type NoduleType = 'Solid' | 'Part-Solid' | 'Ground-Glass (GGO)' | 'Calcified';

export type LungRADSCategory = '1' | '2' | '3' | '4A' | '4B' | '4X';

export interface FeatureContribution {
  feature: string;
  impact: number; // -100 to 100, positive increases malignancy risk
  valueText: string;
  explanation: string;
}

export interface SegmentationPoint {
  x: number; // normalized 0..1 relative to axial image
  y: number; // normalized 0..1 relative to axial image
}

export interface SegmentationCorrection {
  id: string;
  noduleId: string;
  noduleLabel: string;
  doctorName: string;
  timestamp: string;
  reason: string;
  originalRadiusFactor: number;
  correctedRadiusFactor: number;
  brushStrokeCount: number;
  originalAreaMm2: number;
  correctedAreaMm2: number;
  status: 'Saved for Model Improvement Pipeline';
}

export interface Nodule {
  id: string;
  label: string; // e.g., "NOD-01"
  location: string; // e.g., "Right Upper Lobe (RUL), Apical Segment"
  lobe: 'RUL' | 'RML' | 'RLL' | 'LUL' | 'LLL';
  type: NoduleType;
  margins: 'Spiculated' | 'Lobulated' | 'Smooth' | 'Irregular';
  maxDiameterMm: number;
  minDiameterMm: number;
  volumeMm3: number;
  meanDensityHU: number;
  lungRads: LungRADSCategory;
  malignancyRiskPct: number;
  aiConfidencePct: number;
  uncertaintyLevel: 'Low' | 'Moderate' | 'High';
  // Normalized 3D coordinates inside thoracic volume (0..1)
  coords: {
    x: number; // left-right (0=patient right/viewer left, 1=patient left/viewer right)
    y: number; // anterior-posterior (0=anterior, 1=posterior)
    z: number; // superior-inferior (0=apex, 1=base)
  };
  sliceIndexAxial: number;
  xaiSummary: string;
  attentionRegions: string[];
  featureContributions: FeatureContribution[];
  segmentationVerified: boolean;
  segmentationOffsetMm: number; // adjusted via manual brush/boundary editor
  // Optional prior study metrics for comparison
  priorMetrics?: {
    maxDiameterMm: number;
    volumeMm3: number;
    meanDensityHU: number;
    status: 'Interval Growth' | 'Stable' | 'New Nodule' | 'Slight Regression';
  };
}

export interface ClinicalFinding {
  id: string;
  category: 'Pulmonary Nodule' | 'Parenchyma' | 'Airways' | 'Pleura & Mediastinum' | 'Incidental';
  statement: string;
  source: 'AI-Suggested' | 'Doctor-Added';
  verified: boolean;
  noduleId?: string;
}

export interface DiagnosticReport {
  id: string;
  studyId: string;
  patientId: string;
  title: string;
  clinicalIndication: string;
  technique: string;
  comparisonText: string;
  findingsText: string;
  noduleSummaryText: string;
  lungRadsOverall: LungRADSCategory;
  impression: string;
  recommendations: string;
  doctorNotes: string;
  status: 'Not Started' | 'AI Draft' | 'Doctor Edited' | 'Verified' | 'Approved' | 'Released to Patient';
  lastUpdated: string;
  draftedBy: string;
  approvedBy?: string;
  approvedAt?: string;
  digitalSignature?: string;
  releasedAt?: string;
  releasedBy?: string;
}

export interface PriorCTStudy {
  id: string;
  studyDate: string;
  modality: string;
  sliceCount: number;
  summary: string;
}

export interface CTStudy {
  id: string;
  accessionNumber: string;
  patientId: string;
  patientName: string;
  patientAge: number;
  patientSex: 'M' | 'F';
  studyDate: string;
  modality: string;
  seriesDescription: string;
  sliceCount: number;
  sliceThicknessMm: number;
  kvp: number;
  urgency: UrgencyLevel;
  status: CaseStatus;
  assignedDoctorId: string;
  assignedDoctorName: string;
  clinicalIndication: string;
  imageQualityStatus: 'Valid' | 'Poor Quality - Rejected';
  rejectionReason?: string;
  validationChecks: ValidationCheckItem[];
  validationCompleted: boolean;
  priorStudy?: PriorCTStudy;
  nodules: Nodule[];
  segmentationHistory: SegmentationCorrection[];
  findings: ClinicalFinding[];
  findingsVerified: boolean;
  report: DiagnosticReport;
  currentStage: WorkflowStageId;
}

export interface Patient {
  id: string;
  mrn: string;
  name: string;
  age: number;
  sex: 'M' | 'F';
  dob: string;
  smokingHistory: string;
  primaryPhysician: string;
  contactEmail: string;
  studyIds: string[];
}

export interface SecondOpinionRequest {
  id: string;
  studyId: string;
  patientName: string;
  requestedBy: string;
  consultantName: string;
  consultantSpecialty: string;
  reason: string;
  urgency: UrgencyLevel;
  status: 'Pending Review' | 'Feedback Received';
  requestedAt: string;
  consultantNote?: string;
}

export interface NotificationItem {
  id: string;
  recipientRole: UserRole;
  recipientPatientId?: string;
  title: string;
  message: string;
  timestamp: string;
  type: 'urgent' | 'info' | 'success' | 'warning';
  read: boolean;
  studyId?: string;
}

export interface WorkstationPreferences {
  defaultWindowPreset: 'Lung' | 'Mediastinal' | 'Bone';
  showCrosshairs: boolean;
  defaultOverlayMode: 'original' | 'mask' | 'heatmap' | 'combined';
  autoAdvanceFindings: boolean;
}
