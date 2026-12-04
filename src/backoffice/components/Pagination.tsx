import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../design-system';

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: number[];
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 15, 25, 50],
}) => {
  if (totalItems === 0) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisible = 7;

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else if (currentPage <= 4) {
      for (let i = 1; i <= 5; i++) pages.push(i);
      pages.push('...');
      pages.push(totalPages);
    } else if (currentPage >= totalPages - 3) {
      pages.push(1);
      pages.push('...');
      for (let i = totalPages - 4; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      pages.push('...');
      pages.push(currentPage - 1, currentPage, currentPage + 1);
      pages.push('...');
      pages.push(totalPages);
    }
    return pages;
  };

  return (
    <div className="px-4 py-3 border-t border-cnps-border-light bg-cnps-surface-subtle/50 flex flex-col sm:flex-row items-center justify-between gap-3 select-none">
      <div className="text-xs text-cnps-muted flex items-center gap-3 tabular-nums">
        <span>
          <strong className="text-cnps-ink font-semibold">{startItem}</strong>–
          <strong className="text-cnps-ink font-semibold">{endItem}</strong> sur{' '}
          <strong className="text-cnps-ink font-semibold">{totalItems.toLocaleString('fr-FR')}</strong>{' '}
          résultat{totalItems > 1 ? 's' : ''}
        </span>

        {onPageSizeChange && (
          <div className="hidden sm:flex items-center gap-1.5 pl-3 border-l border-cnps-border">
            <span className="text-[11px] text-cnps-muted">Par page</span>
            <select
              value={pageSize}
              onChange={(e) => {
                onPageSizeChange(Number(e.target.value));
                onPageChange(1);
              }}
              className="h-7 px-2 border border-cnps-border rounded-md text-xs font-medium text-cnps-ink bg-white outline-none focus:border-cnps-blue cursor-pointer"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          className="h-7 w-7 flex items-center justify-center rounded-md border border-cnps-border bg-white text-cnps-secondary hover:text-cnps-ink hover:bg-slate-50 disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
          title="Page précédente"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        {getPageNumbers().map((p, idx) => {
          if (p === '...') {
            return (
              <span key={`ellipsis-${idx}`} className="px-1.5 text-xs text-cnps-subtle">
                …
              </span>
            );
          }

          const pageNum = p as number;
          const isActive = pageNum === currentPage;

          return (
            <button
              key={pageNum}
              type="button"
              onClick={() => onPageChange(pageNum)}
              className={cn(
                'min-w-[28px] h-7 px-2 rounded-md text-xs font-medium tabular-nums transition cursor-pointer',
                isActive
                  ? 'bg-cnps-blue text-white shadow-xs'
                  : 'text-cnps-secondary hover:text-cnps-ink hover:bg-slate-100'
              )}
            >
              {pageNum}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          className="h-7 w-7 flex items-center justify-center rounded-md border border-cnps-border bg-white text-cnps-secondary hover:text-cnps-ink hover:bg-slate-50 disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
          title="Page suivante"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
