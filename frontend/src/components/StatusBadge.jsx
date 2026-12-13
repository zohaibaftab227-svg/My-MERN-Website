const STYLES = {
  pending: 'bg-marigold-100 text-amber-900',
  pending_review: 'bg-marigold-100 text-amber-900',
  confirmed: 'bg-sky-100 text-sky-900',
  processing: 'bg-indigo-100 text-indigo-900',
  shipped: 'bg-cyan-100 text-cyan-900',
  delivered: 'bg-pine-100 text-pine-800',
  cancelled: 'bg-brick-100 text-brick-600',
  refunded: 'bg-stone-200 text-stone-800',
  paid: 'bg-pine-100 text-pine-800',
  failed: 'bg-brick-100 text-brick-600',
  ok: 'bg-pine-100 text-pine-800',
  low: 'bg-marigold-100 text-amber-900',
  out: 'bg-brick-100 text-brick-600',
  active: 'bg-pine-100 text-pine-800',
  inactive: 'bg-stone-200 text-stone-700',
  received: 'bg-pine-100 text-pine-800',
  ordered: 'bg-sky-100 text-sky-900',
  completed: 'bg-pine-100 text-pine-800',
  success: 'bg-pine-100 text-pine-800',
};

export default function StatusBadge({ status, children }) {
  const key = String(status || '').toLowerCase();
  const text = children || (key ? key.charAt(0).toUpperCase() + key.slice(1) : '-');
  return <span className={`chip ${STYLES[key] || 'bg-stone-200 text-stone-800'}`}>{text}</span>;
}
