import { useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import useFetch from '../hooks/useFetch';
import { sellerCancelOrder, sellerOrderStatus, sellerOrders } from '../services/sellerService';
import { getErrorMessage } from '../services/api';
import { formatCurrency, formatDate } from '../utils/format';
import { PageHeader, TableWrap } from '../admin/ui';

const NEXT = { pending: 'confirmed', confirmed: 'processing', processing: 'shipped', shipped: 'delivered' };
const LABEL = { confirmed: 'Confirm', processing: 'Start processing', shipped: 'Mark shipped', delivered: 'Mark delivered' };

export default function SellerOrders() {
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const { data, loading, reload } = useFetch(() => sellerOrders({ status: status || undefined, search: search || undefined, page }), [status, search, page]);
  const [ship, setShip] = useState(null);
  const [busy, setBusy] = useState(false);
  const orders = data?.orders || [];

  const move = async (o, to, extra = {}) => {
    setBusy(true);
    try { await sellerOrderStatus(o._id, { status: to, ...extra }); toast.success(`Order ${to}`); setShip(null); reload(); } catch (e) { toast.error(getErrorMessage(e)); } finally { setBusy(false); }
  };
  const cancel = async (o) => {
    if (!window.confirm('Cancel this order? Stock returns to inventory and any payment is reversed.')) return;
    try { await sellerCancelOrder(o._id); toast.success('Order cancelled'); reload(); } catch (e) { toast.error(getErrorMessage(e)); }
  };

  return (
    <div>
      <PageHeader title="Orders" subtitle="Orders for your products, each with its own tracking ID" />
      <div className="mb-4 flex flex-wrap gap-3">
        <label className="sr-only" htmlFor="so-s">Tracking ID</label>
        <input id="so-s" className="input max-w-xs" placeholder="Search tracking ID" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <label className="sr-only" htmlFor="so-st">Status</label>
        <select id="so-st" className="input max-w-[12rem]" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>{['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {loading && !data ? <Loader /> : !orders.length ? <EmptyState title="No orders found" /> : (
        <TableWrap>
          <table className="tbl"><thead><tr><th>Tracking ID</th><th>Customer / ship to</th><th>Items</th><th>Payment</th><th>Status</th><th className="text-right">Total</th><th className="text-right">Your earning</th><th>Action</th></tr></thead>
            <tbody>{orders.map((o) => (
              <tr key={o._id}>
                <td><span className="font-mono font-semibold">{o.trackingId}</span><span className="block text-xs text-ink-mute">{formatDate(o.createdAt)}</span></td>
                <td>{o.user?.name || o.shippingAddress?.fullName || 'Guest customer'}<span className="block text-xs text-ink-mute">{o.shippingAddress?.address}, {o.shippingAddress?.city} · {o.shippingAddress?.phone}</span></td>
                <td className="text-xs">{o.items.map((i) => <span key={i._id || i.name} className="block">{i.quantity} x {i.name}</span>)}</td>
                <td><span className="text-xs uppercase">{o.paymentMethod}</span><br /><StatusBadge status={o.paymentStatus} /></td>
                <td><StatusBadge status={o.status} /></td>
                <td className="text-right">{formatCurrency(o.totalPrice)}</td><td className="text-right">{formatCurrency(o.sellerEarning)}</td>
                <td className="whitespace-nowrap">
                  {NEXT[o.status] && <button className="btn-primary btn-sm" disabled={busy} onClick={() => (NEXT[o.status] === 'shipped' ? setShip({ order: o, courier: '', trackingNumber: '' }) : move(o, NEXT[o.status]))}>{LABEL[NEXT[o.status]]}</button>}
                  {['pending', 'confirmed', 'processing'].includes(o.status) && <button className="btn-ghost btn-sm text-brick-600" onClick={() => cancel(o)}>Cancel</button>}
                </td>
              </tr>))}</tbody></table>
        </TableWrap>
      )}
      <Pagination page={data?.page || 1} pages={data?.pages || 1} onChange={setPage} />
      <Modal open={!!ship} onClose={() => setShip(null)} title="Ship this order">
        {ship && (
          <form onSubmit={(e) => { e.preventDefault(); move(ship.order, 'shipped', { courier: ship.courier, trackingNumber: ship.trackingNumber }); }} className="space-y-4">
            <div><label className="label" htmlFor="sh-c">Courier (e.g. TCS, Leopards, M&P)</label><input id="sh-c" className="input" value={ship.courier} onChange={(e) => setShip({ ...ship, courier: e.target.value })} /></div>
            <div><label className="label" htmlFor="sh-n">Courier tracking number</label><input id="sh-n" className="input" value={ship.trackingNumber} onChange={(e) => setShip({ ...ship, trackingNumber: e.target.value })} /></div>
            <div className="flex justify-end gap-2"><button type="button" className="btn-outline" onClick={() => setShip(null)}>Cancel</button><button className="btn-primary" disabled={busy}>Mark shipped</button></div>
          </form>
        )}
      </Modal>
    </div>
  );
}
