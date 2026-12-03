import React, { useState } from 'react';
import {
  ArrowRight,
  FlaskConical,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Stethoscope,
  Sun,
  UserCheck,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { LanguageSwitcher } from '../components/common/LanguageSwitcher';
import { NodexLogo } from '../components/common/Logo';
import { useAppState } from '../context/AppStateContext';
import { formatRoleLabel, localizeUser } from '../i18n/clinicalLocalization';
import { authService } from '../services/authService';
import type { UserRole } from '../types/clinical';

export const LoginPage: React.FC = () => {
  const { theme, toggleTheme, loginAsDemoUser, loginWithCredentials } =
    useAppState();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState<UserRole>('doctor');
  const [email, setEmail] = useState('e.vance@nodex.demo');
  const [password, setPassword] = useState('demo-research-2026');
  const [errorMsg, setErrorMsg] = useState('');

  const demoDoctors = authService.getDemoAccountsByRole('doctor');
  const demoPatients = authService.getDemoAccountsByRole('patient');

  const handleRoleSwitch = (role: UserRole) => {
    setSelectedRole(role);
    setErrorMsg('');
    setEmail(
      role === 'doctor' ? 'e.vance@nodex.demo' : 'clara.morales@patient.demo'
    );
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const ok = loginWithCredentials(email, selectedRole);
    if (!ok) {
      setErrorMsg(
        t('login.noMatch', {
          role: formatRoleLabel(selectedRole, t),
          email,
        })
      );
      return;
    }
    navigate(selectedRole === 'doctor' ? '/doctor' : '/patient');
  };

  const handleQuickDemo = (userId: string, role: UserRole) => {
    const ok = loginAsDemoUser(userId);
    if (ok) {
      navigate(role === 'doctor' ? '/doctor' : '/patient');
    }
  };

  return (
    <div className="min-h-screen lc-bg-main lc-text-primary flex flex-col justify-between p-4 sm:p-8">
      {/* Top Bar */}
      <div className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-3">
        <NodexLogo showTagline />
        <div className="flex items-center gap-2.5">
          <LanguageSwitcher />
          <button
            type="button"
            onClick={toggleTheme}
            className="flex items-center gap-2 rounded-xl border lc-border lc-bg-card px-3.5 py-2 text-xs font-medium lc-text-secondary hover:lc-text-primary transition-colors"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-4 w-4 text-[#F59E0B]" />
                <span>{t('common.lightMode')}</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-[#527FEF]" />
                <span>{t('common.darkMode')}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Auth Grid */}
      <div className="max-w-6xl w-full mx-auto my-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Info + Form */}
        <div className="lg:col-span-7 lc-bg-card border lc-border rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-[#527FEF]/12 border border-[#527FEF]/30 px-3 py-1 text-xs font-medium text-[#527FEF] mb-5">
              <FlaskConical className="h-3.5 w-3.5 shrink-0" />
              <span>{t('login.badge')}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight lc-text-primary">
              {t('login.titlePrefix')}{' '}
              <span className="text-[#527FEF]">{t('brand.name')}</span>
            </h1>
            <p className="text-sm lc-text-secondary mt-2 leading-relaxed max-w-xl">
              {t('login.subtitle')}
            </p>

            {/* Role Toggle */}
            <div className="grid grid-cols-2 gap-3 mt-6 p-1.5 rounded-xl lc-bg-input border lc-border">
              <button
                type="button"
                onClick={() => handleRoleSwitch('doctor')}
                className={`flex items-center justify-center gap-2 rounded-lg py-2.5 px-4 text-sm font-semibold transition-all ${
                  selectedRole === 'doctor'
                    ? 'bg-[#527FEF] text-white shadow-sm'
                    : 'lc-text-secondary hover:lc-text-primary'
                }`}
              >
                <Stethoscope className="h-4 w-4 shrink-0" />
                <span>{t('login.doctorTab')}</span>
              </button>
              <button
                type="button"
                onClick={() => handleRoleSwitch('patient')}
                className={`flex items-center justify-center gap-2 rounded-lg py-2.5 px-4 text-sm font-semibold transition-all ${
                  selectedRole === 'patient'
                    ? 'bg-[#10B981] text-white shadow-sm'
                    : 'lc-text-secondary hover:lc-text-primary'
                }`}
              >
                <UserCheck className="h-4 w-4 shrink-0" />
                <span>{t('login.patientTab')}</span>
              </button>
            </div>

            {/* Demo Login Form */}
            <form onSubmit={handleFormSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-medium lc-text-secondary mb-1.5">
                  {t('login.emailLabel')}
                </label>
                <div className="relative">
                  <Mail className="absolute start-3.5 top-1/2 -translate-y-1/2 h-4 w-4 lc-text-muted" />
                  <input
                    type="email"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full rounded-xl lc-bg-input border lc-border ps-10 pe-4 py-2.5 text-sm lc-text-primary text-start focus:outline-none focus:border-[#527FEF]"
                    placeholder={t('login.emailPlaceholder')}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium lc-text-secondary mb-1.5">
                  {t('login.passwordLabel')}
                </label>
                <div className="relative">
                  <Lock className="absolute start-3.5 top-1/2 -translate-y-1/2 h-4 w-4 lc-text-muted" />
                  <input
                    type="password"
                    dir="ltr"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full rounded-xl lc-bg-input border lc-border ps-10 pe-4 py-2.5 text-sm lc-text-primary text-start focus:outline-none focus:border-[#527FEF]"
                  />
                </div>
              </div>

              {errorMsg && (
                <div className="rounded-xl bg-[#F43F5E]/12 border border-[#F43F5E]/35 px-3.5 py-2.5 text-xs text-[#F43F5E]">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                className={`w-full flex items-center justify-center gap-2 rounded-xl py-3 px-4 text-sm font-semibold text-white transition-all shadow-md ${
                  selectedRole === 'doctor'
                    ? 'bg-[#527FEF] hover:bg-[#6A94FF]'
                    : 'bg-[#10B981] hover:bg-[#059669]'
                }`}
              >
                <span>
                  {selectedRole === 'doctor'
                    ? t('login.enterDoctor')
                    : t('login.enterPatient')}
                </span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </button>
            </form>
          </div>

          <div className="mt-6 pt-4 border-t lc-border flex items-start gap-2.5 text-xs lc-text-muted">
            <ShieldCheck className="h-4 w-4 text-[#A69AF5] shrink-0 mt-0.5" />
            <span>
              <strong>{t('login.noticeTitle')}</strong> {t('login.noticeBody')}
            </span>
          </div>
        </div>

        {/* Right One-Click Demo Accounts */}
        <div className="lg:col-span-5 lc-bg-card border lc-border rounded-2xl p-6 sm:p-7 flex flex-col justify-between space-y-5">
          <div>
            <h2 className="text-base font-semibold lc-text-primary">
              {t('login.instantTitle')}
            </h2>
            <p className="text-xs lc-text-secondary mt-1">
              {t('login.instantSubtitle')}
            </p>

            {/* Doctors */}
            <div className="mt-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#527FEF] mb-2.5">
                {t('login.doctorsHeading')}
              </p>
              <div className="space-y-2.5">
                {demoDoctors.map((doc) => {
                  const localizedDoc = localizeUser(doc, i18n.language);
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => handleQuickDemo(doc.id, 'doctor')}
                      className="w-full text-start rounded-xl lc-bg-elevated border lc-border hover:border-[#527FEF]/60 p-3.5 transition-all group"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-9 w-9 rounded-full bg-[#527FEF]/20 border border-[#527FEF]/40 flex items-center justify-center text-xs font-bold text-[#527FEF] shrink-0">
                            {doc.avatarInitials}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold lc-text-primary truncate group-hover:text-[#527FEF] transition-colors">
                              {localizedDoc.name}
                            </p>
                            <p className="text-xs lc-text-secondary truncate">
                              {localizedDoc.specialty}
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 lc-text-muted group-hover:text-[#527FEF] rtl:rotate-180 transition-all shrink-0" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Patients */}
            <div className="mt-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#10B981] mb-2.5">
                {t('login.patientsHeading')}
              </p>
              <div className="space-y-2.5">
                {demoPatients.map((pat) => {
                  const localizedPat = localizeUser(pat, i18n.language);
                  return (
                    <button
                      key={pat.id}
                      type="button"
                      onClick={() => handleQuickDemo(pat.id, 'patient')}
                      className="w-full text-start rounded-xl lc-bg-elevated border lc-border hover:border-[#10B981]/60 p-3 transition-all group"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-9 w-9 rounded-full bg-[#10B981]/18 border border-[#10B981]/40 flex items-center justify-center text-xs font-bold text-[#10B981] shrink-0">
                            {pat.avatarInitials}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold lc-text-primary truncate group-hover:text-[#10B981] transition-colors">
                              {localizedPat.name}
                            </p>
                            <p className="text-[11px] lc-text-secondary truncate">
                              {t(`login.hints.${pat.id}`, {
                                defaultValue: pat.email,
                              })}
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 lc-text-muted group-hover:text-[#10B981] rtl:rotate-180 transition-all shrink-0" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="rounded-xl lc-bg-input border lc-border p-3 text-[11px] lc-text-secondary leading-relaxed">
            <strong className="lc-text-primary">{t('login.tipTitle')}</strong>{' '}
            {t('login.tipBody')}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-2 text-xs lc-text-muted">
        <span>{t('login.footerLeft')}</span>
        <span>{t('login.footerRight')}</span>
      </div>
    </div>
  );
};
