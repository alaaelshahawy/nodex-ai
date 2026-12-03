import React from 'react';
import { useTranslation } from 'react-i18next';

interface LogoProps {
  compact?: boolean;
  showTagline?: boolean;
}

export const NodexLogo: React.FC<LogoProps> = ({
  compact = false,
  showTagline = false,
}) => {
  const { t } = useTranslation();

  return (
    <div className="flex items-center gap-3 select-none">
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#1B2542] to-[#10172A] border border-[#527FEF]/40 shadow-md">
        <svg
          viewBox="0 0 64 64"
          className="h-7 w-7"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M32 10V28M32 23L24 30M32 23L40 30"
            stroke="#A69AF5"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M27 20C21.5 20 14 26.5 13 37C12.2 44.5 15.5 50 21.8 50C26 50 28 46.2 28 40.5V22.5C28 21.1 27.6 20 27 20Z"
            fill="#527FEF"
            fillOpacity="0.24"
            stroke="#527FEF"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M37 20C42.5 20 50 26.5 51 37C51.8 44.5 48.5 50 42.2 50C38 50 36 46.2 36 40.5V22.5C36 21.1 36.4 20 37 20Z"
            fill="#527FEF"
            fillOpacity="0.24"
            stroke="#6A94FF"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="43.5" cy="34" r="3.2" fill="#F43F5E" />
          <circle
            cx="43.5"
            cy="34"
            r="6"
            stroke="#F43F5E"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="flex items-center gap-1.5" dir="ltr">
            <span className="text-lg font-bold tracking-tight lc-text-primary">
              Nodex<span className="text-[#527FEF]"> AI</span>
            </span>
            <span className="rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-[#527FEF]/15 text-[#527FEF] border border-[#527FEF]/30">
              {t('brand.badge')}
            </span>
          </div>
          {showTagline && (
            <p className="text-xs lc-text-secondary mt-0.5">
              {t('brand.tagline')}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
