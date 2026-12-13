import { useState } from 'react';
import { PackageCheck, Plus, Trash2, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import ConfirmDialog from '../components/ConfirmDialog';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import useFetch from '../hooks/useFetch';
import { cancelPurchaseOrder, createPurchaseOrder, getInventory, getPurchaseOrders, getSuppliers, receivePurchaseOrder } from '../services/adminService';
import { getErrorMessage } from '../services/api';
import { formatCurrency, formatDate } from '../utils/format';
import { Field, PageHeader, TableWrap } from './ui';

const blankItem = { product: '', quantity: 10, unitCost: '' };

export default function PurchaseOrders() {
  const { data, loading, reload } = useFetch(getPurchaseOrders, []);
  const sups = useFetch(getSuppliers, [], { silent: true });
  const prods = useFetch(getInventory, [], { silent: true });
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null); // {type, po}

  const setItem = (i, patch) => setForm({ ...form, items: form.items.map((it, k) => (k === i ? { ...it, ...patch } : it)) });
  const pickProduct = (i, id) => {
    const p = (prods.data || []).find((x) => x._id === id);
    setItem(i, { product: id, unitCost: p?.costPrice ?? '' });
  };
  const total = form ? form.items.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unitCost) || 0), 0) : 0;

  const save = async (e) => {
    e.preventDefault();
    if (!form.items.every((i) => i.product)) return toast.error('Choose a product for every row');
    setBusy(true);
    try {
      await createPurchaseOrder({ supplier: form.supplier, expectedDate: form.expectedDate || undefined, notes: form.notes, items: form.items.map((i) => ({ product: i.product, quantity: Number(i.quantity), unitCost: Number(i.unitCost) })) });
      toast.success('Purchase order created');
      setForm(null);
      reload();
    } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(false); }
  };

  const run = async () => {
    setBusy(true);
    try {
      if (confirm.type === 'receive') { await receivePurchaseOrder(confirm.po._id); toast.success('Stock received and updated'); } else { await cancelPurchaseOrder(confirm.po._id); toast.success('Purchase order cancelled'); }
      reload();
    } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(false); setConfirm(null); }
  };
  const pos = data || [];

  return (
    <div>
      <PageHeader title="Purchase orders" subtitle="Order stock from suppliers and receive it into inventory." actions={<button className="btn-primary" onClick={() => setForm({ supplier: '', expectedDate: '', notes: '', items: [{ ...blankItem }] })}><Plus size={16} /> New purchase order</button>} />
      {loading ? <Loader /> : !pos.length ? <EmptyState title="No purchase orders" /> : (
        <TableWrap>
          <table className="tbl">
            <thead><tr><th>PO</th><th>Supplier</th><th>Items</th><th>Expected</th><th className="text-right">Total</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>{pos.map((p) => (
              <tr key={p._id}>
                <td className="font-mono text-xs">{p.poNumber}</td><td className="font-semibold">{p.supplier?.name}</td>
                <td className="max-w-xs text-xs text-ink-soft">{p.items.map((i) => `${i.quantity} x ${i.product?.name || '?'}`).join(', ')}</td>
                <td>{p.expectedDate ? formatDate(p.expectedDate) : '-'}</td><td className="text-right font-semibold">{formatCurrency(p.totalCost)}</td><td><StatusBadge status={p.status} /></td>
                <td>{p.status === 'ordered' && (
                  <div className="flex justify-end gap-1">
                    <button className="btn-primary btn-sm" onClick={() => setConfirm({ type: 'receive', po: p })}><PackageCheck size={14} /> Receive</button>
                    <button className="btn-ghost btn-sm text-brick-600" onClick={() => setConfirm({ type: 'cancel', po: p })} aria-label={`Cancel ${p.poNumber}`}><XCircle size={14} /></button>
                  </div>)}</td>
              </tr>))}
            </tbody>
          </table>
        </TableWrap>
      )}

      <Modal open={!!form} onClose={() => setForm(null)} title="New purchase order" size="lg" footer={<><button className="btn-outline" onClick={() => setForm(null)}>Cancel</button><button className="btn-primary" form="po-form" disabled={busy}>Create order ({formatCurrency(total)})</button></>}>
        {form && (
          <form id="po-form" onSubmit={save} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Supplier" id="po-s"><select id="po-s" required className="input" value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })}><option value="">Choose supplier</option>{(sups.data || []).filter((s) => s.isActive).map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}</select></Field>
              <Field label="Expected delivery" id="po-d"><input id="po-d" type="date" className="input" value={form.expectedDate} onChange={(e) => setForm({ ...form, expectedDate: e.target.value })} /></Field>
            </div>
            <fieldset className="space-y-2">
              <legend className="label">Items</legend>
              {form.items.map((it, i) => (
                <div key={i} className="grid grid-cols-[1fr_80px_100px_auto] items-center gap-2">
                  <select aria-label="Product" className="input" value={it.product} onChange={(e) => pickProduct(i, e.target.value)} required><option value="">Product</option>{(prods.data || []).map((p) => <option key={p._id} value={p._id}>{p.name} ({p.stock})</option>)}</select>
                  <input aria-label="Quantity" type="number" min="1" required className="input" value={it.quantity} onChange={(e) => setItem(i, { quantity: e.target.value })} />
                  <input aria-label="Unit cost" type="number" min="0" step="0.01" required className="input" placeholder="Cost" value={it.unitCost} onChange={(e) => setItem(i, { unitCost: e.target.value })} />
                  <button type="button" className="btn-ghost btn-sm text-brick-600" disabled={form.items.length === 1} onClick={() => setForm({ ...form, items: form.items.filter((_, k) => k !== i) })} aria-label="Remove row"><Trash2 size={14} /></button>
                </div>
              ))}
              <button type="button" className="btn-outline btn-sm" onClick={() => setForm({ ...form, items: [...form.items, { ...blankItem }] })}><Plus size={14} /> Add item</button>
            </fieldset>
            <Field label="Notes" id="po-n"><textarea id="po-n" rows={2} className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          </form>
        )}
      </Modal>
      <ConfirmDialog open={!!confirm} danger={confirm?.type === 'cancel'} title={confirm?.type === 'receive' ? 'Receive this purchase order?' : 'Cancel purchase order?'}
        message={confirm?.type === 'receive' ? 'Stock will be added to inventory and logged. This cannot be undone.' : 'This order will be marked as cancelled.'} confirmLabel={confirm?.type === 'receive' ? 'Receive stock' : 'Cancel order'} loading={busy} onConfirm={run} onCancel={() => setConfirm(null)} />
    </div>
  );
}
