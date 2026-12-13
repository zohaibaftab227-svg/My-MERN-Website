import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PackageSearch, Truck } from 'lucide-react';
import OrderTimeline from '../components/OrderTimeline';
import StatusBadge from '../components/StatusBadge';
import Loader from '../components/Loader';
import { trackOrder } from '../services/orderService';
import { getErrorMessage } from '../services/api';
import { formatDate } from '../utils/format';

export default function Track() {
  const { trackingId } = useParams();
  const navigate = useNavigate();
  const [input, setInput] = useState(trackingId || '');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!trackingId) { setData(null); setError(''); return; }
    setInput(trackingId);
    setLoading(true); setError(''); setData(null);
    trackOrder(trackingId).then(setData).catch((e) => setError(getErrorMessage(e, 'Could not find that order'))).finally(() => setLoading(false));
  }, [trackingId]);

  const submit = (e) => {
    e.preventDefault();
    const id = input.trim().toUpperCase();
    if (id) navigate(`/track/${id}`);
  };

  return (
    <div className="container-x max-w-3xl py-10">
      <h1 className="page-title">Track your order</h1>
      <p className="mt-1 text-ink-soft">Enter the tracking ID you received after checkout (looks like AM-XXXXXXXXXX).</p>
      <form onSubmit={submit} className="mt-5 flex gap-2" role="search">
        <label htmlFor="tid" className="sr-only">Tracking ID</label>
        <input id="tid" className="input font-mono uppercase tracking-wider" placeholder="AM-XXXXXXXXXX" value={input} onChange={(e) => setInput(e.target.value)} />
        <button className="btn-accent shrink-0"><PackageSearch size={16} /> Track</button>
      </form>

      {loading && <Loader />}
      {error && <p role="alert" className="mt-6 rounded-lg bg-brick-100 px-4 py-3 text-sm font-semibold text-brick-600">{error}</p>}

      {data && (
        <div className="mt-8 space-y-5">
          <section className="panel p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs text-ink-mute">Tracking ID</p>
                <p className="font-mono text-2xl font-bold tracking-wider">{data.trackingId}</p>
              </div>
              <StatusBadge status={data.status} />
            </div>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
              <div><dt className="text-ink-mute">Placed</dt><dd className="font-semibold">{formatDate(data.placedAt)}</dd></div>
              <div><dt className="text-ink-mute">Sold by</dt><dd className="font-semibold">{data.soldBy}</dd></div>
              <div><dt className="text-ink-mute">{data.estimatedDelivery ? 'Estimated delivery' : 'Delivering to'}</dt><dd className="font-semibold">{data.estimatedDelivery ? formatDate(data.estimatedDelivery) : data.shipTo || '-'}</dd></div>
            </dl>
            {data.courier && <p className="mt-4 flex items-center gap-2 rounded-lg bg-pine-50 p-3 text-sm text-pine-700"><Truck size={16} /> Shipped with {data.courier}{data.courierTrackingNumber ? `, courier tracking no. ${data.courierTrackingNumber}` : ''}</p>}
          </section>
          <section className="panel p-6" aria-label="Order progress"><OrderTimeline order={data} /></section>
          <section className="panel p-5">
            <h2 className="mb-3 text-lg font-bold">In this parcel</h2>
            <ul className="divide-y divide-line">
              {data.items.map((i, k) => (
                <li key={k} className="flex items-center gap-3 py-2"><img src={i.image} alt="" className="h-12 w-12 rounded object-cover" /><span className="flex-1 text-sm font-semibold">{i.name}</span><span className="text-sm text-ink-soft">x {i.quantity}</span></li>
              ))}
            </ul>
          </section>
          <p className="text-center text-sm text-ink-soft">Have an account? <Link to="/orders" className="font-semibold text-pine-700 hover:underline">See all your orders</Link></p>
        </div>
      )}
    </div>
  );
}
