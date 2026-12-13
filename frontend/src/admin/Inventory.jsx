import { useMemo, useState } from 'react';
import { AlertTriangle, Plus, SlidersHorizontal } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import useFetch from '../hooks/useFetch';
import { adjustInventory, createWarehouse, getExpiring, getInventory, getInventoryLogs, getLowStock, getMovementReport, getPredictions, getWarehouses } from '../services/adminService';
import { getErrorMessage } from '../services/api';
import { formatCurrency, formatDate } from '../utils/format';
import { Field, PageHeader, Tabs, TableWrap } from './ui';

const TABS = [
  { key: 'stock', label: 'Stock levels' },
  { key: 'low', label: 'Low stock' },
  { key: 'predict', label: 'Predictions' },
  { key: 'logs', label: 'Inventory history' },
  { key: 'movement', label: 'Movement report' },
  { key: 'expiry', label: 'Expiry tracking' },
  { key: 'wh', label: 'Warehouses' },
];

function StockTab() {
  const { data, loading, reload } = useFetch(getInventory, []);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('');
  const [adj, setAdj] = useState(null);
  const [busy, setBusy] = useState(false);
  const rows = useMemo(() => (data || []).filter((p) => (!filter || p.status === filter) && `${p.name} ${p.sku}`.toLowerCase().includes(q.toLowerCase())), [data, q, filter]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await adjustInventory({ product: adj.product._id, quantity: Number(adj.quantity), reason: adj.reason });
      toast.success('Stock adjusted');
      setAdj(null);
      reload();
    } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(false); }
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        <input aria-label="Search stock" className="input w-60" placeholder="Search name or SKU" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Filter by stock status" className="input w-auto" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">All stock levels</option><option value="ok">In stock</option><option value="low">Low stock</option><option value="out">Out of stock</option>
        </select>
      </div>
      {loading ? <Loader /> : !rows.length ? <EmptyState title="No products match" /> : (
        <TableWrap>
          <table className="tbl">
            <thead><tr><th>Product</th><th>SKU</th><th>Warehouse</th><th className="text-right">Stock</th><th className="text-right">Min level</th><th>Status</th><th><span className="sr-only">Adjust</span></th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p._id}>
                  <td className="font-semibold">{p.name}</td>
                  <td className="font-mono text-xs">{p.sku}</td>
                  <td>{p.warehouse?.name || '-'}</td>
                  <td className="text-right font-display text-lg font-extrabold">{p.stock}</td>
                  <td className="text-right">{p.lowStockThreshold}</td>
                  <td><StatusBadge status={p.status}>{{ ok: 'In stock', low: 'Low stock', out: 'Out of stock' }[p.status]}</StatusBadge></td>
                  <td className="text-right"><button className="btn-outline btn-sm" onClick={() => setAdj({ product: p, quantity: '', reason: '' })}><SlidersHorizontal size={14} /> Adjust</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
      <Modal open={!!adj} onClose={() => setAdj(null)} title="Adjust stock" size="sm"
        footer={<><button className="btn-outline" onClick={() => setAdj(null)}>Cancel</button><button className="btn-primary" form="adj-form" disabled={busy}>Apply</button></>}>
        {adj && (
          <form id="adj-form" onSubmit={submit} className="space-y-4">
            <p className="text-sm"><span className="font-semibold">{adj.product.name}</span> currently has <span className="font-bold">{adj.product.stock}</span> units.</p>
            <Field label="Change (use a negative number to remove stock)" id="adj-q"><input id="adj-q" type="number" step="1" required className="input" value={adj.quantity} onChange={(e) => setAdj({ ...adj, quantity: e.target.value })} placeholder="e.g. 25 or -3" /></Field>
            <Field label="Reason" id="adj-r"><input id="adj-r" required className="input" value={adj.reason} onChange={(e) => setAdj({ ...adj, reason: e.target.value })} placeholder="Damaged goods, stock count, return..." /></Field>
          </form>
        )}
      </Modal>
    </>
  );
}

function LowStockTab() {
  const { data, loading } = useFetch(getLowStock, []);
  if (loading) return <Loader />;
  if (!data?.length) return <EmptyState title="All stocked up" message="No product is at or below its minimum level." />;
  return (
    <>
      <p className="mb-3 flex items-center gap-2 text-sm text-ink-soft"><AlertTriangle size={16} className="text-amber-600" /> {data.length} product(s) need restocking. Suggested quantities refill to 3x the minimum level.</p>
      <TableWrap>
        <table className="tbl">
          <thead><tr><th>Product</th><th className="text-right">In stock</th><th className="text-right">Minimum</th><th className="text-right">Suggested reorder</th><th>Status</th></tr></thead>
          <tbody>{data.map((r) => (
            <tr key={r.product._id}>
              <td className="font-semibold">{r.product.name}</td><td className="text-right">{r.stock}</td><td className="text-right">{r.threshold}</td>
              <td className="text-right font-bold text-pine-700">{r.suggestedReorderQty}</td>
              <td><StatusBadge status={r.stock <= 0 ? 'out' : 'low'}>{r.stock <= 0 ? 'Out of stock' : 'Low stock'}</StatusBadge></td>
            </tr>))}
          </tbody>
        </table>
      </TableWrap>
    </>
  );
}

