import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';

// filters: {category, brand, minPrice, maxPrice, minRating}
export default function FilterSidebar({ categories = [], brands = [], filters, onChange, onReset }) {
  const [price, setPrice] = useState({ min: filters.minPrice || '', max: filters.maxPrice || '' });
  useEffect(() => { setPrice({ min: filters.minPrice || '', max: filters.maxPrice || '' }); }, [filters.minPrice, filters.maxPrice]);

  const roots = categories.filter((c) => !c.parent);
  const childrenOf = (id) => categories.filter((c) => (c.parent?._id || c.parent) === id);
  const isActive = (id) => filters.category === id;
  const rootActive = (root) => isActive(root._id) || childrenOf(root._id).some((c) => isActive(c._id));

  const catBtn = (c, sub = false) => (
    <button
      key={c._id}
      onClick={() => onChange({ category: isActive(c._id) ? '' : c._id })}
      aria-pressed={isActive(c._id)}
      className={`block w-full rounded-md px-2 py-1.5 text-left text-sm transition-colors ${sub ? 'pl-5' : 'font-semibold'} ${isActive(c._id) ? 'bg-ink text-paper' : 'hover:bg-ink/5'}`}
    >
      {c.name}
    </button>
  );

  return (
    <aside aria-label="Filters" className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Filters</h2>
        <button onClick={onReset} className="text-sm font-semibold text-pine-700 hover:underline">Reset</button>
      </div>

      <fieldset>
        <legend className="label">Category</legend>
        <div className="space-y-0.5">
          <button
            onClick={() => onChange({ category: '' })}
            aria-pressed={!filters.category}
            className={`block w-full rounded-md px-2 py-1.5 text-left text-sm font-semibold ${!filters.category ? 'bg-ink text-paper' : 'hover:bg-ink/5'}`}
          >
            All categories
          </button>
          {roots.map((r) => (
            <div key={r._id}>
              {catBtn(r)}
              {rootActive(r) && childrenOf(r._id).map((c) => catBtn(c, true))}
            </div>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="f-brand" className="label">Brand</label>
        <select id="f-brand" className="input" value={filters.brand || ''} onChange={(e) => onChange({ brand: e.target.value })}>
          <option value="">All brands</option>
          {brands.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
      </div>

      <fieldset>
        <legend className="label">Price range (PKR)</legend>
        <div className="flex items-center gap-2">
          <input aria-label="Minimum price" type="number" min="0" placeholder="Min" className="input" value={price.min} onChange={(e) => setPrice({ ...price, min: e.target.value })} />
          <span className="text-ink-mute">-</span>
          <input aria-label="Maximum price" type="number" min="0" placeholder="Max" className="input" value={price.max} onChange={(e) => setPrice({ ...price, max: e.target.value })} />
        </div>
        <button className="btn-outline btn-sm mt-2 w-full" onClick={() => onChange({ minPrice: price.min, maxPrice: price.max })}>Apply price</button>
      </fieldset>

      <fieldset>
        <legend className="label">Minimum rating</legend>
        <div className="flex flex-wrap gap-1.5">
          {[0, 4, 3, 2].map((r) => (
            <button
              key={r}
              onClick={() => onChange({ minRating: r ? String(r) : '' })}
              aria-pressed={String(filters.minRating || 0) === String(r)}
              className={`btn btn-sm border ${String(filters.minRating || 0) === String(r) ? 'border-ink bg-ink text-paper' : 'border-line bg-card'}`}
            >
              {r ? <>{r}<Star size={12} className="fill-marigold-400 text-marigold-400" />+</> : 'Any'}
            </button>
          ))}
        </div>
      </fieldset>
    </aside>
  );
}
