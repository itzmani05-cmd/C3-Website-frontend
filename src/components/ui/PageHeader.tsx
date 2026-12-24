import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

/** Admin page title row, shared so every page's heading lines up the same way. */
export default function PageHeader({ title, description, icon, actions, className = '' }: PageHeaderProps) {
  return (
    <div className={['mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between', className].join(' ')}>
      <div className="flex min-w-0 items-center gap-3.5">
        {icon && (
          <span className="hidden size-11 shrink-0 items-center justify-center rounded-2xl bg-brand-100 text-brand-600 sm:flex [&>svg]:size-5">
            {icon}
          </span>
        )}
        <div className="min-w-0">
          <h1 className="font-heading text-2xl font-bold text-slate-900">{title}</h1>
          {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
