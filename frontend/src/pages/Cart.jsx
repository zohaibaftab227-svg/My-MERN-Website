import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Minus, Plus, ShoppingCart, Tag, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import EmptyState from '../components/EmptyState';
import { removeCartItem, updateCartItem } from '../redux/cartSlice';
import { validateCoupon } from '../services/cartService';
import { getErrorMessage } from '../services/api';
import { formatCurrency, productImage, FREE_SHIPPING_OVER, SHIPPING_FEE } from '../utils/format';

export { FREE_SHIPPING_OVER, SHIPPING_FEE } from '../utils/format';

export default function Cart() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items } = useSelector((s) => s.cart);
  const [code, setCode] = useState('');
  const [coupon, setCoupon] = useState(null);
  const [busy, setBusy] = useState(false);

  const subtotal = items.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const discount = coupon ? Math.min(coupon.discountAmount, subtotal) : 0;
  const shipping = items.length && subtotal - discount < FREE_SHIPPING_OVER ? SHIPPING_FEE : 0;
  const total = subtotal - discount + shipping;

  const setQty = async (item, quantity) => {
    if (quantity < 1) return;
    setCoupon(null); // totals changed, coupon must be re-validated
    const res = await dispatch(updateCartItem({ productId: item.product._id, quantity }));
    if (updateCartItem.rejected.match(res)) toast.error(res.payload || 'Could not update quantity');
  };
  const remove = (item) => { setCoupon(null); dispatch(removeCartItem(item.product._id)); };

  const apply = async (e) => {
    e.preventDefault();
    if (!code.trim()) return;
    setBusy(true);
    try {
      const c = await validateCoupon(code.trim(), subtotal);
      setCoupon(c);
      toast.success(`Coupon ${c.code} applied`);
    } catch (err) { setCoupon(null); toast.error(getErrorMessage(err)); } finally { setBusy(false); }
  };

  if (!items.length) {
    return <div className="container-x py-12"><EmptyState icon={ShoppingCart} title="Your cart is empty" message="Add a few things you like and they will show up here." action={<Link to="/products" className="btn-primary">Start shopping</Link>} /></div>;
  }

  return (
    <div className="container-x py-10">
      <h1 className="page-title">Shopping cart</h1>
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_380px]">
        <ul className="space-y-3">
          {items.map((i) => (
            <li key={i.product._id} className="panel flex gap-4 p-4">
              <Link to={`/products/${i.product._id}`}><img src={productImage(i.product)} alt="" className="h-24 w-24 rounded-lg object-cover" /></Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <Link to={`/products/${i.product._id}`} className="truncate font-display text-lg font-bold hover:text-pine-700">{i.product.name}</Link>
                <p className="text-sm text-ink-mute">{formatCurrency(i.product.price)} each</p>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
                  <div className="flex items-center rounded-lg border border-line bg-white" role="group" aria-label={`Quantity of ${i.product.name}`}>
                    <button className="p-2" onClick={() => setQty(i, i.quantity - 1)} disabled={i.quantity <= 1} aria-label="Decrease"><Minus size={14} /></button>
                    <span className="w-8 text-center text-sm font-semibold">{i.quantity}</span>
                    <button className="p-2" onClick={() => setQty(i, i.quantity + 1)} disabled={i.quantity >= i.product.stock} aria-label="Increase"><Plus size={14} /></button>
                  </div>
                  <p className="font-display text-lg font-extrabold">{formatCurrency(i.product.price * i.quantity)}</p>
                  <button className="btn-ghost btn-sm text-brick-600" onClick={() => remove(i)} aria-label={`Remove ${i.product.name}`}><Trash2 size={14} /> Remove</button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <aside className="panel h-fit space-y-4 p-5" aria-label="Order summary">
          <h2 className="text-xl font-bold">Order summary</h2>
          <form onSubmit={apply} className="flex gap-2">
            <label htmlFor="coupon" className="sr-only">Coupon code</label>
            <input id="coupon" className="input uppercase" placeholder="Coupon code" value={code} onChange={(e) => setCode(e.target.value)} />
            <button className="btn-dark" disabled={busy}><Tag size={14} /> Apply</button>
          </form>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-ink-soft">Subtotal</dt><dd>{formatCurrency(subtotal)}</dd></div>
            {coupon && <div className="flex justify-between text-pine-700"><dt>Discount ({coupon.code})</dt><dd>-{formatCurrency(discount)}</dd></div>}
            <div className="flex justify-between"><dt className="text-ink-soft">Shipping</dt><dd>{shipping ? formatCurrency(shipping) : 'Free'}</dd></div>
            <div className="flex justify-between border-t border-line pt-3 font-display text-xl font-extrabold"><dt>Total</dt><dd>{formatCurrency(total)}</dd></div>
          </dl>
          <button className="btn-primary w-full" onClick={() => navigate('/checkout', { state: { couponCode: coupon?.code } })}>Proceed to checkout</button>
          <p className="text-center text-xs text-ink-mute">Final prices are calculated securely on the server.</p>
        </aside>
      </div>
    </div>
  );
}
