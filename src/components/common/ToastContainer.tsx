import React from 'react';
import { AlertCircle, CheckCircle2, Info, ShieldAlert, X } from 'lucide-react';
import { useAppState } from '../../context/AppStateContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useAppState();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => {
        const variantStyles = {
          success: {
            border: 'border-[#10B981]/45',
            icon: <CheckCircle2 className="h-5 w-5 text-[#10B981] shrink-0" />,
          },
          info: {
            border: 'border-[#527FEF]/45',
            icon: <Info className="h-5 w-5 text-[#527FEF] shrink-0" />,
          },
          warning: {
            border: 'border-[#F59E0B]/45',
            icon: <AlertCircle className="h-5 w-5 text-[#F59E0B] shrink-0" />,
          },
          error: {
            border: 'border-[#F43F5E]/45',
            icon: <ShieldAlert className="h-5 w-5 text-[#F43F5E] shrink-0" />,
          },
        }[toast.variant];

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl lc-bg-elevated border ${variantStyles.border} p-3.5 shadow-xl`}
          >
            {variantStyles.icon}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold lc-text-primary">{toast.title}</p>
              {toast.description && (
                <p className="text-xs lc-text-secondary mt-0.5 leading-relaxed">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="lc-text-muted hover:lc-text-primary p-0.5 rounded"
              aria-label="Close notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
