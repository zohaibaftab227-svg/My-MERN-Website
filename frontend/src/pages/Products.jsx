import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import FilterSidebar from '../components/FilterSidebar';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import useFetch from '../hooks/useFetch';
import { getProducts, getCategories, getBrands } from '../services/productService';

const KEYS = ['search', 'category', 'brand', 'minPrice', 'maxPrice', 'minRating', 'sort', 'page'];

export default function Products() {
  const [params, setParams] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);
  const filters = useMemo(() => Object.fromEntries(KEYS.map((k) => [k, params.get(k) || ''])), [params]);
  const [q, setQ] = useState(filters.search);

  const cats = useFetch(getCategories, [], { silent: true });
  const brands = useFetch(getBrands, [], { silent: true });
  const query = params.toString();
  const { data, loading } = useFetch(() => getProducts({ ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)), limit: 12 }), [query]);

  // update URL query-string; any filter change goes back to page 1
  const update = (patch, keepPage = false) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!keepPage) next.delete('page');
    setParams(next);
  };
  const reset = () => { setQ(''); setParams({}); };

  const products = data?.products || [];
  return (
    <div className="container-x py-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="page-title">All products</h1>
          <p className="mt-1 text-sm text-ink-soft">{data ? `${data.total} product${data.total === 1 ? '' : 's'} found` : ' '}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <form className="relative" role="search" onSubmit={(e) => { e.preventDefault(); update({ search: q.trim() }); }}>
            <label htmlFor="search" className="sr-only">Search products</label>
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-mute" />
            <input id="search" className="input w-56 pl-9 sm:w-72" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
          </form>
          <label htmlFor="sort" className="sr-only">Sort by</label>
          <select id="sort" className="input w-auto" value={filters.sort} onChange={(e) => update({ sort: e.target.value })}>
            <option value="">Newest</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="rating">Top rated</option>
          </select>
          <button className="btn-outline lg:hidden" onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters}><SlidersHorizontal size={16} /> Filters</button>
        </div>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[250px_1fr]">
        <div className={`${showFilters ? 'block' : 'hidden'} lg:block`}>
          <FilterSidebar categories={cats.data || []} brands={brands.data || []} filters={filters} onChange={update} onReset={reset} />
        </div>
        <div>
          {loading ? <Loader /> : !products.length ? (
            <EmptyState title="No products match" message="Try removing a filter or searching for something else." action={<button className="btn-primary" onClick={reset}>Clear filters</button>} />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">{products.map((p) => <ProductCard key={p._id} product={p} />)}</div>
              <Pagination page={data.page} pages={data.pages} onChange={(n) => update({ page: String(n) }, true)} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
