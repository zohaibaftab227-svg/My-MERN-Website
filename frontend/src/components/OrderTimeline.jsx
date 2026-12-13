import { Check, X, RotateCcw } from 'lucide-react';
import { formatDate } from '../utils/format';

const FLOW = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

// Visual order tracking: Pending -> Confirmed -> Processing -> Shipped -> Delivered (+ cancelled / refunded)
export default function OrderTimeline({ order }) {
  const hist = Object.fromEntries((order.statusHistory || []).map((h) => [h.status, h.date]));
  const terminal = order.status === 'cancelled' || order.status === 'refunded';
  const reached = FLOW.indexOf(order.status);

  return (
    <div>
      <ol className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-0" aria-label="Order progress">
        {FLOW.map((s, i) => {
          const done = terminal ? Boolean(hist[s]) : i <= reached;
          return (
            <li key={s} className="flex flex-1 items-center gap-3 sm:flex-col sm:gap-2 sm:text-center">
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 ${done ? 'border-pine-600 bg-pine-600 text-white' : 'border-line bg-card text-ink-mute'}`}>
                {done ? <Check size={16} /> : i + 1}
              </span>
              <span>
                <span className={`block text-sm font-semibold capitalize ${done ? 'text-ink' : 'text-ink-mute'}`}>{s}</span>
                {hist[s] && <span className="block text-xs text-ink-mute">{formatDate(hist[s])}</span>}
              </span>
            </li>
          );
        })}
      </ol>
      {terminal && (
        <div className={`mt-5 flex items-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold ${order.status === 'cancelled' ? 'bg-brick-100 text-brick-600' : 'bg-stone-200 text-stone-800'}`}>
          {order.status === 'cancelled' ? <X size={16} /> : <RotateCcw size={16} />}
          This order was {order.status}{hist[order.status] ? ` on ${formatDate(hist[order.status])}` : ''}.
        </div>
      )}
    </div>
  );
}