function PredictionsTab() {
  const { data, loading } = useFetch(getPredictions, []);
  if (loading) return <Loader />;
  if (!data?.length) return <EmptyState title="Not enough data" />;
  return (
    <>
      <p className="mb-3 text-sm text-ink-soft">Forecast from the last 30 days of sales. Reorder suggestion = expected 30-day demand + minimum level - current stock.</p>
      <TableWrap>
        <table className="tbl">
          <thead><tr><th>Product</th><th className="text-right">Stock</th><th className="text-right">Avg/day</th><th className="text-right">Days left</th><th className="text-right">30-day demand</th><th className="text-right">Reorder</th><th>Trend</th></tr></thead>
          <tbody>{data.map((r) => (
            <tr key={r.product._id}>
              <td className="font-semibold">{r.product.name}</td><td className="text-right">{r.product.stock}</td><td className="text-right">{r.avgDailySales}</td>
              <td className={`text-right ${r.daysOfStockLeft !== null && r.daysOfStockLeft < 7 ? 'font-bold text-brick-600' : ''}`}>{r.daysOfStockLeft === null ? '-' : r.daysOfStockLeft}</td>
              <td className="text-right">{r.predictedDemand30d}</td>
              <td className="text-right font-bold">{r.reorderSuggestion > 0 ? <span className="text-pine-700">+{r.reorderSuggestion}</span> : 0}</td>
              <td>{r.fastSelling ? <span className="chip bg-marigold-100 text-amber-900">Fast selling</span> : <span className="text-ink-mute">-</span>}</td>
            </tr>))}
          </tbody>
        </table>
      </TableWrap>
    </>
  );
}

function LogsTab() {
  const [f, setF] = useState({ type: '', product: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const products = useFetch(getInventory, [], { silent: true });
  const params = Object.fromEntries(Object.entries({ ...f, page, limit: 20 }).filter(([, v]) => v));
  const { data, loading } = useFetch(() => getInventoryLogs(params), [JSON.stringify(params)]);
  const set = (k) => (e) => { setPage(1); setF({ ...f, [k]: e.target.value }); };
  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        <select aria-label="Product" className="input w-56" value={f.product} onChange={set('product')}><option value="">All products</option>{(products.data || []).map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}</select>
        <select aria-label="Type" className="input w-auto" value={f.type} onChange={set('type')}><option value="">All types</option><option value="in">Stock in</option><option value="out">Stock out</option><option value="adjustment">Adjustment</option></select>
        <input aria-label="From date" type="date" className="input w-auto" value={f.from} onChange={set('from')} />
        <input aria-label="To date" type="date" className="input w-auto" value={f.to} onChange={set('to')} />
      </div>
      {loading ? <Loader /> : !data?.logs?.length ? <EmptyState title="No stock movements" /> : (
        <>
          <TableWrap>
            <table className="tbl">
              <thead><tr><th>Date</th><th>Product</th><th>Type</th><th className="text-right">Change</th><th className="text-right">Balance</th><th>Reason</th><th>By</th></tr></thead>
              <tbody>{data.logs.map((l) => (
                <tr key={l._id}>
                  <td className="whitespace-nowrap">{formatDate(l.createdAt, true)}</td><td className="font-semibold">{l.product?.name || 'Deleted product'}</td>
                  <td><StatusBadge status={l.type === 'in' ? 'ok' : l.type === 'out' ? 'low' : 'confirmed'}>{l.type}</StatusBadge></td>
                  <td className={`text-right font-bold ${l.quantity > 0 ? 'text-pine-700' : 'text-brick-600'}`}>{l.quantity > 0 ? `+${l.quantity}` : l.quantity}</td>
                  <td className="text-right">{l.balanceAfter ?? '-'}</td><td className="capitalize">{(l.reason || '').replace(/_/g, ' ')}</td><td>{l.user?.name || '-'}</td>
                </tr>))}
              </tbody>
            </table>
          </TableWrap>
          <Pagination page={data.page} pages={data.pages} onChange={setPage} />
        </>
      )}
    </>
  );
}

function MovementTab() {
  const [range, setRange] = useState({ from: '', to: '' });
  const params = Object.fromEntries(Object.entries(range).filter(([, v]) => v));
  const { data, loading } = useFetch(() => getMovementReport(params), [JSON.stringify(params)]);
  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        <input aria-label="From date" type="date" className="input w-auto" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} />
        <input aria-label="To date" type="date" className="input w-auto" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} />
      </div>
      {loading ? <Loader /> : !data?.length ? <EmptyState title="No movements in this range" /> : (
        <TableWrap>
          <table className="tbl">
            <thead><tr><th>Product</th><th>SKU</th><th className="text-right">Total in</th><th className="text-right">Total out</th><th className="text-right">Net</th><th className="text-right">Current stock</th></tr></thead>
            <tbody>{data.map((r) => (
              <tr key={r.product._id}><td className="font-semibold">{r.product.name}</td><td className="font-mono text-xs">{r.product.sku}</td>
                <td className="text-right text-pine-700">+{r.totalIn}</td><td className="text-right text-brick-600">-{r.totalOut}</td>
                <td className="text-right font-bold">{r.totalIn - r.totalOut}</td><td className="text-right">{r.product.stock}</td></tr>))}
            </tbody>
          </table>
        </TableWrap>
      )}
    </>
  );
}

