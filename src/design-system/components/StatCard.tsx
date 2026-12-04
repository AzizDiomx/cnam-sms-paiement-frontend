import React from 'react';
import { cn } from '../utils';

export interface StatCardProps {
  label: string;
  value: React.ReactNode;
  meta?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: 'default' | 'brand' | 'success' | 'warning' | 'danger';
  className?: string;
}

const iconTones = {
  default: 'bg-slate-100 text-cnps-secondary',
  brand: 'bg-cnps-blue-soft text-cnps-blue',
  success: 'bg-emerald-50 text-cnps-green',
  warning: 'bg-amber-50 text-amber-600',
  danger: 'bg-rose-50 text-rose-600',
};

const valueTones = {
  default: 'text-cnps-ink',
  brand: 'text-cnps-blue',
  success: 'text-cnps-green',
  warning: 'text-amber-700',
  danger: 'text-rose-700',
};

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  meta,
  icon,
  tone = 'default',
  className,
}) => (
  <div
    className={cn(
      'bg-white rounded-xl p-5 border border-cnps-border/90 shadow-xs transition-shadow hover:shadow-card',
      className
    )}
  >
    <div className="flex items-center justify-between gap-2 mb-3">
      <span className="text-xs font-medium text-cnps-muted">{label}</span>
      {icon && (
        <div
          className={cn(
            'w-7 h-7 rounded-lg flex items-center justify-center shrink-0',
            iconTones[tone]
          )}
        >
          {icon}
        </div>
      )}
    </div>
    <div
      className={cn(
        'text-2xl font-semibold tracking-[-0.02em] tabular-nums leading-tight',
        valueTones[tone]
      )}
    >
      {value}
    </div>
    {meta && (
      <div className="mt-2 text-[11px] text-cnps-muted flex items-center gap-1.5 leading-4">
        {meta}
      </div>
    )}
  </div>
);
