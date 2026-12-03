import React from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom';
import { ToastContainer } from './components/common/ToastContainer';
import { AppLayout } from './components/layout/AppLayout';
import { AppStateProvider, useAppState } from './context/AppStateContext';
import { LoginPage } from './pages/LoginPage';
import { CTStudiesPage } from './pages/doctor/CTStudiesPage';
import { CTValidationPage } from './pages/doctor/CTValidationPage';
import { CTWorkstationPage } from './pages/doctor/CTWorkstationPage';
import { DiagnosticReportsPage } from './pages/doctor/DiagnosticReportsPage';
import { DoctorDashboardPage } from './pages/doctor/DoctorDashboardPage';
import { FindingsVerificationPage } from './pages/doctor/FindingsVerificationPage';
import { PatientRegistryPage } from './pages/doctor/PatientRegistryPage';
import { ReportEditorPage } from './pages/doctor/ReportEditorPage';
import { SecondOpinionsPage } from './pages/doctor/SecondOpinionsPage';
import { PatientPortalPage } from './pages/patient/PatientPortalPage';
import { PatientReportsPage } from './pages/patient/PatientReportsPage';
import { NotificationsPage } from './pages/shared/NotificationsPage';
import { SettingsPage } from './pages/shared/SettingsPage';
import type { UserRole } from './types/clinical';

const RequireRole: React.FC<{
  role: UserRole;
  children: React.ReactNode;
}> = ({ role, children }) => {
  const { currentUser } = useAppState();
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }
  if (currentUser.role !== role) {
    return (
      <Navigate
        to={currentUser.role === 'doctor' ? '/doctor' : '/patient'}
        replace
      />
    );
  }
  return <>{children}</>;
};

const RootRedirect: React.FC = () => {
  const { currentUser } = useAppState();
  if (!currentUser) return <Navigate to="/login" replace />;
  return (
    <Navigate
      to={currentUser.role === 'doctor' ? '/doctor' : '/patient'}
      replace
    />
  );
};

export const App: React.FC = () => {
  return (
    <AppStateProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<RootRedirect />} />

          {/* Doctor / Radiologist Routes */}
          <Route
            path="/doctor"
            element={
              <RequireRole role="doctor">
                <AppLayout />
              </RequireRole>
            }
          >
            <Route index element={<DoctorDashboardPage />} />
            <Route path="studies" element={<CTStudiesPage />} />
            <Route path="patients" element={<PatientRegistryPage />} />
            <Route path="reports" element={<DiagnosticReportsPage />} />
            <Route path="second-opinions" element={<SecondOpinionsPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route
              path="study/:studyId/validate"
              element={<CTValidationPage />}
            />
            <Route
              path="study/:studyId/workstation"
              element={<CTWorkstationPage />}
            />
            <Route
              path="study/:studyId/findings"
              element={<FindingsVerificationPage />}
            />
            <Route
              path="study/:studyId/report"
              element={<ReportEditorPage />}
            />
          </Route>

          {/* Patient Portal Routes (Restricted Access) */}
          <Route
            path="/patient"
            element={
              <RequireRole role="patient">
                <AppLayout />
              </RequireRole>
            }
          >
            <Route index element={<PatientPortalPage />} />
            <Route path="reports" element={<PatientReportsPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<RootRedirect />} />
        </Routes>
        <ToastContainer />
      </BrowserRouter>
    </AppStateProvider>
  );
};

export default App;
