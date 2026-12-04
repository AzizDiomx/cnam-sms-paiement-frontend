import React from 'react';
import { cn } from '../utils';

export type BadgeVariant = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'purple';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  dot?: boolean;
  pulse?: boolean;
  mono?: boolean;
}

const variantClasses: Record<BadgeVariant, string> = {
  neutral: 'bg-slate-100/90 text-slate-700 border-slate-200/80',
  brand: 'bg-cnps-blue-soft text-cnps-blue border-cnps-blue/15',
  success: 'bg-emerald-50 text-cnps-green border-emerald-200/80',
  warning: 'bg-amber-50 text-amber-700 border-amber-200/80',
  danger: 'bg-rose-50 text-rose-700 border-rose-200/80',
  purple: 'bg-violet-50 text-violet-700 border-violet-200/80',
};

const dotClasses: Record<BadgeVariant, string> = {
  neutral: 'bg-slate-400',
  brand: 'bg-cnps-blue',
  success: 'bg-cnps-green',
  warning: 'bg-amber-500',
  danger: 'bg-rose-500',
  purple: 'bg-violet-500',
};

export const Badge: React.FC<BadgeProps> = ({
  variant = 'neutral',
  dot = false,
  pulse = false,
  mono = false,
  className,
  children,
  ...props
}) => {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium border whitespace-nowrap leading-4',
        variantClasses[variant],
        mono && 'font-mono',
        className
      )}
      {...props}
    >
      {dot && (
        <span
          className={cn(
            'w-1.5 h-1.5 rounded-full shrink-0',
            dotClasses[variant],
            pulse && 'animate-pulse'
          )}
        />
      )}
      {children}
    </span>
  );
};
