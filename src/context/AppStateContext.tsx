import React, { createContext, useContext, useEffect, useState } from 'react';
import i18n from '../i18n';
import {
  DEFAULT_WORKSTATION_PREFS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PATIENTS,
  INITIAL_SECOND_OPINIONS,
  INITIAL_STUDIES,
} from '../data/mockData';
import { aiService } from '../services/aiService';
import { authService } from '../services/authService';
import { reportService } from '../services/reportService';
import { studyService } from '../services/studyService';
import type {
  ClinicalFinding,
  CTStudy,
  DiagnosticReport,
  NotificationItem,
  Patient,
  SecondOpinionRequest,
  UrgencyLevel,
  User,
  UserRole,
  WorkflowStageId,
  WorkstationPreferences,
} from '../types/clinical';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'info' | 'warning' | 'error';
}

interface PersistedState {
  currentUser: User | null;
  theme: 'dark' | 'light';
  studies: CTStudy[];
  patients: Patient[];
  secondOpinions: SecondOpinionRequest[];
  notifications: NotificationItem[];
  workstationPrefs: WorkstationPreferences;
}

const STORAGE_KEY = 'nodex_ai_demo_state_v1';

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        currentUser: parsed.currentUser ?? null,
        theme: parsed.theme ?? 'dark',
        studies: parsed.studies && parsed.studies.length > 0 ? parsed.studies : INITIAL_STUDIES,
        patients: parsed.patients && parsed.patients.length > 0 ? parsed.patients : INITIAL_PATIENTS,
        secondOpinions: parsed.secondOpinions ?? INITIAL_SECOND_OPINIONS,
        notifications: parsed.notifications ?? INITIAL_NOTIFICATIONS,
        workstationPrefs: parsed.workstationPrefs ?? DEFAULT_WORKSTATION_PREFS,
      };
    }
  } catch {
    // Fallback to clean demo state
  }
  return {
    currentUser: null,
    theme: 'dark',
    studies: INITIAL_STUDIES,
    patients: INITIAL_PATIENTS,
    secondOpinions: INITIAL_SECOND_OPINIONS,
    notifications: INITIAL_NOTIFICATIONS,
    workstationPrefs: DEFAULT_WORKSTATION_PREFS,
  };
}

