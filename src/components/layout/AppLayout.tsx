import React, { useState } from 'react';
import {
  Bell,
  FileText,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquarePlus,
  Moon,
  ScanLine,
  Settings,
  ShieldCheck,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAppState } from '../../context/AppStateContext';
import { formatRoleLabel, localizeUser } from '../../i18n/clinicalLocalization';
import { LanguageSwitcher } from '../common/LanguageSwitcher';
import { NodexLogo } from '../common/Logo';

export const AppLayout: React.FC = () => {
  const { currentUser, theme, toggleTheme, logout, notifications } =
    useAppState();
  const { t, i18n } = useTranslation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  if (!currentUser) return null;

  const isDoctor = currentUser.role === 'doctor';
  const displayUser = localizeUser(currentUser, i18n.language);
  const isRtl = i18n.language === 'ar';

  const unreadCount = notifications.filter((n) => {
    if (n.read) return false;
    if (n.recipientRole !== currentUser.role) return false;
    if (!isDoctor && n.recipientPatientId !== currentUser.patientId) {
      return false;
    }
    return true;
  }).length;

  const doctorLinks = [
    { to: '/doctor', label: t('nav.dashboard'), icon: LayoutDashboard, end: true },
    { to: '/doctor/studies', label: t('nav.ctStudies'), icon: ScanLine },
    { to: '/doctor/patients', label: t('nav.patientRegistry'), icon: Users },
    { to: '/doctor/reports', label: t('nav.diagnosticReports'), icon: FileText },
    {
      to: '/doctor/second-opinions',
      label: t('nav.secondOpinions'),
      icon: MessageSquarePlus,
    },
    {
      to: '/doctor/notifications',
      label: t('nav.notifications'),
      icon: Bell,
      badge: unreadCount,
    },
    { to: '/doctor/settings', label: t('nav.settings'), icon: Settings },
  ];

  const patientLinks = [
    { to: '/patient', label: t('nav.myPortal'), icon: LayoutDashboard, end: true },
    { to: '/patient/reports', label: t('nav.approvedReports'), icon: FileText },
    {
      to: '/patient/notifications',
      label: t('nav.notifications'),
      icon: Bell,
      badge: unreadCount,
    },
    { to: '/patient/settings', label: t('nav.settings'), icon: Settings },
  ];

  const navLinks = isDoctor ? doctorLinks : patientLinks;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex lc-bg-main lc-text-primary">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/55 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 start-0 z-40 w-64 lc-bg-sidebar border-e lc-border flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen
            ? 'translate-x-0'
            : isRtl
            ? 'translate-x-full'
            : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b lc-border">
          <NodexLogo showTagline />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden rounded-lg p-1.5 lc-text-secondary hover:bg-[#527FEF]/10"
            aria-label={t('common.close')}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Role Banner */}
        <div className="px-4 pt-4 pb-2">
          <div className="rounded-xl lc-bg-elevated border lc-border px-3 py-2.5">
            <div className="flex items-center gap-2">
              <ShieldCheck
                className={`h-4 w-4 shrink-0 ${
                  isDoctor ? 'text-[#527FEF]' : 'text-[#10B981]'
                }`}
              />
              <span className="text-[11px] font-semibold uppercase tracking-wider lc-text-secondary">
                {isDoctor
                  ? t('nav.radiologyWorkspace')
                  : t('nav.patientPortal')}
              </span>
            </div>
            <p className="text-xs font-medium lc-text-primary mt-1 truncate">
              {displayUser.name}
            </p>
            <p className="text-[11px] lc-text-muted truncate">
              {isDoctor
                ? displayUser.specialty
                : t('nav.patientIdLabel', { id: currentUser.patientId })}
            </p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
          {navLinks.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-[#527FEF] text-white shadow-sm'
                      : 'lc-text-secondary hover:lc-text-primary hover:bg-[#527FEF]/10'
                  }`
                }
              >
                <div className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="rounded-full bg-[#F43F5E] text-white text-[11px] font-semibold px-2 py-0.5 leading-none">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom Demo Notice & Sign Out */}
        <div className="p-3 border-t lc-border space-y-2.5">
          <div className="rounded-xl bg-[#A69AF5]/10 border border-[#A69AF5]/25 px-3 py-2.5 text-[11px] lc-text-secondary leading-relaxed">
            <div className="flex items-center gap-1.5 font-semibold text-[#A69AF5] mb-0.5">
              <FlaskConical className="h-3.5 w-3.5 shrink-0" />
              <span>{t('brand.researchBadge')}</span>
            </div>
            {t('brand.researchFooter')}
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 rounded-xl border lc-border px-3 py-2 text-xs font-medium lc-text-secondary hover:text-[#F43F5E] hover:border-[#F43F5E]/40 hover:bg-[#F43F5E]/10 transition-colors"
          >
            <LogOut className="h-4 w-4 shrink-0 rtl:rotate-180" />
            <span>{t('common.signOut')}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-15 lc-bg-sidebar/90 backdrop-blur-md border-b lc-border px-4 lg:px-6 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg p-2 lc-text-secondary hover:bg-[#527FEF]/10"
              aria-label="Menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 rounded-full bg-[#527FEF]/10 border border-[#527FEF]/25 px-3 py-1 text-xs font-medium text-[#527FEF] truncate">
              <span className="h-2 w-2 rounded-full bg-[#10B981] shrink-0" />
              <span className="truncate">{t('brand.prototypeBanner')}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <LanguageSwitcher />

            <button
              type="button"
              onClick={toggleTheme}
              className="flex items-center gap-1.5 rounded-xl border lc-border lc-bg-elevated px-3 py-1.5 text-xs font-medium lc-text-secondary hover:lc-text-primary hover:border-[#527FEF]/40 transition-colors"
              title={
                theme === 'dark' ? t('common.lightMode') : t('common.darkMode')
              }
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-[#F59E0B]" />
                  <span className="hidden md:inline">
                    {t('common.lightMode')}
                  </span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-[#527FEF]" />
                  <span className="hidden md:inline">
                    {t('common.darkMode')}
                  </span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                navigate(
                  isDoctor ? '/doctor/notifications' : '/patient/notifications'
                )
              }
              className="relative rounded-xl border lc-border lc-bg-elevated p-2 lc-text-secondary hover:lc-text-primary hover:border-[#527FEF]/40 transition-colors"
              title={t('common.notifications')}
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -end-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#F43F5E] text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            <div className="hidden md:flex items-center gap-2.5 ps-2 border-s lc-border">
              <div className="h-8 w-8 rounded-full bg-[#527FEF]/20 border border-[#527FEF]/40 flex items-center justify-center text-xs font-bold text-[#527FEF]">
                {currentUser.avatarInitials}
              </div>
              <div className="leading-tight text-start">
                <p className="text-xs font-semibold lc-text-primary">
                  {displayUser.name}
                </p>
                <p className="text-[11px] lc-text-muted">
                  {t('common.demoAccount', {
                    role: formatRoleLabel(currentUser.role, t),
                  })}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 lg:p-6 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
