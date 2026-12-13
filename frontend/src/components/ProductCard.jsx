import { Link } from 'react-router-dom';
import { Heart, ShoppingBag } from 'lucide-react';
import StarRating from './StarRating';
import useShop from '../hooks/useShop';
import { formatCurrency, productImage, storeNameOf } from '../utils/format';

export default function ProductCard({ product }) {
  const { addToCart, toggleWish, isWishlisted } = useShop();
  const wished = isWishlisted(product);
  const out = product.stock <= 0;
  const low = !out && product.stock <= (product.lowStockThreshold ?? 5);

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-line bg-card transition-shadow hover:shadow-lift">
      <div className="relative aspect-square overflow-hidden bg-[#F0F2F2]">
        <Link to={`/products/${product._id}`} aria-label={product.name}>
          <img
            src={productImage(product)}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>
        <button
          onClick={() => toggleWish(product)}
          aria-pressed={wished}
          aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full bg-card/95 shadow hover:bg-white"
        >
          <Heart size={18} className={wished ? 'fill-brick-600 text-brick-600' : 'text-ink'} />
        </button>
        {out && <span className="chip absolute left-2 top-2 bg-ink text-paper">Sold out</span>}
        {low && <span className="chip absolute left-2 top-2 bg-marigold-400 text-ink">Only {product.stock} left</span>}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        {product.brand && <p className="text-xs font-semibold text-pine-700">{product.brand}</p>}
        <Link to={`/products/${product._id}`} className="line-clamp-2 font-display text-lg font-bold leading-snug hover:text-pine-700">
          {product.name}
        </Link>
        <StarRating value={product.ratings} count={product.numReviews} size={14} />
        {product.seller?.sellerProfile && <p className="truncate text-xs text-ink-mute">by {storeNameOf(product.seller)}</p>}
        <div className="mt-auto flex items-center justify-between pt-3">
          <span className="font-display text-xl font-extrabold">{formatCurrency(product.price)}</span>
          <button
            onClick={() => addToCart(product)}
            disabled={out}
            className="btn-dark btn-sm"
            aria-label={`Add ${product.name} to cart`}
          >
            <ShoppingBag size={14} /> Add
          </button>
        </div>
      </div>
    </article>
  );
}
