import React, { useState } from 'react';
import {
  Bell,
  Monitor,
  Moon,
  RotateCcw,
  Shield,
  Sun,
  User,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '../../components/common/LanguageSwitcher';
import { useAppState } from '../../context/AppStateContext';

export const SettingsPage: React.FC = () => {
  const {
    currentUser,
    theme,
    setTheme,
    workstationPrefs,
    updateWorkstationPrefs,
    updateUserProfile,
    resetDemoData,
    addToast,
  } = useAppState();
  const { t } = useTranslation();

  const [displayName, setDisplayName] = useState(currentUser?.name ?? '');
  const [specialty, setSpecialty] = useState(currentUser?.specialty ?? '');
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [urgentPopups, setUrgentPopups] = useState(true);

  if (!currentUser) return null;
  const isDoctor = currentUser.role === 'doctor';

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserProfile({
      name: displayName.trim() || currentUser.name,
      specialty: isDoctor ? specialty.trim() : currentUser.specialty,
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold lc-text-primary">
          {t('settings.title')}
        </h1>
        <p className="text-xs lc-text-secondary mt-0.5">
          {t('settings.subtitle')}
        </p>
      </div>

      {/* Profile Settings */}
      <form
        onSubmit={handleSaveProfile}
        className="lc-bg-card border lc-border rounded-2xl p-5 space-y-4"
      >
        <h2 className="text-sm font-semibold lc-text-primary flex items-center gap-2">
          <User className="h-4 w-4 text-[#527FEF]" />
          <span>{t('settings.profileTitle')}</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium lc-text-secondary mb-1">
              {t('settings.displayName')}
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl lc-bg-input border lc-border px-3 py-2 text-xs lc-text-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-medium lc-text-secondary mb-1">
              {t('settings.email')}
            </label>
            <input
              type="text"
              dir="ltr"
              disabled
              value={currentUser.email}
              className="w-full rounded-xl lc-bg-input border lc-border px-3 py-2 text-xs lc-text-muted opacity-75 text-start"
            />
          </div>
          {isDoctor && (
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium lc-text-secondary mb-1">
                {t('settings.specialty')}
              </label>
              <input
                type="text"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                className="w-full rounded-xl lc-bg-input border lc-border px-3 py-2 text-xs lc-text-primary"
              />
            </div>
          )}
        </div>

        <button
          type="submit"
          className="rounded-xl bg-[#527FEF] hover:bg-[#6A94FF] px-4 py-2 text-xs font-semibold text-white"
        >
          {t('settings.saveProfile')}
        </button>
      </form>

      {/* Theme & Language Settings */}
      <div className="lc-bg-card border lc-border rounded-2xl p-5 space-y-4">
        <h2 className="text-sm font-semibold lc-text-primary">
          {t('settings.appearanceTitle')}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <p className="text-xs font-medium lc-text-secondary">
              {t('settings.themeLabel')}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-semibold transition-all ${
                  theme === 'dark'
                    ? 'border-[#527FEF] bg-[#527FEF]/15 text-[#527FEF]'
                    : 'lc-border lc-bg-elevated lc-text-secondary'
                }`}
              >
                <Moon className="h-4 w-4" />
                <span>{t('settings.darkDefault')}</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-semibold transition-all ${
                  theme === 'light'
                    ? 'border-[#527FEF] bg-[#527FEF]/15 text-[#527FEF]'
                    : 'lc-border lc-bg-elevated lc-text-secondary'
                }`}
              >
                <Sun className="h-4 w-4 text-[#F59E0B]" />
                <span>{t('settings.lightOption')}</span>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium lc-text-secondary">
              {t('settings.languageLabel')}
            </p>
            <div>
              <LanguageSwitcher />
            </div>
          </div>
        </div>
      </div>

      {/* Workstation Preferences (Doctor Only) */}
      {isDoctor && (
        <div className="lc-bg-card border lc-border rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-semibold lc-text-primary flex items-center gap-2">
            <Monitor className="h-4 w-4 text-[#A69AF5]" />
            <span>{t('settings.workstationTitle')}</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-medium lc-text-secondary mb-1">
                {t('settings.defaultPreset')}
              </label>
              <select
                value={workstationPrefs.defaultWindowPreset}
                onChange={(e) =>
                  updateWorkstationPrefs({
                    defaultWindowPreset: e.target.value as
                      | 'Lung'
                      | 'Mediastinal'
                      | 'Bone',
                  })
                }
                className="w-full rounded-xl lc-bg-input border lc-border px-3 py-2 lc-text-primary"
              >
                <option value="Lung">
                  {t('workstation.presets.Lung')} (W:1500 / L:-600)
                </option>
                <option value="Mediastinal">
                  {t('workstation.presets.Mediastinal')} (W:400 / L:40)
                </option>
                <option value="Bone">
                  {t('workstation.presets.Bone')} (W:1500 / L:300)
                </option>
              </select>
            </div>

            <div>
              <label className="block font-medium lc-text-secondary mb-1">
                {t('settings.defaultOverlay')}
              </label>
              <select
                value={workstationPrefs.defaultOverlayMode}
                onChange={(e) =>
                  updateWorkstationPrefs({
                    defaultOverlayMode: e.target.value as
                      | 'original'
                      | 'mask'
                      | 'heatmap'
                      | 'combined',
                  })
                }
                className="w-full rounded-xl lc-bg-input border lc-border px-3 py-2 lc-text-primary"
              >
                <option value="combined">
                  {t('workstation.overlays.combined')}
                </option>
                <option value="mask">{t('workstation.overlays.mask')}</option>
                <option value="heatmap">
                  {t('workstation.overlays.heatmap')}
                </option>
                <option value="original">
                  {t('workstation.overlays.original')}
                </option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-xs lc-text-primary cursor-pointer">
            <input
              type="checkbox"
              checked={workstationPrefs.showCrosshairs}
              onChange={(e) =>
                updateWorkstationPrefs({ showCrosshairs: e.target.checked })
              }
              className="rounded accent-[#527FEF]"
            />
            <span>{t('settings.showCrosshairs')}</span>
          </label>
        </div>
      )}

      {/* Notification & Security Settings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="lc-bg-card border lc-border rounded-2xl p-5 space-y-3 text-xs">
          <h2 className="text-sm font-semibold lc-text-primary flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#527FEF]" />
            <span>{t('settings.notificationsTitle')}</span>
          </h2>
          <label className="flex items-center justify-between gap-2 cursor-pointer">
            <span className="lc-text-secondary">
              {t('settings.inAppAlerts')}
            </span>
            <input
              type="checkbox"
              checked={emailAlerts}
              onChange={(e) => {
                setEmailAlerts(e.target.checked);
                addToast({
                  title: t('toasts.notifUpdated'),
                  variant: 'info',
                });
              }}
              className="rounded accent-[#527FEF]"
            />
          </label>
          <label className="flex items-center justify-between gap-2 cursor-pointer">
            <span className="lc-text-secondary">
              {t('settings.urgentHighlights')}
            </span>
            <input
              type="checkbox"
              checked={urgentPopups}
              onChange={(e) => {
                setUrgentPopups(e.target.checked);
                addToast({
                  title: t('toasts.urgentNotifUpdated'),
                  variant: 'info',
                });
              }}
              className="rounded accent-[#527FEF]"
            />
          </label>
        </div>

        <div className="lc-bg-card border lc-border rounded-2xl p-5 space-y-3 text-xs">
          <h2 className="text-sm font-semibold lc-text-primary flex items-center gap-2">
            <Shield className="h-4 w-4 text-[#10B981]" />
            <span>{t('settings.securityTitle')}</span>
          </h2>
          <p className="lc-text-secondary leading-relaxed">
            {t('settings.securityDesc')}
          </p>
          <button
            type="button"
            onClick={resetDemoData}
            className="flex items-center gap-2 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/12 hover:bg-[#F59E0B]/20 px-3.5 py-2 font-semibold text-[#F59E0B]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{t('settings.resetDemo')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
