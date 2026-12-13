import { Link, useParams } from 'react-router-dom';
import { MapPin, Store as StoreIcon } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import useFetch from '../hooks/useFetch';
import api from '../services/api';
import { getProducts } from '../services/productService';
import { formatDate } from '../utils/format';

export default function Store() {
  const { id } = useParams();
  const store = useFetch(() => api.get(`/stores/${id}`).then((r) => r.data), [id], { silent: true });
  const prods = useFetch(() => getProducts({ seller: id, limit: 48 }), [id], { silent: true });
  const list = Array.isArray(prods.data) ? prods.data : prods.data?.products || [];

  if (store.loading && !store.data) return <Loader full />;
  if (!store.data) return <div className="container-x py-12"><EmptyState title="Store not found" action={<Link to="/products" className="btn-primary">Browse products</Link>} /></div>;
  const s = store.data;

  return (
    <div className="container-x py-8">
      <section className="panel flex flex-wrap items-center gap-5 p-6">
        <span className="grid h-20 w-20 place-items-center rounded-2xl bg-navy text-sun">{s.logo ? <img src={s.logo} alt="" className="h-full w-full rounded-2xl object-cover" /> : <StoreIcon size={34} />}</span>
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-extrabold">{s.storeName}</h1>
          <p className="mt-1 text-sm text-ink-soft">{s.description || 'Trusted seller on ApnaMart.'}</p>
          <p className="mt-2 flex flex-wrap gap-x-4 text-xs text-ink-mute">
            {s.city && <span className="inline-flex items-center gap-1"><MapPin size={12} /> {s.city}</span>}
            <span>Selling since {formatDate(s.since)}</span><span>{s.productCount} products</span>
          </p>
        </div>
      </section>
      <h2 className="mb-4 mt-8 text-2xl font-extrabold">Products from this store</h2>
      {prods.loading ? <Loader /> : !list.length ? <EmptyState title="No products yet" /> : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">{list.map((p) => <ProductCard key={p._id} product={p} />)}</div>
      )}
    </div>
  );
}
