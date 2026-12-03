import React from 'react';
import { Languages } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AppLanguage } from '../../i18n';

interface LanguageSwitcherProps {
  compact?: boolean;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  compact = false,
}) => {
  const { i18n, t } = useTranslation();
  const currentLang: AppLanguage = i18n.language === 'ar' ? 'ar' : 'en';

  const handleSelect = (lang: AppLanguage) => {
    if (lang !== currentLang) {
      i18n.changeLanguage(lang);
    }
  };

  return (
    <div
      className="inline-flex items-center rounded-xl border lc-border lc-bg-elevated p-0.5 text-xs"
      role="group"
      aria-label={t('common.language')}
    >
      {!compact && (
        <span className="hidden sm:inline-flex items-center px-2 lc-text-muted">
          <Languages className="h-3.5 w-3.5 text-[#527FEF]" />
        </span>
      )}
      <button
        type="button"
        onClick={() => handleSelect('en')}
        className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
          currentLang === 'en'
            ? 'bg-[#527FEF] text-white shadow-xs'
            : 'lc-text-secondary hover:lc-text-primary'
        }`}
      >
        English
      </button>
      <button
        type="button"
        onClick={() => handleSelect('ar')}
        className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
          currentLang === 'ar'
            ? 'bg-[#527FEF] text-white shadow-xs'
            : 'lc-text-secondary hover:lc-text-primary'
        }`}
      >
        العربية
      </button>
    </div>
  );
};
