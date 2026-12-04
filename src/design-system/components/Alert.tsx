import React from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
import { cn } from '../utils';

export interface AlertProps {
  variant?: 'success' | 'error' | 'warning' | 'info';
  title?: string;
  children: React.ReactNode;
  onDismiss?: () => void;
  className?: string;
}

const styles = {
  success: {
    container: 'bg-emerald-50/80 border-emerald-200/80 text-emerald-900',
    icon: <CheckCircle2 className="w-4 h-4 text-cnps-green shrink-0 mt-0.5" />,
  },
  error: {
    container: 'bg-rose-50/80 border-rose-200/80 text-rose-900',
    icon: <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />,
  },
  warning: {
    container: 'bg-amber-50/80 border-amber-200/80 text-amber-900',
    icon: <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />,
  },
  info: {
    container: 'bg-cnps-blue-soft/60 border-cnps-blue/15 text-cnps-blue-dark',
    icon: <Info className="w-4 h-4 text-cnps-blue shrink-0 mt-0.5" />,
  },
};

export const Alert: React.FC<AlertProps> = ({
  variant = 'info',
  title,
  children,
  onDismiss,
  className,
}) => {
  const s = styles[variant];
  return (
    <div
      className={cn(
        'px-4 py-3 rounded-xl border text-xs flex items-start justify-between gap-3',
        s.container,
        className
      )}
    >
      <div className="flex items-start gap-2.5 min-w-0 flex-1">
        {s.icon}
        <div className="min-w-0 flex-1 space-y-0.5">
          {title && <div className="font-semibold leading-5">{title}</div>}
          <div className="leading-relaxed opacity-90">{children}</div>
        </div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="p-1 -m-1 rounded-md opacity-60 hover:opacity-100 hover:bg-black/5 transition cursor-pointer shrink-0"
          aria-label="Fermer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};
