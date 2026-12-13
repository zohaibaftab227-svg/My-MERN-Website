import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useSelector } from 'react-redux';
import ProductCard from '../components/ProductCard';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';

export default function Wishlist() {
  const { items, loading } = useSelector((s) => s.wishlist);
  return (
    <div className="container-x py-10">
      <h1 className="page-title">Wishlist</h1>
      <p className="mt-1 text-ink-soft">Products you saved for later.</p>
      <div className="mt-6">
        {loading && !items.length ? <Loader /> : !items.length ? (
          <EmptyState icon={Heart} title="Your wishlist is empty" message="Tap the heart on any product to save it here." action={<Link to="/products" className="btn-primary">Browse products</Link>} />
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">{items.map((p) => <ProductCard key={p._id} product={p} />)}</div>
        )}
      </div>
    </div>
  );
}
