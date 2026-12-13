import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { CheckCircle2, Copy, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';
import CardForm, { emptyCard, expiryOk, luhnOk } from '../components/CardForm';
import { verifyGuestPayment } from '../services/orderService';
import { getErrorMessage } from '../services/api';
import { formatCurrency, storeNameOf } from '../utils/format';

const GUEST_ORDER_KEY = 'apnamart_guest_order';

const readOrderState = (state) => {
  if (state?.orders?.length) return state;
  try {
    const stored = JSON.parse(sessionStorage.getItem(GUEST_ORDER_KEY) || 'null');
    return stored?.orders?.length ? stored : null;
  } catch (error) {
    console.error('Could not restore guest order details from this browser session:', error);
    return null;
  }
};

export default function OrderSuccess() {
  const { state } = useLocation();
  const [orderState, setOrderState] = useState(() => readOrderState(state));
  const [card, setCard] = useState({ ...emptyCard });
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState('');
  if (!orderState?.orders?.length) return <Navigate to="/products" replace />;
  const { orders, paid, method, totalPrice, guest, guestAccessToken, groupId } = orderState;

  const copy = async (id) => {
    try { await navigator.clipboard.writeText(id); setCopied(id); toast.success('Tracking ID copied'); } catch { toast.error('Copy failed'); }
  };

  const retryGuestPayment = async (e) => {
    e.preventDefault();
    if (!luhnOk(card.number)) return toast.error('Card number is not valid');
    if (!expiryOk(card.expiry)) return toast.error('Card expiry is invalid or in the past');
    setBusy(true);
    try {
      await verifyGuestPayment({
        groupId,
        guestAccessToken,
        cardNumber: card.number,
        cardHolder: card.holder,
        expiry: card.expiry,
        simulate: card.fail ? 'fail' : 'success',
      });
      const updated = { ...orderState, paid: true };
      delete updated.guestAccessToken;
      setOrderState(updated);
      try {
        sessionStorage.removeItem(GUEST_ORDER_KEY);
        sessionStorage.setItem(GUEST_ORDER_KEY, JSON.stringify(updated));
      } catch (storageError) {
        console.error('Could not update guest order details in this browser session:', storageError);
        toast('Payment succeeded. Keep the tracking ID above for your records.', { icon: 'ℹ️' });
      }
      toast.success('Payment confirmed');
    } catch (e2) {
      toast.error(getErrorMessage(e2, 'Payment failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container-x max-w-3xl py-10">
      <div className="panel p-6 text-center sm:p-8">
        <CheckCircle2 className="mx-auto text-pine-600" size={48} aria-hidden="true" />
        <h1 className="mt-3 text-3xl font-extrabold">Order placed, thank you!</h1>
        <p className="mt-1 text-ink-soft">
          {method === 'cod' ? 'Please keep cash ready when your parcel arrives.' : paid ? 'Your sandbox payment was successful; no real charge was made.' : 'Sandbox payment is pending. You can retry it below.'}
          {' '}Total {formatCurrency(totalPrice)}.
        </p>
      </div>

      {!paid && guest && guestAccessToken && (
        <form onSubmit={retryGuestPayment} className="panel mt-5 space-y-4 p-5">
          <h2 className="text-xl font-bold">Retry sandbox card payment</h2>
          <CardForm value={card} onChange={setCard} showSave={false} />
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Processing...' : 'Retry payment'}</button>
        </form>
      )}

      <h2 className="mt-8 text-xl font-bold">Your tracking IDs</h2>
      <p className="text-sm text-ink-soft">Use these to follow each parcel, even without signing in.</p>
      <ul className="mt-3 space-y-3">
        {orders.map((o) => (
          <li key={o._id} className="panel flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="text-xs text-ink-mute">Sold by {storeNameOf(o.seller)} · {o.items?.length || 0} item(s) · {formatCurrency(o.totalPrice)}</p>
              <p className="mt-0.5 font-mono text-xl font-bold tracking-wider">{o.trackingId}</p>
            </div>
            <div className="flex gap-2">
              <button className="btn-outline btn-sm" onClick={() => copy(o.trackingId)}><Copy size={14} /> {copied === o.trackingId ? 'Copied' : 'Copy'}</button>
              <Link className="btn-primary btn-sm" to={`/track/${o.trackingId}`}><MapPin size={14} /> Track</Link>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {!guest && <Link to="/orders" className="btn-outline">View my orders</Link>}
        <Link to="/products" className="btn-accent" onClick={() => {
          try { sessionStorage.removeItem(GUEST_ORDER_KEY); }
          catch (error) {
            console.error('Could not clear guest order details from this browser session:', error);
            toast.error('Could not clear saved guest order details from this browser session.');
          }
        }}>Continue shopping</Link>
      </div>
    </div>
  );
}
