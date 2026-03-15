'use client';

const STATUS_STYLES: Record<string, string> = {
  created:      'bg-slate-700 text-slate-200',
  planning:     'bg-blue-700 text-blue-100',
  implementing: 'bg-yellow-700 text-yellow-100',
  testing:      'bg-orange-700 text-orange-100',
  reviewing:    'bg-purple-700 text-purple-100',
  documenting:  'bg-teal-700 text-teal-100',
  completed:    'bg-green-700 text-green-100',
  archived:     'bg-slate-600 text-slate-300',
};

export function StatusBadge({ status }: { status: string }) {
  const cls = STATUS_STYLES[status?.toLowerCase()] || 'bg-slate-700 text-slate-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wide ${cls}`}>
      {status || 'unknown'}
    </span>
  );
}
