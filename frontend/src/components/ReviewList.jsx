import { Trash2 } from 'lucide-react';
import StarRating from './StarRating';
import EmptyState from './EmptyState';
import { formatDate, idOf } from '../utils/format';

export default function ReviewList({ reviews = [], user, onDelete }) {
  if (!reviews.length) return <EmptyState title="No reviews yet" message="Be the first to share how this product worked out." />;
  return (
    <ul className="divide-y divide-line">
      {reviews.map((r) => {
        const owner = user && idOf(r.user) === user._id;
        const canDelete = owner || ['admin', 'superadmin'].includes(user?.role);
        return (
          <li key={r._id} className="flex items-start justify-between gap-4 py-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{r.user?.name || r.name || 'Customer'}</span>
                <StarRating value={r.rating} size={14} />
                <span className="text-xs text-ink-mute">{formatDate(r.createdAt)}</span>
              </div>
              {r.comment && <p className="mt-1.5 max-w-prose text-sm text-ink-soft">{r.comment}</p>}
            </div>
            {canDelete && (
              <button onClick={() => onDelete?.(r)} className="btn-ghost btn-sm" aria-label="Delete review">
                <Trash2 size={15} />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
