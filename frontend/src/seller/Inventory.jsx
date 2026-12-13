import { useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import Loader from '../components/Loader';
import useFetch from '../hooks/useFetch';
import { sellerAdjustStock, sellerLogs, sellerLowStock, sellerPredictions, sellerProducts } from '../services/sellerService';
import { getErrorMessage } from '../services/api';
import { formatDate } from '../utils/format';
import { Field, PageHeader, Tabs, TableWrap } from '../admin/ui';

export default function SellerInventory() {
  const [tab, setTab] = useState('stock');
  const stock = useFetch(sellerProducts, []);
  const low = useFetch(sellerLowStock, [], { silent: true });
  const logs = useFetch(() => sellerLogs({ limit: 50 }), [], { silent: true });
  const pred = useFetch(sellerPredictions, [], { silent: true });
  const [adj, setAdj] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { await sellerAdjustStock({ product: adj.p._id, quantity: Number(adj.quantity), reason: adj.reason }); toast.success('Stock updated'); setAdj(null); stock.reload(); low.reload(); logs.reload(); } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(false); }
  };
  const predList = Array.isArray(pred.data) ? pred.data : pred.data?.predictions || [];

  return (
    <div>
      <PageHeader title="Inventory" subtitle="Stock levels, restock alerts and demand forecast for your products" />
      <Tabs value={tab} onChange={setTab} tabs={[{ key: 'stock', label: 'Stock levels' }, { key: 'low', label: `Low stock (${low.data?.length || 0})` }, { key: 'forecast', label: 'Forecast' }, { key: 'logs', label: 'History' }]} />
      {tab === 'stock' && (stock.loading ? <Loader /> : (
        <TableWrap><table className="tbl"><thead><tr><th>Product</th><th className="text-right">In stock</th><th>Status</th><th /></tr></thead>
          <tbody>{(stock.data || []).map((p) => <tr key={p._id}><td className="font-semibold">{p.name}</td><td className="text-right">{p.stock}</td><td><StatusBadge status={p.status === 'out' ? 'failed' : p.status === 'low' ? 'low' : 'ok'}>{p.status === 'out' ? 'Out' : p.status === 'low' ? 'Low' : 'OK'}</StatusBadge></td><td className="text-right"><button className="btn-outline btn-sm" onClick={() => setAdj({ p, quantity: '', reason: '' })}>Adjust</button></td></tr>)}</tbody></table></TableWrap>
      ))}
      {tab === 'low' && (
        <TableWrap><table className="tbl"><thead><tr><th>Product</th><th className="text-right">Stock</th><th className="text-right">Alert level</th><th className="text-right">Suggested restock</th></tr></thead>
          <tbody>{(low.data || []).map((r) => <tr key={r.product._id}><td className="font-semibold">{r.product.name}</td><td className="text-right">{r.stock}</td><td className="text-right">{r.threshold}</td><td className="text-right">{r.suggestedReorderQty}</td></tr>)}{!low.data?.length && <tr><td colSpan={4} className="text-center text-ink-mute">All products are well stocked.</td></tr>}</tbody></table></TableWrap>
      )}
      {tab === 'forecast' && (
        <TableWrap><table className="tbl"><thead><tr><th>Product</th><th className="text-right">Stock</th><th className="text-right">Avg daily sales</th><th className="text-right">Days left</th><th className="text-right">30-day demand</th><th className="text-right">Reorder</th></tr></thead>
          <tbody>{predList.map((r) => <tr key={r.product._id}><td className="font-semibold">{r.product.name}</td><td className="text-right">{r.product.stock}</td><td className="text-right">{r.avgDailySales}</td><td className="text-right">{r.daysOfStockLeft ?? '-'}</td><td className="text-right">{r.predictedDemand30d}</td><td className="text-right">{r.reorderSuggestion}</td></tr>)}{!predList.length && <tr><td colSpan={6} className="text-center text-ink-mute">Not enough sales data yet.</td></tr>}</tbody></table></TableWrap>
      )}
      {tab === 'logs' && (
        <TableWrap><table className="tbl"><thead><tr><th>Date</th><th>Product</th><th>Type</th><th className="text-right">Change</th><th>Reason</th></tr></thead>
          <tbody>{(logs.data?.logs || []).map((l) => <tr key={l._id}><td>{formatDate(l.createdAt, true)}</td><td>{l.product?.name}</td><td className="capitalize">{l.type}</td><td className="text-right font-semibold">{l.quantity > 0 ? `+${l.quantity}` : l.quantity}</td><td className="text-xs text-ink-soft">{l.reason}</td></tr>)}</tbody></table></TableWrap>
      )}
      <Modal open={!!adj} onClose={() => setAdj(null)} title={adj ? `Adjust stock: ${adj.p.name}` : ''}>
        {adj && (
          <form onSubmit={submit} className="space-y-4">
            <Field label="Quantity (use a minus to remove, e.g. -3)" id="a-q"><input id="a-q" type="number" step="1" required className="input" value={adj.quantity} onChange={(e) => setAdj({ ...adj, quantity: e.target.value })} /></Field>
            <Field label="Reason" id="a-r"><input id="a-r" required className="input" placeholder="New stock arrived, damaged, ..." value={adj.reason} onChange={(e) => setAdj({ ...adj, reason: e.target.value })} /></Field>
            <div className="flex justify-end gap-2"><button type="button" className="btn-outline" onClick={() => setAdj(null)}>Cancel</button><button className="btn-primary" disabled={busy}>Save</button></div>
          </form>
        )}
      </Modal>
    </div>
  );
}