function ExpiryTab() {
  const [days, setDays] = useState(30);
  const { data, loading } = useFetch(() => getExpiring(days), [days]);
  return (
    <>
      <div className="mb-4 flex items-center gap-2 text-sm">
        <label htmlFor="exp-days">Expiring within</label>
        <select id="exp-days" className="input w-auto" value={days} onChange={(e) => setDays(Number(e.target.value))}>{[7, 14, 30, 60, 90].map((d) => <option key={d} value={d}>{d} days</option>)}</select>
      </div>
      {loading ? <Loader /> : !data?.length ? <EmptyState title="Nothing is about to expire" message="Only products with an expiry date are tracked." /> : (
        <TableWrap>
          <table className="tbl">
            <thead><tr><th>Product</th><th className="text-right">Units</th><th>Expires</th><th>In</th></tr></thead>
            <tbody>{data.map((p) => {
              const left = Math.ceil((new Date(p.expiryDate) - Date.now()) / 86400000);
              return (<tr key={p._id}><td className="font-semibold">{p.name}</td><td className="text-right">{p.stock}</td><td>{formatDate(p.expiryDate)}</td>
                <td><StatusBadge status={left < 0 ? 'out' : left <= 7 ? 'low' : 'ok'}>{left < 0 ? `Expired ${-left}d ago` : `${left} days`}</StatusBadge></td></tr>);
            })}</tbody>
          </table>
        </TableWrap>
      )}
    </>
  );
}

function WarehousesTab() {
  const { data, loading, reload } = useFetch(getWarehouses, []);
  const [form, setForm] = useState(null);
  const save = async (e) => {
    e.preventDefault();
    try { await createWarehouse({ ...form, capacity: Number(form.capacity) || 0 }); toast.success('Warehouse added'); setForm(null); reload(); } catch (err) { toast.error(getErrorMessage(err)); }
  };
  return (
    <>
      <div className="mb-4"><button className="btn-primary" onClick={() => setForm({ name: '', location: '', capacity: '' })}><Plus size={16} /> Add warehouse</button></div>
      {loading ? <Loader /> : !data?.length ? <EmptyState title="No warehouses" /> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((w) => {
            const pct = w.capacity ? Math.min(100, Math.round((w.units / w.capacity) * 100)) : 0;
            return (
              <div key={w._id} className="panel p-5">
                <h3 className="text-xl font-bold">{w.name}</h3><p className="text-sm text-ink-mute">{w.location || 'No location'}</p>
                <p className="mt-3 text-sm">{w.units} units · {w.products} products</p>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Capacity used"><div className="h-full bg-pine-600" style={{ width: `${pct}%` }} /></div>
                <p className="mt-1 text-xs text-ink-mute">{w.capacity ? `${pct}% of ${w.capacity} capacity` : 'Capacity not set'}</p>
              </div>
            );
          })}
        </div>
      )}
      <Modal open={!!form} onClose={() => setForm(null)} title="New warehouse" size="sm" footer={<><button className="btn-outline" onClick={() => setForm(null)}>Cancel</button><button className="btn-primary" form="wh-form">Save</button></>}>
        {form && (
          <form id="wh-form" onSubmit={save} className="space-y-4">
            <Field label="Name" id="w-n"><input id="w-n" required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Location" id="w-l"><input id="w-l" className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></Field>
            <Field label="Capacity (units)" id="w-c"><input id="w-c" type="number" min="0" className="input" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} /></Field>
          </form>
        )}
      </Modal>
    </>
  );
}

export default function Inventory() {
  const [tab, setTab] = useState('stock');
  return (
    <div>
      <PageHeader title="Inventory" subtitle="Real-time stock, alerts, forecasts and a full audit trail." />
      <Tabs tabs={TABS} value={tab} onChange={setTab} />
      {tab === 'stock' && <StockTab />}
      {tab === 'low' && <LowStockTab />}
      {tab === 'predict' && <PredictionsTab />}
      {tab === 'logs' && <LogsTab />}
      {tab === 'movement' && <MovementTab />}
      {tab === 'expiry' && <ExpiryTab />}
      {tab === 'wh' && <WarehousesTab />}
    </div>
  );
}
