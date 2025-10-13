'use client';

import { useMemo } from 'react';
import { ChevronDownIcon } from '@radix-ui/react-icons';

const toneToClassName = {
  neutral: 'bg-slate-100 text-slate-700 dark:bg-slate-800/70 dark:text-slate-200',
  info: 'bg-sky-100 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300',
  success: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300',
  warning: 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
};

export function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}

export function FormSection({
  id,
  title,
  description,
  meta,
  actions,
  children,
  className = '',
}) {
  return (
    <section
      id={id}
      className={cn(
        'rounded-2xl border border-slate-200/70 bg-white/95 shadow-sm transition-colors dark:border-slate-700/60 dark:bg-slate-900/60',
        className,
      )}
    >
      <div className="flex flex-col gap-3 sm:gap-4 border-b border-slate-200/70 px-4 py-4 sm:px-6 sm:py-5 md:flex-row md:items-start md:justify-between dark:border-slate-700/60">
        <div className="space-y-1">
          {title && (
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {title}
            </h3>
          )}
          {description && (
            <p className="max-w-prose text-sm text-slate-600 dark:text-slate-300">
              {description}
            </p>
          )}
        </div>
        <div className="flex items-start gap-3">
          {meta && <div className="flex flex-wrap items-center gap-2 text-xs">{meta}</div>}
          {actions && <div className="shrink-0">{actions}</div>}
        </div>
      </div>
      <div className="px-4 py-4 sm:px-6 sm:py-6">
        {children}
      </div>
    </section>
  );
}

export function Badge({ tone = 'neutral', children }) {
  const className = useMemo(() => toneToClassName[tone] || toneToClassName.neutral, [tone]);
  return (
    <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-[10px] sm:px-3 sm:py-1 sm:text-xs font-medium', className)}>
      {children}
    </span>
  );
}

export function SegmentedControl({
  label,
  value,
  onChange,
  options,
}) {
  return (
    <div className="space-y-2">
      {label && (
        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
          {label}
        </span>
      )}
      <div
        role="radiogroup"
        className="inline-flex w-full flex-wrap gap-1.5 sm:gap-2 rounded-xl border border-slate-200/80 bg-slate-100/60 p-0.5 sm:p-1 dark:border-slate-700 dark:bg-slate-800/60"
      >
        {options.map((option) => {
          const isActive = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={isActive}
              onClick={() => onChange(option.value)}
              className={cn(
                'flex-1 min-w-[100px] sm:min-w-[120px] rounded-lg px-3 py-2 sm:px-4 text-xs sm:text-sm font-medium outline-none transition-all focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-slate-500 dark:focus-visible:ring-offset-slate-900',
                isActive
                  ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-700'
                  : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-900/40',
              )}
            >
              <div className="flex flex-col items-start gap-1 text-left">
                <span>{option.label}</span>
                {option.description && (
                  <span className="text-xs font-normal text-slate-500 dark:text-slate-400 hidden sm:inline">
                    {option.description}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function AccordionSection({
  title,
  description,
  summary,
  isOpen,
  onToggle,
  children,
  className = '',
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-slate-200/80 bg-white/95 shadow-sm transition-colors dark:border-slate-700/60 dark:bg-slate-900/60',
        className,
      )}
    >
      <button
        type="button"
        onClick={() => onToggle(!isOpen)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-2 sm:gap-4 px-4 py-3 sm:px-6 sm:py-4 text-left outline-none transition-colors hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:hover:bg-slate-900/40 dark:focus-visible:ring-slate-500 dark:focus-visible:ring-offset-slate-900"
      >
        <div className="min-w-0 space-y-1">
          <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-50">{title}</p>
          {description && (
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">{description}</p>
          )}
        </div>
        <div className="flex items-center gap-3">
          {summary && <div className="hidden text-xs font-medium text-slate-500 sm:flex sm:flex-wrap sm:gap-2 dark:text-slate-400">{summary}</div>}
          <div
            className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border border-slate-300/70 text-slate-500 transition-transform dark:border-slate-600 dark:text-slate-300"
            aria-hidden="true"
          >
            <ChevronDownIcon className={cn('h-4 w-4 transition-transform', isOpen ? 'rotate-180' : 'rotate-0')} />
          </div>
        </div>
      </button>
      <div
        className={cn(
          'grid transition-all duration-200 ease-out',
          isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        )}
      >
        <div className="overflow-hidden px-4 pb-4 sm:px-6 sm:pb-6">
          {children}
        </div>
      </div>
    </div>
  );
}

