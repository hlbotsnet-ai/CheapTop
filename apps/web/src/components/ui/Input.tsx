import { cn } from '@/lib/utils';
import { forwardRef, InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  theme?: 'light' | 'dark';
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className, id, theme = 'light', ...props }, ref) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');
    return (
      <div className="flex flex-col gap-1">
        {label && (
          <label
            htmlFor={inputId}
            className={cn(
              'text-sm font-medium',
              theme === 'dark' ? 'text-slate-300' : 'text-slate-700'
            )}
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            'w-full rounded-xl px-4 py-3 text-sm transition-all focus:outline-none',
            theme === 'dark'
              ? [
                  'bg-white/5 border border-white/10 text-white placeholder:text-slate-500',
                  'focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500/60',
                  error && 'border-red-500/40 focus:ring-red-500/30',
                ]
              : [
                  'border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400',
                  'focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20',
                  'disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400',
                  error && 'border-red-400 focus:border-red-500 focus:ring-red-500/20',
                ],
            className
          )}
          {...props}
        />
        {error && (
          <p className={cn('text-xs', theme === 'dark' ? 'text-red-400' : 'text-red-600')}>
            {error}
          </p>
        )}
      </div>
    );
  }
);
Input.displayName = 'Input';
