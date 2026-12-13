import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Heart, Minus, Plus, ShoppingBag, Truck } from 'lucide-react';
import toast from 'react-hot-toast';
import StarRating from '../components/StarRating';
import ReviewForm from '../components/ReviewForm';
import ReviewList from '../components/ReviewList';
import RecommendationsRow from '../components/RecommendationsRow';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import useFetch from '../hooks/useFetch';
import useShop from '../hooks/useShop';
import { getProduct, getRecommendations, getReviews, deleteReview } from '../services/productService';
import { getErrorMessage } from '../services/api';
import { formatCurrency, productImage, storeNameOf } from '../utils/format';

export default function ProductDetails() {
  const { id } = useParams();
  const { user, addToCart, toggleWish, isWishlisted } = useShop();
  const [qty, setQty] = useState(1);
  const [active, setActive] = useState(0);

  const product = useFetch(() => getProduct(id), [id]);
  const recs = useFetch(() => getRecommendations(id), [id], { silent: true });
  const reviews = useFetch(() => getReviews(id), [id], { silent: true });

  if (product.loading) return <Loader full />;
  const p = product.data;
  if (!p) return <div className="container-x py-16"><EmptyState title="Product not found" action={<Link to="/products" className="btn-primary">Back to products</Link>} /></div>;

  const out = p.stock <= 0;
  const low = !out && p.stock <= (p.lowStockThreshold ?? 5);
  const images = p.images?.length ? p.images : [null];
  const wished = isWishlisted(p);
  const removeReview = async (r) => {
    try { await deleteReview(r._id); toast.success('Review removed'); reviews.reload(); product.reload(); } catch (e) { toast.error(getErrorMessage(e)); }
  };

  return (
    <div className="container-x py-8">
      <nav aria-label="Breadcrumb" className="mb-5 text-sm text-ink-mute">
        <Link to="/products" className="hover:underline">Products</Link>
        {p.category?.name && <> / <Link to={`/products?category=${p.category._id}`} className="hover:underline">{p.category.name}</Link></>}
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <div className="aspect-square overflow-hidden rounded-2xl border border-line bg-[#E7E3D8]">
            <img src={images[active] || productImage(p)} alt={p.name} className="h-full w-full object-cover" />
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-2">
              {images.map((src, i) => (
                <button key={i} onClick={() => setActive(i)} aria-label={`Show image ${i + 1}`} aria-current={i === active} className={`h-16 w-16 overflow-hidden rounded-lg border-2 ${i === active ? 'border-pine-600' : 'border-line'}`}>
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          {p.brand && <p className="text-sm font-semibold text-pine-700">{p.brand}</p>}
          <h1 className="mt-1 text-4xl font-extrabold leading-tight">{p.name}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-3"><StarRating value={p.ratings} count={p.numReviews} size={18} />
            {p.seller && <span className="text-sm text-ink-soft">Sold by <Link className="font-semibold text-pine-700 hover:underline" to={`/store/${p.seller._id || p.seller}`}>{storeNameOf(p.seller)}</Link></span>}
          </div>
          <p className="mt-5 font-display text-4xl font-extrabold">{formatCurrency(p.price)}</p>
          <p className="mt-4 whitespace-pre-line text-ink-soft">{p.description}</p>

          <p className={`mt-5 inline-flex items-center gap-2 text-sm font-semibold ${out ? 'text-brick-600' : low ? 'text-amber-700' : 'text-pine-700'}`}>
            <span className={`h-2.5 w-2.5 rounded-full ${out ? 'bg-brick-600' : low ? 'bg-marigold-500' : 'bg-pine-500'}`} />
            {out ? 'Out of stock' : low ? `Only ${p.stock} left, order soon` : `In stock (${p.stock} available)`}
          </p>
          {p.sku && <p className="mt-1 text-xs text-ink-mute">SKU: {p.sku}</p>}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-lg border border-line bg-white" role="group" aria-label="Quantity">
              <button className="p-3 disabled:opacity-40" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Decrease quantity"><Minus size={16} /></button>
              <span className="w-10 text-center font-semibold" aria-live="polite">{qty}</span>
              <button className="p-3 disabled:opacity-40" onClick={() => setQty((q) => Math.min(p.stock, q + 1))} disabled={out || qty >= p.stock} aria-label="Increase quantity"><Plus size={16} /></button>
            </div>
            <button className="btn-primary px-6" disabled={out} onClick={() => addToCart(p, qty)}><ShoppingBag size={16} /> Add to cart</button>
            <button className="btn-outline" onClick={() => toggleWish(p)} aria-pressed={wished}><Heart size={16} className={wished ? 'fill-brick-600 text-brick-600' : ''} /> {wished ? 'Saved' : 'Wishlist'}</button>
          </div>
          <p className="mt-6 flex items-center gap-2 text-sm text-ink-soft"><Truck size={16} /> Free delivery on orders over Rs 5,000</p>
        </div>
      </div>

      {recs.data?.frequentlyBought?.length > 0 && <RecommendationsRow title="Frequently bought together" subtitle="Customers who bought this also bought" products={recs.data.frequentlyBought} />}
      {recs.data?.related?.length > 0 && <RecommendationsRow title="Related products" products={recs.data.related} />}

      <section className="mt-6 grid gap-8 lg:grid-cols-[1fr_380px]" aria-labelledby="reviews-h">
        <div>
          <h2 id="reviews-h" className="mb-2 text-2xl font-extrabold">Customer reviews</h2>
          <ReviewList reviews={reviews.data || []} user={user} onDelete={removeReview} />
        </div>
        <div>
          {user ? <ReviewForm productId={id} onDone={() => { reviews.reload(); product.reload(); }} /> : (
            <div className="panel p-5 text-sm text-ink-soft"><Link to="/login" className="font-semibold text-pine-700 hover:underline">Sign in</Link> to write a review.</div>
          )}
        </div>
      </section>
    </div>
  );
}
