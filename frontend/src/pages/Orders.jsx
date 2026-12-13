import { Link } from 'react-router-dom';
import { Package } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';
import useFetch from '../hooks/useFetch';
import { getMyOrders } from '../services/orderService';
import { formatCurrency, formatDate, storeNameOf } from '../utils/format';

export default function Orders() {
  const { data, loading } = useFetch(getMyOrders, []);
  const orders = data || [];
  return (
    <div className="container-x py-10">
      <h1 className="page-title">Your orders</h1>
      <div className="mt-6">
        {loading ? <Loader /> : !orders.length ? (
          <EmptyState icon={Package} title="No orders yet" message="When you place an order it will be tracked here." action={<Link to="/products" className="btn-primary">Shop now</Link>} />
        ) : (
          <ul className="space-y-3">
            {orders.map((o) => (
              <li key={o._id}>
                <Link to={`/orders/${o._id}`} className="panel flex flex-wrap items-center justify-between gap-4 p-4 transition-shadow hover:shadow-lift">
                  <div className="flex items-center gap-3">
                    <div className="flex -space-x-3">
                      {o.items.slice(0, 3).map((i, k) => <img key={k} src={i.image} alt="" className="h-12 w-12 rounded-lg border-2 border-card object-cover" />)}
                    </div>
                    <div>
                      <p className="font-mono font-semibold tracking-wide">{o.trackingId || `#${o._id.slice(-6).toUpperCase()}`}</p>
                      <p className="text-xs text-ink-mute">{formatDate(o.createdAt)} · {o.items.reduce((s, i) => s + i.quantity, 0)} item(s) · Sold by {storeNameOf(o.seller)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <StatusBadge status={o.status} />
                    <span className="font-display text-lg font-extrabold">{formatCurrency(o.totalPrice)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
