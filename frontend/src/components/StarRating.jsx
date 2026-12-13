import { Star } from 'lucide-react';

export default function StarRating({ value = 0, size = 16, count, onChange }) {
  const v = Number(value) || 0;
  if (onChange) {
    return (
      <div role="radiogroup" aria-label="Rating" className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={v === n}
            aria-label={`${n} star${n > 1 ? 's' : ''}`}
            onClick={() => onChange(n)}
            className="rounded p-0.5"
          >
            <Star size={size} className={n <= v ? 'fill-marigold-400 text-marigold-500' : 'text-line'} />
          </button>
        ))}
      </div>
    );
  }
  return (
    <span className="inline-flex items-center gap-1" aria-label={`Rated ${v.toFixed(1)} out of 5`}>
      <span className="flex">
        {[1, 2, 3, 4, 5].map((n) => (
          <Star key={n} size={size} className={n <= Math.round(v) ? 'fill-marigold-400 text-marigold-500' : 'text-line'} aria-hidden="true" />
        ))}
      </span>
      {count !== undefined && <span className="text-xs text-ink-mute">({count})</span>}
    </span>
  );
}
