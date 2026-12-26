import React from 'react';
import Link from 'next/link';
import { Inbox } from 'lucide-react';

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}) {
  return (
    <div className="template-card flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#C6DCF1] bg-[#EDF5FC] text-[#1D6EC4]">
        {icon ?? <Inbox className="h-6 w-6" />}
      </div>
      <h3 className="mt-4 font-display text-base font-bold text-[#0A3566]">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-[#4A6888]">{description}</p>
      {actionLabel && actionHref ? (
        <Link
          href={actionHref}
          className="mt-5 inline-flex items-center justify-center rounded-full bg-[#1D6EC4] px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#1759A3]"
        >
          {actionLabel}
        </Link>
      ) : actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex items-center justify-center rounded-full bg-[#1D6EC4] px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#1759A3]"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}
