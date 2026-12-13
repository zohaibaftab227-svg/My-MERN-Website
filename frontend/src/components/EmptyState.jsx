import { PackageOpen } from 'lucide-react';

export default function EmptyState({ title = 'Nothing here yet', message, action, icon: Icon = PackageOpen }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line px-6 py-14 text-center">
      <span className="mb-4 grid h-14 w-14 place-items-center rounded-full bg-marigold-100 text-ink">
        <Icon size={26} aria-hidden="true" />
      </span>
      <h3 className="text-xl font-bold">{title}</h3>
      {message && <p className="mt-1 max-w-sm text-sm text-ink-soft">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
