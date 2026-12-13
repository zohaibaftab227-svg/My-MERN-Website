import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Printer } from 'lucide-react';
import toast from 'react-hot-toast';
import OrderTimeline from '../components/OrderTimeline';
import StatusBadge from '../components/StatusBadge';
import ConfirmDialog from '../components/ConfirmDialog';
import CardForm, { emptyCard } from '../components/CardForm';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import useFetch from '../hooks/useFetch';
import { getOrder, cancelOrder, verifyPayment, getInvoice } from '../services/orderService';
import { getErrorMessage } from '../services/api';
import { formatCurrency, formatDate, storeNameOf } from '../utils/format';
import { luhnOk, expiryOk } from '../components/CardForm';
import InvoiceView from '../components/InvoiceView';

export default function OrderDetails() {
  const { id } = useParams();
  const { data: order, loading, reload } = useFetch(() => getOrder(id), [id]);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [card, setCard] = useState(emptyCard);
  const [invoice, setInvoice] = useState(null);

  if (loading && !order) return <Loader full />;
  if (!order) return <div className="container-x py-12"><EmptyState title="Order not found" action={<Link to="/orders" className="btn-primary">My orders</Link>} /></div>;

  const canCancel = ['pending', 'confirmed'].includes(order.status);
  const needsPayment = order.paymentMethod === 'card' && ['pending', 'failed'].includes(order.paymentStatus) && order.status === 'pending';

  const doCancel = async () => {
    setBusy(true);
    try { await cancelOrder(order._id); toast.success('Order cancelled'); setConfirm(false); reload(); } catch (e) { toast.error(getErrorMessage(e)); } finally { setBusy(false); }
  };
  const pay = async () => {
    if (!luhnOk(card.number)) return toast.error('Card number is not valid');
    if (!expiryOk(card.expiry)) return toast.error('Card expiry is invalid or in the past');
    setBusy(true);
    try {
      await verifyPayment({ orderId: order._id, cardNumber: card.number, cardHolder: card.holder, expiry: card.expiry, saveCard: card.save, simulate: card.fail ? 'fail' : 'success' });
      toast.success('Payment confirmed');
    } catch (e) { toast.error(getErrorMessage(e)); } finally { setBusy(false); reload(); }
  };
  const openInvoice = async () => {
    try { setInvoice(await getInvoice(order._id)); setTimeout(() => window.print(), 300); } catch (e) { toast.error(getErrorMessage(e)); }
  };

  return (
    <div className="container-x py-10">
      <div className="no-print">
        <Link to="/orders" className="text-sm font-semibold text-pine-700 hover:underline">&larr; All orders</Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="page-title">Order <span className="font-mono">{order.trackingId || `#${order._id.slice(-6).toUpperCase()}`}</span></h1>
          <div className="flex items-center gap-2">
            <StatusBadge status={order.status} /> <StatusBadge status={order.paymentStatus}>{`Payment: ${order.paymentStatus}`}</StatusBadge>
          </div>
        </div>
        <p className="mt-1 text-sm text-ink-soft">Placed on {formatDate(order.createdAt, true)}</p>
        <p className="text-sm text-ink-soft">Sold by <Link className="font-semibold text-pine-700 hover:underline" to={`/store/${order.seller?._id || order.seller}`}>{storeNameOf(order.seller)}</Link>{order.trackingId && <> · <Link className="font-semibold text-pine-700 hover:underline" to={`/track/${order.trackingId}`}>Public tracking page</Link></>}{order.courier ? ` · Courier: ${order.courier}` : ''}{order.trackingNumber ? ` (${order.trackingNumber})` : ''}</p>

        <section className="panel mt-6 p-6" aria-label="Order tracking"><OrderTimeline order={order} /></section>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
          <section className="panel p-5">
            <h2 className="mb-3 text-xl font-bold">Items</h2>
            <ul className="divide-y divide-line">
              {order.items.map((i, k) => (
                <li key={k} className="flex items-center gap-4 py-3">
                  <img src={i.image} alt="" className="h-16 w-16 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1"><Link to={`/products/${i.product}`} className="truncate font-semibold hover:text-pine-700">{i.name}</Link><p className="text-sm text-ink-mute">{i.quantity} x {formatCurrency(i.price)}</p></div>
                  <p className="font-semibold">{formatCurrency(i.price * i.quantity)}</p>
                </li>
              ))}
            </ul>
          </section>
          <aside className="space-y-4">
            <section className="panel space-y-2 p-5 text-sm">
              <h2 className="text-xl font-bold">Summary</h2>
              <div className="flex justify-between"><span className="text-ink-soft">Items</span><span>{formatCurrency(order.itemsPrice)}</span></div>
              {order.discount > 0 && <div className="flex justify-between text-pine-700"><span>Discount {order.couponCode && `(${order.couponCode})`}</span><span>-{formatCurrency(order.discount)}</span></div>}
              <div className="flex justify-between"><span className="text-ink-soft">Shipping</span><span>{order.shippingPrice ? formatCurrency(order.shippingPrice) : 'Free'}</span></div>
              <div className="flex justify-between border-t border-line pt-2 font-display text-xl font-extrabold"><span>Total</span><span>{formatCurrency(order.totalPrice)}</span></div>
              <p className="pt-1 text-xs text-ink-mute">Payment: {order.paymentMethod === 'cod' ? 'cash on delivery' : 'card'}</p>
            </section>
            <section className="panel p-5 text-sm">
              <h2 className="mb-1 text-xl font-bold">Ship to</h2>
              <p className="font-semibold">{order.shippingAddress?.fullName}</p>
              <p className="text-ink-soft">{order.shippingAddress?.address}, {order.shippingAddress?.city} {order.shippingAddress?.postalCode}</p>
              <p className="text-ink-soft">{order.shippingAddress?.country} · {order.shippingAddress?.phone}</p>
            </section>
            {needsPayment && (
              <section className="panel space-y-3 p-5">
                <h2 className="text-xl font-bold">Complete payment</h2>
                <CardForm value={card} onChange={setCard} showSave />
                <button className="btn-primary w-full" onClick={pay} disabled={busy}>{busy ? 'Processing...' : `Pay ${formatCurrency(order.totalPrice)}`}</button>
              </section>
            )}
            <div className="flex flex-wrap gap-2">
              {order.invoiceNumber || order.paymentStatus === 'paid' || order.status !== 'pending' ? <button className="btn-outline" onClick={openInvoice}><Printer size={16} /> Invoice</button> : null}
              {canCancel && <button className="btn-danger" onClick={() => setConfirm(true)}>Cancel order</button>}
            </div>
          </aside>
        </div>
      </div>

      {invoice && <InvoiceView data={invoice} />}
      <ConfirmDialog open={confirm} danger title="Cancel this order?" message="Items will be returned to stock. If you already paid, a refund will be issued." confirmLabel="Cancel order" loading={busy} onConfirm={doCancel} onCancel={() => setConfirm(false)} />
    </div>
  );
}
