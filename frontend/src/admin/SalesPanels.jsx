import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import useFetch from '../hooks/useFetch';
import { getSales, getProfitable, getSlowMoving, getComparison } from '../services/adminService';
import { formatCurrency } from '../utils/format';
import { CHART, TableWrap } from './ui';

export function SalesChart() {
  const [period, setPeriod] = useState('daily');
  const { data, loading } = useFetch(() => getSales(period), [period]);
  return (
    <section className="panel p-5" aria-label="Sales trend">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold">Sales trend</h2>
        <div role="group" aria-label="Period" className="flex rounded-lg border border-line bg-white p-0.5">
          {['daily', 'weekly', 'monthly'].map((p) => (
            <button key={p} onClick={() => setPeriod(p)} aria-pressed={period === p} className={`rounded-md px-3 py-1 text-xs font-semibold capitalize ${period === p ? 'bg-ink text-paper' : 'text-ink-soft'}`}>{p}</button>
          ))}
        </div>
      </div>
      {loading ? <Loader small /> : !data?.length ? <EmptyState title="No sales in this period" /> : (
        <div className="h-72" role="img" aria-label={`${period} revenue line chart`}>
          <ResponsiveContainer>
            <LineChart data={data} margin={{ left: 0, right: 12, top: 8 }}>
              <CartesianGrid stroke={CHART.line} strokeDasharray="3 3" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v}`} width={56} />
              <Tooltip formatter={(v, n) => (n === 'revenue' ? formatCurrency(v) : v)} />
              <Line type="monotone" dataKey="revenue" stroke={CHART.pine} strokeWidth={2.5} dot={false} name="revenue" />
              <Line type="monotone" dataKey="orders" stroke={CHART.gold} strokeWidth={2} dot={false} name="orders" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

export function MonthlyBars({ data = [] }) {
  if (!data.length) return <EmptyState title="No monthly data yet" />;
  return (
    <div className="h-72" role="img" aria-label="Monthly sales bar chart">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ left: 0, right: 12, top: 8 }}>
          <CartesianGrid stroke={CHART.line} strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v}`} width={56} />
          <Tooltip formatter={(v) => formatCurrency(v)} />
          <Bar dataKey="revenue" fill={CHART.pine} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Comparison() {
  const { data, loading } = useFetch(getComparison, [], { silent: true });
  if (loading || !data) return <div className="panel p-5"><Loader small /></div>;
  const up = data.changePercent >= 0;
  return (
    <section className="panel p-5" aria-label="Revenue comparison">
      <h2 className="text-xl font-bold">Revenue: this month vs last</h2>
      <div className="mt-3 flex flex-wrap items-end gap-6">
        <div><p className="text-sm text-ink-mute">This month</p><p className="font-display text-3xl font-extrabold">{formatCurrency(data.currentMonth)}</p></div>
        <div><p className="text-sm text-ink-mute">Last month</p><p className="font-display text-2xl font-bold text-ink-soft">{formatCurrency(data.previousMonth)}</p></div>
        <span className={`chip ${up ? 'bg-pine-100 text-pine-800' : 'bg-brick-100 text-brick-600'}`}>{up ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />} {Math.abs(data.changePercent)}%</span>
      </div>
    </section>
  );
}

export function Profitable() {
  const { data, loading } = useFetch(getProfitable, [], { silent: true });
  return (
    <section aria-label="Most profitable products">
      <h2 className="mb-3 text-xl font-bold">Most profitable products</h2>
      {loading ? <Loader small /> : !data?.length ? <EmptyState title="No data yet" /> : (
        <TableWrap>
          <table className="tbl"><thead><tr><th>Product</th><th className="text-right">Sold</th><th className="text-right">Revenue</th><th className="text-right">Profit</th></tr></thead>
            <tbody>{data.map((r) => <tr key={r.name}><td className="font-semibold">{r.name}</td><td className="text-right">{r.sold}</td><td className="text-right">{formatCurrency(r.revenue)}</td><td className="text-right font-semibold text-pine-700">{formatCurrency(r.profit)}</td></tr>)}</tbody>
          </table>
        </TableWrap>
      )}
    </section>
  );
}

export function SlowMoving() {
  const { data, loading } = useFetch(getSlowMoving, [], { silent: true });
  return (
    <section aria-label="Slow-moving products">
      <h2 className="mb-3 text-xl font-bold">Slow-moving products (last 30 days)</h2>
      {loading ? <Loader small /> : !data?.length ? <EmptyState title="No slow movers" /> : (
        <TableWrap>
          <table className="tbl"><thead><tr><th>Product</th><th className="text-right">In stock</th><th className="text-right">Sold (30d)</th></tr></thead>
            <tbody>{data.map((r) => <tr key={r.name}><td className="font-semibold">{r.name}</td><td className="text-right">{r.stock}</td><td className="text-right">{r.sold30d}</td></tr>)}</tbody>
          </table>
        </TableWrap>
      )}
    </section>
  );
}
