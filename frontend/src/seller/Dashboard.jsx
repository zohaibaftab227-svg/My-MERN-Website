import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, Banknote, Package, ShoppingBag, TrendingUp, Wallet } from 'lucide-react';
import Loader from '../components/Loader';
import StatusBadge from '../components/StatusBadge';
import useFetch from '../hooks/useFetch';
import { sellerDashboard } from '../services/sellerService';
import { formatCurrency, formatDate } from '../utils/format';
import { KpiCard, PageHeader, TableWrap } from '../admin/ui';

export default function SellerDashboard() {
  const { data: d, loading } = useFetch(sellerDashboard, []);
  if (loading && !d) return <Loader full />;
  if (!d) return null;
  return (
    <div>
      <PageHeader title="Dashboard" subtitle="How your store is doing" actions={<Link to="/seller/products" className="btn-accent btn-sm">Add product</Link>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Sales (after discounts)" value={formatCurrency(d.totalRevenue)} icon={TrendingUp} />
        <KpiCard label="Your earnings" value={formatCurrency(d.totalEarnings)} icon={Banknote} tone="gold" />
        <KpiCard label="Wallet balance" value={formatCurrency(d.walletBalance)} icon={Wallet} tone="ink" />
        <KpiCard label="Orders to process" value={d.pendingOrders} icon={ShoppingBag} />
        <KpiCard label="Total orders" value={d.totalOrders} icon={ShoppingBag} />
        <KpiCard label="Products" value={d.totalProducts} icon={Package} />
        <KpiCard label="Low stock items" value={d.lowStock} icon={AlertTriangle} tone={d.lowStock ? 'brick' : 'pine'} />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <section className="panel p-5">
          <h2 className="mb-3 text-lg font-bold">Monthly sales (PKR)</h2>
          {d.monthlySales.length ? (
            <div className="h-64" role="img" aria-label="Monthly sales bar chart">
              <ResponsiveContainer><BarChart data={d.monthlySales}><CartesianGrid strokeDasharray="3 3" stroke="#D5D9D9" /><XAxis dataKey="month" fontSize={12} /><YAxis fontSize={12} tickFormatter={(v) => `${Math.round(v / 1000)}k`} /><Tooltip formatter={(v) => formatCurrency(v)} /><Bar dataKey="revenue" fill="#007185" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer>
            </div>
          ) : <p className="text-sm text-ink-mute">No sales yet.</p>}
        </section>
        <section className="panel p-5">
          <h2 className="mb-3 text-lg font-bold">Best sellers</h2>
          <ol className="space-y-2 text-sm">
            {d.bestSelling.map((b) => <li key={b.product} className="flex justify-between gap-2"><span className="truncate">{b.name}</span><span className="font-semibold">{b.sold} sold</span></li>)}
            {!d.bestSelling.length && <li className="text-ink-mute">Nothing yet.</li>}
          </ol>
        </section>
      </div>
      <h2 className="mb-3 mt-8 text-lg font-bold">Recent orders</h2>
      <TableWrap>
        <table className="tbl"><thead><tr><th>Tracking ID</th><th>Customer</th><th>Date</th><th>Status</th><th className="text-right">Total</th></tr></thead>
          <tbody>{d.recentOrders.map((o) => <tr key={o._id}><td className="font-mono">{o.trackingId}</td><td>{o.user?.name || o.shippingAddress?.fullName || 'Guest customer'}</td><td>{formatDate(o.createdAt)}</td><td><StatusBadge status={o.status} /></td><td className="text-right">{formatCurrency(o.totalPrice)}</td></tr>)}</tbody></table>
      </TableWrap>
    </div>
  );
}
