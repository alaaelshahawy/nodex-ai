import { DEMO_USERS } from '../data/mockData';
import type { User, UserRole } from '../types/clinical';

/**
 * Simulated Authentication Service (Frontend Demo Only).
 * Placeholder for future OAuth2 / OIDC / institutional SSO backend integration.
 */
export const authService = {
  getDemoAccountsByRole(role: UserRole): User[] {
    return DEMO_USERS.filter((u) => u.role === role);
  },

  loginWithDemoAccount(userId: string): User | null {
    return DEMO_USERS.find((u) => u.id === userId) ?? null;
  },

  loginWithEmail(email: string, role: UserRole): User | null {
    const normalized = email.trim().toLowerCase();
    return (
      DEMO_USERS.find(
        (u) => u.role === role && u.email.toLowerCase() === normalized
      ) ?? null
    );
  },

  hasDoctorAccess(user: User | null): boolean {
    return user?.role === 'doctor';
  },

  hasPatientAccess(user: User | null, patientId: string): boolean {
    return user?.role === 'patient' && user.patientId === patientId;
  },
};
