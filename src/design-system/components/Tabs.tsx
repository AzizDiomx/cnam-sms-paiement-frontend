import React from 'react';
import { cn } from '../utils';

export interface TabItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  count?: number;
}

export interface TabsProps {
  items: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
}

export const Tabs: React.FC<TabsProps> = ({ items, activeId, onChange, className }) => (
  <div
    className={cn(
      'flex items-center gap-1 border-b border-cnps-border-light overflow-x-auto',
      className
    )}
  >
    {items.map((item) => {
      const isActive = item.id === activeId;
      return (
        <button
          key={item.id}
          type="button"
          onClick={() => onChange(item.id)}
          className={cn(
            'relative px-3.5 py-2.5 text-xs font-medium transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer -mb-px border-b-2',
            isActive
              ? 'border-cnps-blue text-cnps-blue'
              : 'border-transparent text-cnps-muted hover:text-cnps-ink'
          )}
        >
          {item.icon && <span className="shrink-0">{item.icon}</span>}
          <span>{item.label}</span>
          {typeof item.count === 'number' && (
            <span
              className={cn(
                'px-1.5 py-0.5 rounded-md text-[10px] font-semibold tabular-nums',
                isActive
                  ? 'bg-cnps-blue-soft text-cnps-blue'
                  : 'bg-slate-100 text-cnps-muted'
              )}
            >
              {item.count}
            </span>
          )}
        </button>
      );
    })}
  </div>
);
