import { useState } from 'react';
import { Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import OrderTimeline from '../components/OrderTimeline';
import InvoiceView from '../components/InvoiceView';
import ConfirmDialog from '../components/ConfirmDialog';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import useFetch from '../hooks/useFetch';
import { cancelOrder, getAllOrders, getInvoice, refundOrder, updateOrderStatus } from '../services/orderService';
import { getErrorMessage } from '../services/api';
import { formatCurrency, formatDate } from '../utils/format';
import { PageHeader, TableWrap } from './ui';

const STATUSES = ['', 'pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];
const NEXT = { pending: 'confirmed', confirmed: 'processing', processing: 'shipped', shipped: 'delivered' };

export default function ManageOrders() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const { data, loading, reload } = useFetch(() => getAllOrders({ status: status || undefined, page, limit: 15 }), [status, page]);
  const [sel, setSel] = useState(null);
  const [tracking, setTracking] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null); // 'cancel' | 'refund'
  const [reason, setReason] = useState('');
  const [invoice, setInvoice] = useState(null);

  const act = async (fn, okMsg) => {
    setBusy(true);
    try {
      const updated = await fn();
      toast.success(okMsg);
      setSel((s) => (s ? { ...s, ...updated, user: s.user } : s));
      reload();
    } catch (e) { toast.error(getErrorMessage(e)); } finally { setBusy(false); setConfirm(null); }
  };

  const orders = data?.orders || [];
  const nextStatus = sel && NEXT[sel.status];
  const blockedByPayment = sel && sel.paymentMethod === 'card' && sel.paymentStatus !== 'paid';

  return (
    <div>
      <PageHeader title="Orders" subtitle={`${data?.total ?? 0} orders`} actions={
        <>
          <label htmlFor="of" className="sr-only">Filter by status</label>
          <select id="of" className="input w-auto capitalize" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            {STATUSES.map((s) => <option key={s} value={s}>{s || 'All statuses'}</option>)}
          </select>
        </>
      } />
      {loading ? <Loader /> : !orders.length ? <EmptyState title="No orders found" /> : (
        <>
          <TableWrap>
            <table className="tbl">
              <thead><tr><th>Tracking ID</th><th>Seller</th><th>Customer</th><th>Date</th><th className="text-right">Total</th><th>Payment</th><th>Status</th><th><span className="sr-only">View</span></th></tr></thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o._id}>
                    <td className="font-mono font-semibold">{o.trackingId || `#${o._id.slice(-6).toUpperCase()}`}</td>
                    <td>{o.seller?.sellerProfile?.storeName || o.seller?.name || '-'}</td>
                    <td>{o.user?.name || o.shippingAddress?.fullName || 'Guest'}<p className="text-xs text-ink-mute">{o.user?.email || o.shippingAddress?.email}</p></td>
                    <td>{formatDate(o.createdAt)}</td>
                    <td className="text-right font-semibold">{formatCurrency(o.totalPrice)}</td>
                    <td><StatusBadge status={o.paymentStatus} /></td>
                    <td><StatusBadge status={o.status} /></td>
                    <td className="text-right"><button className="btn-outline btn-sm" onClick={() => { setSel(o); setTracking(o.trackingNumber || ''); setInvoice(null); }}><Eye size={14} /> Manage</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
          <Pagination page={data.page} pages={data.pages} onChange={setPage} />
        </>
      )}

      <Modal open={!!sel} onClose={() => setSel(null)} title={sel ? `Order #${sel._id.slice(-6).toUpperCase()}` : ''} size="lg">
        {sel && (
          <div className="space-y-5">
            <OrderTimeline order={sel} />
            <div className="grid gap-4 text-sm sm:grid-cols-2">
              <div><p className="font-semibold">Customer</p><p>{sel.user?.name || sel.shippingAddress?.fullName || 'Guest'}</p><p className="text-ink-mute">{sel.user?.email || sel.shippingAddress?.email}</p></div>
              <div><p className="font-semibold">Ship to</p><p>{sel.shippingAddress?.fullName}, {sel.shippingAddress?.address}, {sel.shippingAddress?.city}</p><p className="text-ink-mute">{sel.shippingAddress?.phone}</p></div>
            </div>
            <table className="tbl"><thead><tr><th>Item</th><th className="text-right">Qty</th><th className="text-right">Total</th></tr></thead>
              <tbody>{sel.items.map((i, k) => <tr key={k}><td>{i.name}</td><td className="text-right">{i.quantity}</td><td className="text-right">{formatCurrency(i.price * i.quantity)}</td></tr>)}
                <tr><td colSpan={2} className="text-right font-semibold">Total</td><td className="text-right font-extrabold">{formatCurrency(sel.totalPrice)}</td></tr></tbody></table>

            <div className="flex flex-wrap items-end gap-3 border-t border-line pt-4">
              {nextStatus && (
                <>
                  {nextStatus === 'shipped' && (
                    <div><label className="label" htmlFor="trk">Tracking number</label><input id="trk" className="input" value={tracking} onChange={(e) => setTracking(e.target.value)} /></div>
                  )}
                  <button className="btn-primary" disabled={busy || blockedByPayment} onClick={() => act(() => updateOrderStatus(sel._id, { status: nextStatus, trackingNumber: tracking || undefined }), `Order marked ${nextStatus}`)}>Mark as {nextStatus}</button>
                  {blockedByPayment && <span className="text-xs font-semibold text-brick-600">Waiting for card payment</span>}
                </>
              )}
              {['pending', 'confirmed', 'processing'].includes(sel.status) && <button className="btn-danger" onClick={() => setConfirm('cancel')}>Cancel order</button>}
              {sel.paymentStatus === 'paid' && !['cancelled', 'refunded'].includes(sel.status) && <button className="btn-outline" onClick={() => setConfirm('refund')}>Refund</button>}
              <button className="btn-outline" onClick={async () => { try { setInvoice(await getInvoice(sel._id)); } catch (e) { toast.error(getErrorMessage(e)); } }}>View invoice</button>
            </div>
            {invoice && <InvoiceView data={invoice} onClose={() => setInvoice(null)} />}
          </div>
        )}
      </Modal>

      <ConfirmDialog open={confirm === 'cancel'} danger title="Cancel this order?" message="Stock will be released and the customer notified." confirmLabel="Cancel order" loading={busy} onConfirm={() => act(() => cancelOrder(sel._id), 'Order cancelled')} onCancel={() => setConfirm(null)} />
      <Modal open={confirm === 'refund'} onClose={() => setConfirm(null)} title="Refund order" size="sm"
        footer={<><button className="btn-outline" onClick={() => setConfirm(null)}>Back</button><button className="btn-danger" disabled={busy} onClick={() => act(() => refundOrder(sel._id, reason), 'Refund issued')}>Issue refund</button></>}>
        <label className="label" htmlFor="rr">Reason</label>
        <textarea id="rr" rows={3} className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why is this order being refunded?" />
      </Modal>
    </div>
  );
}
