import React from 'react';
import { cn } from '../utils';

export interface PageHeaderProps {
  title: string;
  description?: string;
  eyebrow?: string;
  actions?: React.ReactNode;
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  eyebrow,
  actions,
  className,
}) => (
  <div
    className={cn(
      'flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-cnam-border-light',
      className
    )}
  >
    <div className="min-w-0">
      {eyebrow && (
        <div className="text-[11px] font-semibold text-cnam-blue uppercase tracking-wider mb-1">
          {eyebrow}
        </div>
      )}
      <h1 className="font-display text-2xl sm:text-[28px] font-bold text-cnam-ink tracking-wide uppercase leading-tight">
        {title}
      </h1>
      {description && (
        <p className="text-xs text-cnam-muted mt-1 leading-relaxed max-w-2xl">
          {description}
        </p>
      )}
    </div>
    {actions && (
      <div className="flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap">
        {actions}
      </div>
    )}
  </div>
);
