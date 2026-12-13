// Small shared building blocks for admin pages
export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-3xl font-extrabold">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink-soft">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function KpiCard({ label, value, icon: Icon, tone = 'pine' }) {
  const tones = { pine: 'bg-pine-100 text-pine-700', gold: 'bg-marigold-100 text-amber-800', ink: 'bg-ink text-paper', brick: 'bg-brick-100 text-brick-600' };
  return (
    <div className="panel flex items-center gap-4 p-5">
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${tones[tone]}`}>{Icon && <Icon size={22} aria-hidden="true" />}</span>
      <div className="min-w-0">
        <p className="text-sm text-ink-mute">{label}</p>
        <p className="truncate font-display text-2xl font-extrabold">{value}</p>
      </div>
    </div>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div role="tablist" className="mb-5 flex gap-1 overflow-x-auto border-b border-line">
      {tabs.map((t) => (
        <button
          key={t.key}
          role="tab"
          aria-selected={value === t.key}
          onClick={() => onChange(t.key)}
          className={`whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold ${value === t.key ? 'border-pine-600 text-pine-700' : 'border-transparent text-ink-mute hover:text-ink'}`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function TableWrap({ children }) {
  return <div className="panel overflow-x-auto">{children}</div>;
}

export function Field({ label, id, children, className = '' }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="label">{label}</label>
      {children}
    </div>
  );
}

export const CHART = { pine: '#0E6B58', gold: '#F4B820', ink: '#1C1B18', line: '#DEDAD0' };
