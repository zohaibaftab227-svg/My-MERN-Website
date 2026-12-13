import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { Banknote, CreditCard, Plus } from 'lucide-react';
import CardForm, { emptyCard, expiryOk, luhnOk } from '../components/CardForm';
import { createGuestOrder, createOrder, verifyGuestPayment, verifyPayment } from '../services/orderService';
import { listMethods } from '../services/paymentMethodService';
import { clearCartItems, fetchCart } from '../redux/cartSlice';
import { getErrorMessage } from '../services/api';
import { formatCurrency, FREE_SHIPPING_OVER, SHIPPING_FEE, storeNameOf } from '../utils/format';
import { validateCoupon } from '../services/cartService';

export default function Checkout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSelector((s) => s.auth.user);
  const { items } = useSelector((s) => s.cart);
  const couponCode = location.state?.couponCode;

  const [addr, setAddr] = useState({ fullName: user?.name || '', phone: user?.phone || '', email: user?.email || '', address: user?.address || '', city: '', postalCode: '', country: 'Pakistan' });
  const [method, setMethod] = useState('card');
  const [saved, setSaved] = useState([]);
  const [selected, setSelected] = useState('new');
  const [card, setCard] = useState({ ...emptyCard, holder: user?.name || '' });
  const [busy, setBusy] = useState(false);
  const [discount, setDiscount] = useState(0);

  const subtotal = items.reduce((s, i) => s + i.product.price * i.quantity, 0);

  useEffect(() => {
    if (!couponCode || !subtotal) return;
    validateCoupon(couponCode, subtotal).then((c) => setDiscount(c.discountAmount)).catch(() => setDiscount(0));
  }, [couponCode, subtotal]);

  useEffect(() => {
    if (!user) {
      setSaved([]);
      setSelected('new');
      return;
    }
    listMethods().then((l) => {
      setSaved(l);
      const def = l.find((m) => m.isDefault) || l[0];
      if (def) setSelected(def._id);
    }).catch(() => {});
  }, [user]);

  if (!items.length && !busy) return <Navigate to="/cart" replace />;

  // One order is created per seller, so group the preview the same way
  const groups = Object.values(items.reduce((acc, i) => {
    const s = i.product.seller;
    const key = (s && (s._id || s)) || 'apnamart';
    (acc[key] ||= { name: s ? storeNameOf(s) : 'ApnaMart', lines: [] }).lines.push(i);
    return acc;
  }, {}));

  const shipping = subtotal - discount < FREE_SHIPPING_OVER ? SHIPPING_FEE : 0;
  const total = subtotal - discount + shipping;
  const set = (k) => (e) => setAddr({ ...addr, [k]: e.target.value });

  const place = async (e) => {
    e.preventDefault();
    if (method === 'card' && (!user || selected === 'new')) {
      if (!luhnOk(card.number)) return toast.error('Card number is not valid');
      if (!expiryOk(card.expiry)) return toast.error('Card expiry is invalid or in the past');
      if (user && card.save && card.holder.trim().length < 3) return toast.error('Enter the name on the card to save it');
    }
    setBusy(true);
    let res;
    try {
      const payload = { shippingAddress: addr, paymentMethod: method, couponCode };
      res = user
        ? await createOrder(payload)
        : await createGuestOrder({ ...payload, items: items.map((i) => ({ product: i.product._id, quantity: i.quantity })) });
    } catch (err) {
      toast.error(getErrorMessage(err));
      dispatch(fetchCart());
      setBusy(false);
      return;
    }
    if (user) dispatch(fetchCart());
    else {
      const cleared = await dispatch(clearCartItems());
      if (clearCartItems.rejected.match(cleared)) toast.error(cleared.payload || 'Order placed, but the local cart could not be cleared.');
    }
    let paid = method === 'cod';
    if (method === 'card') {
      try {
        const body = { groupId: res.groupId, simulate: card.fail ? 'fail' : 'success' };
        if (!user) body.guestAccessToken = res.guestAccessToken;
        else if (selected !== 'new') body.paymentMethodId = selected;
        else Object.assign(body, { cardNumber: card.number, cardHolder: card.holder, expiry: card.expiry, saveCard: card.save });
        if (user) await verifyPayment(body);
        else await verifyGuestPayment({ ...body, cardNumber: card.number });
        paid = true;
        toast.success('Payment confirmed');
      } catch (err) {
        toast.error(getErrorMessage(err, 'Payment failed'));
        toast(user ? 'Your order is saved. You can retry the payment from the order page.' : 'Your order is saved. Retry the sandbox payment from this confirmation page.', { icon: 'ℹ️' });
      }
    } else toast.success('Order placed. Pay on delivery.');
    const successState = {
      orders: res.orders,
      groupId: res.groupId,
      totalPrice: res.totalPrice,
      paid,
      method,
      guest: !user,
      ...(!user && method === 'card' && !paid ? { guestAccessToken: res.guestAccessToken } : {}),
    };
    if (!user) {
      try { sessionStorage.setItem('apnamart_guest_order', JSON.stringify(successState)); }
      catch { toast('Keep this tab open to retry a declined sandbox payment.', { icon: 'ℹ️' }); }
    }
    navigate('/order-success', { replace: true, state: successState });
  };

  return (
    <div className="container-x py-8">
      <h1 className="page-title">Checkout</h1>
      <form onSubmit={place} className="mt-6 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <section className="panel p-5">
            <h2 className="mb-4 text-xl font-bold">1. Delivery address</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label" htmlFor="s-name">Full name</label><input id="s-name" required className="input" value={addr.fullName} onChange={set('fullName')} autoComplete="name" /></div>
              <div><label className="label" htmlFor="s-phone">Mobile number</label><input id="s-phone" required className="input" placeholder="03XX XXXXXXX" value={addr.phone} onChange={set('phone')} autoComplete="tel" /></div>
              <div><label className="label" htmlFor="s-email">Email (optional)</label><input id="s-email" type="email" className="input" value={addr.email} onChange={set('email')} autoComplete="email" /></div>
              <div className="sm:col-span-2"><label className="label" htmlFor="s-addr">Address</label><input id="s-addr" required className="input" value={addr.address} onChange={set('address')} autoComplete="street-address" /></div>
              <div><label className="label" htmlFor="s-city">City</label><input id="s-city" required className="input" value={addr.city} onChange={set('city')} /></div>
              <div><label className="label" htmlFor="s-zip">Postal code</label><input id="s-zip" className="input" value={addr.postalCode} onChange={set('postalCode')} /></div>
              <div className="sm:col-span-2"><label className="label" htmlFor="s-country">Country</label><input id="s-country" className="input" value={addr.country} onChange={set('country')} /></div>
            </div>
          </section>

          <section className="panel p-5">
            <h2 className="mb-4 text-xl font-bold">2. Payment method</h2>
            <div className="mb-4 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Payment method">
              {[{ v: 'card', label: 'Sandbox card', icon: CreditCard }, { v: 'cod', label: 'Cash on delivery', icon: Banknote }].map((m) => (
                <label key={m.v} className={`flex cursor-pointer items-center gap-3 rounded-lg border-2 p-3 ${method === m.v ? 'border-pine-600 bg-pine-50' : 'border-line bg-white'}`}>
                  <input type="radio" name="pay" className="sr-only" checked={method === m.v} onChange={() => setMethod(m.v)} />
                  <m.icon size={18} /> <span className="font-semibold">{m.label}</span>
                </label>
              ))}
            </div>
            {method === 'card' && (
              <div className="space-y-3">
                {user && saved.map((m) => (
                  <label key={m._id} className={`flex cursor-pointer items-center gap-3 rounded-lg border-2 p-3 ${selected === m._id ? 'border-pine-600 bg-pine-50' : 'border-line bg-white'}`}>
                    <input type="radio" name="saved" checked={selected === m._id} onChange={() => setSelected(m._id)} />
                    <CreditCard size={18} />
                    <span className="flex-1"><span className="font-semibold">{m.brand}</span> {m.masked}<span className="block text-xs text-ink-mute">{m.accountTitle} · expires {m.expiry}</span></span>
                    {m.isDefault && <span className="chip bg-pine-100 text-pine-700">Default</span>}
                  </label>
                ))}
                {user && saved.length > 0 && <label className={`flex cursor-pointer items-center gap-3 rounded-lg border-2 p-3 ${selected === 'new' ? 'border-pine-600 bg-pine-50' : 'border-line bg-white'}`}>
                  <input type="radio" name="saved" checked={selected === 'new'} onChange={() => setSelected('new')} />
                  <Plus size={18} /> <span className="font-semibold">Use a new card</span>
                </label>}
                {(!user || selected === 'new') && <CardForm value={card} onChange={setCard} showSave={Boolean(user)} />}
                {user && selected !== 'new' && (
                  <label className="flex items-center gap-2 text-sm text-ink-soft">
                    <input type="checkbox" checked={card.fail} onChange={(e) => setCard({ ...card, fail: e.target.checked })} /> Simulate a failed payment (demo)
                  </label>
                )}
                {user && <p className="text-xs text-ink-mute">Manage cards in <Link className="font-semibold text-pine-700 hover:underline" to="/account/payments">Saved cards</Link>.</p>}
              </div>
            )}
            {method === 'cod' && <p className="rounded-lg bg-paper p-3 text-sm text-ink-soft">Pay in cash when your parcel arrives. Keep the exact amount ready.</p>}
          </section>
        </div>

        <aside className="panel h-fit space-y-4 p-5 lg:sticky lg:top-40" aria-label="Order summary">
          <h2 className="text-xl font-bold">Order summary</h2>
          {groups.map((g, gi) => (
            <div key={gi}>
              <p className="mb-1 text-xs font-bold uppercase tracking-wide text-ink-mute">Sold by {g.name}</p>
              <ul className="space-y-1.5 text-sm">
                {g.lines.map((i) => (
                  <li key={i.product._id} className="flex justify-between gap-3"><span className="truncate">{i.quantity} x {i.product.name}</span><span>{formatCurrency(i.product.price * i.quantity)}</span></li>
                ))}
              </ul>
            </div>
          ))}
          {groups.length > 1 && <p className="rounded bg-pine-50 p-2 text-xs text-pine-700">Your items come from {groups.length} sellers, so you will get {groups.length} parcels with a tracking ID each.</p>}
          <dl className="space-y-2 border-t border-line pt-3 text-sm">
            <div className="flex justify-between"><dt className="text-ink-soft">Subtotal</dt><dd>{formatCurrency(subtotal)}</dd></div>
            {discount > 0 && <div className="flex justify-between text-pine-700"><dt>Discount ({couponCode})</dt><dd>-{formatCurrency(discount)}</dd></div>}
            <div className="flex justify-between"><dt className="text-ink-soft">Delivery{groups.length > 1 ? ' (per parcel)' : ''}</dt><dd>{shipping ? `${formatCurrency(SHIPPING_FEE)} each` : 'Free'}</dd></div>
            <div className="flex justify-between border-t border-line pt-3 font-display text-xl font-extrabold"><dt>Total</dt><dd>{formatCurrency(total)}</dd></div>
          </dl>
          <p className="text-xs text-ink-mute">Final delivery charges are calculated per seller parcel when you place the order.</p>
          <button className="btn-accent w-full" disabled={busy}>{busy ? 'Processing...' : 'Place your order'}</button>
          <Link to="/cart" className="block text-center text-sm font-semibold text-pine-700 hover:underline">Back to cart</Link>
        </aside>
      </form>
    </div>
  );
}
