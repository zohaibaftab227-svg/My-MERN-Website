import { Clock, DollarSign, Package, ShoppingBag, Users } from 'lucide-react';
import Loader from '../components/Loader';
import useFetch from '../hooks/useFetch';
import { getDashboard } from '../services/adminService';
import { formatCurrency } from '../utils/format';
import { KpiCard, PageHeader } from './ui';
import { Comparison, MonthlyBars, SalesChart } from './SalesPanels';

export default function Dashboard() {
  const { data, loading } = useFetch(getDashboard, []);
  if (loading && !data) return <Loader />;
  const d = data || {};
  return (
    <div>
      <PageHeader title="Dashboard" subtitle="How the business is doing right now." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard label="Total revenue" value={formatCurrency(d.totalRevenue)} icon={DollarSign} tone="pine" />
        <KpiCard label="Total orders" value={d.totalOrders ?? 0} icon={ShoppingBag} tone="ink" />
        <KpiCard label="Products" value={d.totalProducts ?? 0} icon={Package} tone="gold" />
        <KpiCard label="Customers" value={d.totalCustomers ?? 0} icon={Users} tone="pine" />
        <KpiCard label="Pending orders" value={d.pendingOrders ?? 0} icon={Clock} tone="brick" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <section className="panel p-5" aria-label="Monthly sales">
          <h2 className="mb-4 text-xl font-bold">Monthly sales</h2>
          <MonthlyBars data={d.monthlySales} />
        </section>
        <section className="panel p-5" aria-label="Best selling products">
          <h2 className="mb-3 text-xl font-bold">Best sellers</h2>
          <ol className="space-y-3">
            {(d.bestSelling || []).map((b, i) => (
              <li key={b.product || b.name} className="flex items-center gap-3">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-marigold-100 text-sm font-bold">{i + 1}</span>
                <div className="min-w-0 flex-1"><p className="truncate font-semibold">{b.name}</p><p className="text-xs text-ink-mute">{b.sold} sold</p></div>
                <span className="text-sm font-semibold">{formatCurrency(b.revenue)}</span>
              </li>
            ))}
            {!d.bestSelling?.length && <li className="text-sm text-ink-mute">No sales yet.</li>}
          </ol>
        </section>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <SalesChart />
        <Comparison />
      </div>
    </div>
  );
}