interface AppStateContextValue {
  currentUser: User | null;
  theme: 'dark' | 'light';
  studies: CTStudy[];
  patients: Patient[];
  secondOpinions: SecondOpinionRequest[];
  notifications: NotificationItem[];
  workstationPrefs: WorkstationPreferences;
  toasts: ToastMessage[];
  toggleTheme: () => void;
  setTheme: (theme: 'dark' | 'light') => void;
  loginAsDemoUser: (userId: string) => boolean;
  loginWithCredentials: (email: string, role: UserRole) => boolean;
  logout: () => void;
  updateWorkstationPrefs: (prefs: Partial<WorkstationPreferences>) => void;
  updateUserProfile: (updates: Partial<User>) => void;
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  // Workflow actions
  validateStudy: (studyId: string) => { isValid: boolean; reason?: string };
  requestNewCTScan: (studyId: string, reasonNote?: string) => void;
  uploadSimulatedStudy: (params: {
    patientId: string;
    modality: string;
    urgency: UrgencyLevel;
    clinicalIndication: string;
    simulatePoorQuality: boolean;
  }) => CTStudy | null;
  setStudyStage: (studyId: string, stage: WorkflowStageId) => void;
  confirmSegmentation: (studyId: string, noduleId: string) => void;
  saveSegmentationCorrection: (params: {
    studyId: string;
    noduleId: string;
    reason: string;
    originalRadiusFactor: number;
    correctedRadiusFactor: number;
    brushStrokeCount: number;
  }) => void;
  updateStudyFindings: (
    studyId: string,
    findings: ClinicalFinding[],
    verified: boolean
  ) => void;
  generateDraftReport: (studyId: string) => void;
  updateStudyReport: (studyId: string, updates: Partial<DiagnosticReport>) => void;
  approveAndSignReport: (studyId: string) => void;
  releaseReportToPatient: (studyId: string) => void;
  createSecondOpinion: (params: {
    studyId: string;
    consultantName: string;
    consultantSpecialty: string;
    reason: string;
    urgency: UrgencyLevel;
  }) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  resetDemoData: () => void;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export const AppStateProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues in demo
    }
  }, [state]);

  const addToast = (toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const toggleTheme = () => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const setTheme = (theme: 'dark' | 'light') => {
    setState((prev) => ({ ...prev, theme }));
  };

  const loginAsDemoUser = (userId: string) => {
    const user = authService.loginWithDemoAccount(userId);
    if (!user) return false;
    setState((prev) => ({ ...prev, currentUser: user }));
    addToast({
      title: i18n.t('toasts.signedIn', { name: user.name }),
      description:
        user.role === 'doctor'
          ? i18n.t('toasts.signedInDoctorDesc')
          : i18n.t('toasts.signedInPatientDesc'),
      variant: 'success',
    });
    return true;
  };

  const loginWithCredentials = (email: string, role: UserRole) => {
    const user = authService.loginWithEmail(email, role);
    if (!user) return false;
    setState((prev) => ({ ...prev, currentUser: user }));
    addToast({
      title: i18n.t('toasts.welcomeUser', { name: user.name }),
      variant: 'success',
    });
    return true;
  };

  const logout = () => {
    setState((prev) => ({ ...prev, currentUser: null }));
  };

  const updateWorkstationPrefs = (prefs: Partial<WorkstationPreferences>) => {
    setState((prev) => ({
      ...prev,
      workstationPrefs: { ...prev.workstationPrefs, ...prefs },
    }));
    addToast({ title: i18n.t('toasts.prefsSaved'), variant: 'success' });
  };

  const updateUserProfile = (updates: Partial<User>) => {
    setState((prev) => {
      if (!prev.currentUser) return prev;
      return {
        ...prev,
        currentUser: { ...prev.currentUser, ...updates },
      };
    });
    addToast({ title: i18n.t('toasts.profileSaved'), variant: 'success' });
  };

  const validateStudy = (studyId: string) => {
    const target = state.studies.find((s) => s.id === studyId);
    if (!target) return { isValid: false, reason: 'Study not found.' };
    const result = studyService.runSimulatedValidation(target);

    setState((prev) => ({
      ...prev,
      studies: prev.studies.map((s) =>
        s.id === studyId
          ? {
              ...s,
              validationCompleted: result.isValid,
              status: result.isValid ? 'Under Evaluation' : s.status,
              currentStage: result.isValid ? 'workstation' : 'validation',
            }
          : s
      ),
    }));

    if (result.isValid) {
      addToast({
        title: i18n.t('toasts.validationPassed'),
        description: i18n.t('toasts.validationPassedDesc', { id: target.id }),
        variant: 'success',
      });
    } else {
      addToast({
        title: i18n.t('toasts.validationFailed'),
        description: i18n.t('toasts.validationFailedDesc'),
        variant: 'error',
      });
    }
    return { isValid: result.isValid, reason: result.rejectionReason };
  };

  const requestNewCTScan = (studyId: string, reasonNote?: string) => {
    const target = state.studies.find((s) => s.id === studyId);
    setState((prev) => ({
      ...prev,
      studies: prev.studies.map((s) =>
        s.id === studyId
          ? {
              ...s,
              status: 'Awaiting New CT',
              validationCompleted: false,
              rejectionReason: reasonNote?.trim() || s.rejectionReason,
            }
          : s
      ),
      notifications: target
        ? [
            {
              id: `NOTIF-${Date.now()}`,
              recipientRole: 'doctor',
              title: 'Repeat CT Scan Requested',
              message: `Status updated to "Awaiting New CT" for ${target.patientName} (${target.id}).`,
              timestamp: 'Just now',
              type: 'warning',
              read: false,
              studyId,
            },
            ...prev.notifications,
          ]
        : prev.notifications,
    }));

    addToast({
      title: i18n.t('toasts.repeatRequested'),
      description: i18n.t('toasts.repeatRequestedDesc'),
      variant: 'warning',
    });
  };

  const uploadSimulatedStudy = (params: {
    patientId: string;
    modality: string;
    urgency: UrgencyLevel;
    clinicalIndication: string;
    simulatePoorQuality: boolean;
  }) => {
    const patient = state.patients.find((p) => p.id === params.patientId);
    if (!patient) return null;

    const doctorName = state.currentUser?.name ?? 'Dr. Elena Vance, MD';
    const doctorId = state.currentUser?.id ?? 'DOC-01';

    const newStudy = studyService.createSimulatedCTUpload({
      patientId: patient.id,
      patientName: patient.name,
      patientAge: patient.age,
      patientSex: patient.sex,
      modality: params.modality,
      urgency: params.urgency,
      clinicalIndication: params.clinicalIndication,
      simulatePoorQuality: params.simulatePoorQuality,
      assignedDoctorId: doctorId,
      assignedDoctorName: doctorName,
    });

    setState((prev) => ({
      ...prev,
      studies: [newStudy, ...prev.studies],
      patients: prev.patients.map((p) =>
        p.id === patient.id
          ? { ...p, studyIds: [newStudy.id, ...p.studyIds] }
          : p
      ),
      notifications: [
        {
          id: `NOTIF-${Date.now()}`,
          recipientRole: 'doctor',
          title: 'New Demo CT Uploaded',
          message: `${patient.name} (${newStudy.id}) queued for technical validation.`,
          timestamp: 'Just now',
          type: params.simulatePoorQuality ? 'warning' : 'info',
          read: false,
          studyId: newStudy.id,
        },
        ...prev.notifications,
      ],
    }));

    addToast({
      title: i18n.t('toasts.demoUploaded'),
      description: i18n.t('toasts.demoUploadedDesc', { id: newStudy.id }),
      variant: 'success',
    });

    return newStudy;
  };

  const setStudyStage = (studyId: string, stage: WorkflowStageId) => {
    setState((prev) => ({
      ...prev,
      studies: prev.studies.map((s) =>
        s.id === studyId ? { ...s, currentStage: stage } : s
      ),
    }));
  };

  const confirmSegmentation = (studyId: string, noduleId: string) => {
    const study = state.studies.find((s) => s.id === studyId);
    const nodule = study?.nodules.find((n) => n.id === noduleId);
    if (!study || !nodule) return;

    const record = aiService.buildSegmentationCorrectionRecord({
      nodule,
      doctorName: state.currentUser?.name ?? 'Dr. Elena Vance, MD',
      reason: 'Automated AI nodule contour confirmed without manual edits.',
      originalRadiusFactor: 1.0,
      correctedRadiusFactor: 1.0,
      brushStrokeCount: 0,
    });

    setState((prev) => ({
      ...prev,
      studies: prev.studies.map((s) =>
        s.id === studyId
          ? {
              ...s,
              nodules: s.nodules.map((n) =>
                n.id === noduleId ? { ...n, segmentationVerified: true } : n
              ),
              segmentationHistory: [record, ...s.segmentationHistory],
            }
          : s
      ),
    }));

    addToast({
      title: i18n.t('toasts.segConfirmed', { label: nodule.label }),
      description: i18n.t('toasts.segConfirmedDesc'),
      variant: 'success',
    });
  };

  const saveSegmentationCorrection = (params: {
    studyId: string;
    noduleId: string;
    reason: string;
    originalRadiusFactor: number;
    correctedRadiusFactor: number;
    brushStrokeCount: number;
  }) => {
    const study = state.studies.find((s) => s.id === params.studyId);
    const nodule = study?.nodules.find((n) => n.id === params.noduleId);
    if (!study || !nodule) return;

    const record = aiService.buildSegmentationCorrectionRecord({
      nodule,
      doctorName: state.currentUser?.name ?? 'Dr. Elena Vance, MD',
      reason: params.reason,
      originalRadiusFactor: params.originalRadiusFactor,
      correctedRadiusFactor: params.correctedRadiusFactor,
      brushStrokeCount: params.brushStrokeCount,
    });

    const offsetMm = Number(
      ((params.correctedRadiusFactor - 1) * (nodule.maxDiameterMm / 2)).toFixed(1)
    );

    setState((prev) => ({
      ...prev,
      studies: prev.studies.map((s) =>
        s.id === params.studyId
          ? {
              ...s,
              nodules: s.nodules.map((n) =>
                n.id === params.noduleId
                  ? {
                      ...n,
                      segmentationVerified: true,
                      segmentationOffsetMm: offsetMm,
                    }
                  : n
              ),
              segmentationHistory: [record, ...s.segmentationHistory],
            }
          : s
      ),
    }));

    addToast({
      title: i18n.t('toasts.maskSaved'),
      description: i18n.t('toasts.maskSavedDesc', { label: nodule.label }),
      variant: 'success',
    });
  };

  const updateStudyFindings = (
    studyId: string,
    findings: ClinicalFinding[],
    verified: boolean
  ) => {
    setState((prev) => ({
      ...prev,
      studies: prev.studies.map((s) =>
        s.id === studyId
          ? {
              ...s,
              findings,
              findingsVerified: verified,
              status:
                verified && s.status === 'Under Evaluation'
                  ? 'Findings Verified'
                  : s.status,
              currentStage: verified ? 'report' : s.currentStage,
            }
          : s
      ),
    }));

    if (verified) {
      addToast({
        title: i18n.t('toasts.findingsVerified'),
        description: i18n.t('toasts.findingsVerifiedDesc'),
        variant: 'success',
      });
    }
  };

  const generateDraftReport = (studyId: string) => {
    const study = state.studies.find((s) => s.id === studyId);
    if (!study) return;
    const doctorName = state.currentUser?.name ?? study.assignedDoctorName;
    const draft = reportService.generateGuidelineDraft(study, doctorName);

    setState((prev) => ({
      ...prev,
      studies: prev.studies.map((s) =>
        s.id === studyId
          ? {
              ...s,
              report: draft,
              status: 'Report Drafted',
              currentStage: 'report',
            }
          : s
      ),
    }));

    addToast({
      title: i18n.t('toasts.draftGenerated'),
      description: i18n.t('toasts.draftGeneratedDesc'),
      variant: 'info',
    });
  };

  const updateStudyReport = (
    studyId: string,
    updates: Partial<DiagnosticReport>
  ) => {
    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
    setState((prev) => ({
      ...prev,
      studies: prev.studies.map((s) =>
        s.id === studyId
          ? {
              ...s,
              status:
                updates.status === 'Verified'
                  ? 'Awaiting Approval'
                  : s.status === 'Findings Verified'
                  ? 'Report Drafted'
                  : s.status,
              currentStage:
                updates.status === 'Verified' ? 'approval' : s.currentStage,
              report: {
                ...s.report,
                ...updates,
                lastUpdated: now,
              },
            }
          : s
      ),
    }));

    addToast({
      title:
        updates.status === 'Verified'
          ? i18n.t('toasts.reportVerified')
          : i18n.t('toasts.reportSaved'),
      variant: 'success',
    });
  };

  const approveAndSignReport = (studyId: string) => {
    const study = state.studies.find((s) => s.id === studyId);
    if (!study) return;
    const doctorName = state.currentUser?.name ?? study.assignedDoctorName;
    const approvedReport = reportService.approveAndSignReport(
      study.report,
      doctorName
    );

    setState((prev) => ({
      ...prev,
      studies: prev.studies.map((s) =>
        s.id === studyId
          ? {
              ...s,
              status: 'Approved',
              currentStage: 'release',
              report: approvedReport,
            }
          : s
      ),
    }));

    addToast({
      title: i18n.t('toasts.reportApproved'),
      description: i18n.t('toasts.reportApprovedDesc', {
        sig: approvedReport.digitalSignature,
      }),
      variant: 'success',
    });
  };

  const releaseReportToPatient = (studyId: string) => {
    const study = state.studies.find((s) => s.id === studyId);
    if (!study) return;
    if (study.report.status !== 'Approved') {
      addToast({
        title: i18n.t('toasts.cannotRelease'),
        description: i18n.t('toasts.cannotReleaseDesc'),
        variant: 'error',
      });
      return;
    }

    const doctorName = state.currentUser?.name ?? study.assignedDoctorName;
    const releasedReport = reportService.releaseReportToPatient(
      study.report,
      doctorName
    );

    setState((prev) => ({
      ...prev,
      studies: prev.studies.map((s) =>
        s.id === studyId
          ? {
              ...s,
              status: 'Released to Patient',
              currentStage: 'release',
              report: releasedReport,
            }
          : s
      ),
      notifications: [
        {
          id: `NOTIF-PAT-${Date.now()}`,
          recipientRole: 'patient',
          recipientPatientId: study.patientId,
          title: 'Your Radiology Report Is Available',
          message: `${doctorName} has approved and released your report for study ${study.id}.`,
          timestamp: 'Just now',
          type: 'success',
          read: false,
          studyId: study.id,
        },
        {
          id: `NOTIF-DOC-${Date.now() + 1}`,
          recipientRole: 'doctor',
          title: 'Report Released to Patient Portal',
          message: `${study.patientName} (${study.id}) report released via simulated authorization.`,
          timestamp: 'Just now',
          type: 'info',
          read: false,
          studyId: study.id,
        },
        ...prev.notifications,
      ],
    }));

    addToast({
      title: i18n.t('toasts.reportReleased'),
      description: i18n.t('toasts.reportReleasedDesc', {
        name: study.patientName,
      }),
      variant: 'success',
    });
  };

  const createSecondOpinion = (params: {
    studyId: string;
    consultantName: string;
    consultantSpecialty: string;
    reason: string;
    urgency: UrgencyLevel;
  }) => {
    const study = state.studies.find((s) => s.id === params.studyId);
    if (!study) return;

    const req: SecondOpinionRequest = {
      id: `SEC-${Date.now().toString().slice(-4)}`,
      studyId: params.studyId,
      patientName: study.patientName,
      requestedBy: state.currentUser?.name ?? 'Dr. Elena Vance, MD',
      consultantName: params.consultantName,
      consultantSpecialty: params.consultantSpecialty,
      reason: params.reason,
      urgency: params.urgency,
      status: 'Pending Review',
      requestedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
    };

    setState((prev) => ({
      ...prev,
      secondOpinions: [req, ...prev.secondOpinions],
    }));

    addToast({
      title: i18n.t('toasts.secondOpinionSent'),
      description: i18n.t('toasts.secondOpinionSentDesc', {
        consultant: params.consultantName,
        patient: study.patientName,
      }),
      variant: 'success',
    });
  };

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    }));
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const resetDemoData = () => {
    const fresh: PersistedState = {
      currentUser: state.currentUser,
      theme: state.theme,
      studies: INITIAL_STUDIES,
      patients: INITIAL_PATIENTS,
      secondOpinions: INITIAL_SECOND_OPINIONS,
      notifications: INITIAL_NOTIFICATIONS,
      workstationPrefs: DEFAULT_WORKSTATION_PREFS,
    };
    setState(fresh);
    addToast({
      title: i18n.t('toasts.demoReset'),
      description: i18n.t('toasts.demoResetDesc'),
      variant: 'info',
    });
  };

  return (
    <AppStateContext.Provider
      value={{
        currentUser: state.currentUser,
        theme: state.theme,
        studies: state.studies,
        patients: state.patients,
        secondOpinions: state.secondOpinions,
        notifications: state.notifications,
        workstationPrefs: state.workstationPrefs,
        toasts,
        toggleTheme,
        setTheme,
        loginAsDemoUser,
        loginWithCredentials,
        logout,
        updateWorkstationPrefs,
        updateUserProfile,
        addToast,
        dismissToast,
        validateStudy,
        requestNewCTScan,
        uploadSimulatedStudy,
        setStudyStage,
        confirmSegmentation,
        saveSegmentationCorrection,
        updateStudyFindings,
        generateDraftReport,
        updateStudyReport,
        approveAndSignReport,
        releaseReportToPatient,
        createSecondOpinion,
        markNotificationRead,
        markAllNotificationsRead,
        resetDemoData,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
};

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error('useAppState must be used within AppStateProvider');
  }
  return ctx;
}
