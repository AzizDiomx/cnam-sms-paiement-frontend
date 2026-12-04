import React from 'react';
import { cn } from '../utils';

export const TableContainer: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  children,
  ...props
}) => (
  <div
    className={cn(
      'bg-white rounded-xl border border-cnps-border/90 shadow-xs overflow-hidden',
      className
    )}
    {...props}
  >
    {children}
  </div>
);

export const TableScroll: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  children,
  ...props
}) => (
  <div className={cn('overflow-x-auto', className)} {...props}>
    {children}
  </div>
);

export const Table: React.FC<React.TableHTMLAttributes<HTMLTableElement>> = ({
  className,
  children,
  ...props
}) => (
  <table className={cn('w-full text-left text-xs border-collapse', className)} {...props}>
    {children}
  </table>
);

export const Thead: React.FC<React.HTMLAttributes<HTMLTableSectionElement>> = ({
  className,
  children,
  ...props
}) => (
  <thead
    className={cn(
      'bg-cnps-surface-subtle text-cnps-muted border-b border-cnps-border-light text-[11px] font-medium',
      className
    )}
    {...props}
  >
    {children}
  </thead>
);

export const Th: React.FC<React.ThHTMLAttributes<HTMLTableCellElement>> = ({
  className,
  children,
  ...props
}) => (
  <th className={cn('px-4 py-3 font-medium whitespace-nowrap', className)} {...props}>
    {children}
  </th>
);

export const Tbody: React.FC<React.HTMLAttributes<HTMLTableSectionElement>> = ({
  className,
  children,
  ...props
}) => (
  <tbody className={cn('divide-y divide-cnps-border-light bg-white', className)} {...props}>
    {children}
  </tbody>
);

export const Tr: React.FC<React.HTMLAttributes<HTMLTableRowElement>> = ({
  className,
  children,
  ...props
}) => (
  <tr className={cn('hover:bg-cnps-surface-subtle/80 transition-colors', className)} {...props}>
    {children}
  </tr>
);

export const Td: React.FC<React.TdHTMLAttributes<HTMLTableCellElement>> = ({
  className,
  children,
  ...props
}) => (
  <td className={cn('px-4 py-3.5 text-cnps-ink align-middle', className)} {...props}>
    {children}
  </td>
);

export const TableEmpty: React.FC<{
  colSpan: number;
  icon?: React.ReactNode;
  title: string;
  description?: string;
}> = ({ colSpan, icon, title, description }) => (
  <tr>
    <td colSpan={colSpan} className="px-6 py-12 text-center">
      <div className="flex flex-col items-center justify-center max-w-xs mx-auto">
        {icon && (
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-cnps-muted flex items-center justify-center mb-3">
            {icon}
          </div>
        )}
        <p className="text-xs font-semibold text-cnps-ink">{title}</p>
        {description && (
          <p className="text-[11px] text-cnps-muted mt-1 leading-relaxed">{description}</p>
        )}
      </div>
    </td>
  </tr>
);
