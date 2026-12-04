import React from 'react';
import { cn } from '../utils';

export interface FormFieldProps {
  label?: React.ReactNode;
  required?: boolean;
  hint?: React.ReactNode;
  error?: string;
  htmlFor?: string;
  labelRight?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  required,
  hint,
  error,
  htmlFor,
  labelRight,
  className,
  children,
}) => (
  <div className={cn('space-y-1.5', className)}>
    {(label || labelRight) && (
      <div className="flex items-center justify-between gap-2">
        {label && (
          <label
            htmlFor={htmlFor}
            className="block text-xs font-medium text-cnps-ink"
          >
            {label}
            {required && <span className="text-rose-500 ml-0.5">*</span>}
          </label>
        )}
        {labelRight && <div className="text-[11px] text-cnps-muted">{labelRight}</div>}
      </div>
    )}
    {children}
    {error ? (
      <p className="text-[11px] text-rose-600 font-medium">{error}</p>
    ) : hint ? (
      <p className="text-[11px] text-cnps-muted leading-relaxed">{hint}</p>
    ) : null}
  </div>
);

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  leftIcon?: React.ReactNode;
  rightAddon?: React.ReactNode;
  hasError?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ leftIcon, rightAddon, hasError, className, ...props }, ref) => {
    return (
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="absolute left-3 text-cnps-subtle pointer-events-none flex items-center">
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          className={cn(
            'w-full h-9 bg-white border rounded-lg text-xs font-medium text-cnps-ink placeholder:text-cnps-subtle transition-all duration-150',
            'focus:outline-none focus:border-cnps-blue focus:ring-2 focus:ring-cnps-blue/15',
            'disabled:bg-slate-50 disabled:text-cnps-muted disabled:cursor-not-allowed',
            hasError
              ? 'border-rose-300 bg-rose-50/30 focus:border-rose-500 focus:ring-rose-500/15'
              : 'border-cnps-border hover:border-cnps-border-strong',
            leftIcon ? 'pl-9' : 'px-3',
            rightAddon ? 'pr-14' : 'pr-3',
            className
          )}
          {...props}
        />
        {rightAddon && (
          <span className="absolute right-3 text-[11px] font-medium text-cnps-muted pointer-events-none select-none">
            {rightAddon}
          </span>
        )}
      </div>
    );
  }
);
Input.displayName = 'Input';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ hasError, className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'w-full h-9 px-3 bg-white border rounded-lg text-xs font-medium text-cnps-ink transition-all duration-150 cursor-pointer',
        'focus:outline-none focus:border-cnps-blue focus:ring-2 focus:ring-cnps-blue/15',
        hasError
          ? 'border-rose-300 bg-rose-50/30'
          : 'border-cnps-border hover:border-cnps-border-strong',
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
);
Select.displayName = 'Select';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ hasError, className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'w-full p-3 bg-white border rounded-lg text-xs font-normal text-cnps-ink placeholder:text-cnps-subtle leading-relaxed transition-all duration-150',
        'focus:outline-none focus:border-cnps-blue focus:ring-2 focus:ring-cnps-blue/15',
        hasError
          ? 'border-rose-300 bg-rose-50/30 focus:border-rose-500 focus:ring-rose-500/15'
          : 'border-cnps-border hover:border-cnps-border-strong',
        className
      )}
      {...props}
    />
  )
);
Textarea.displayName = 'Textarea';
