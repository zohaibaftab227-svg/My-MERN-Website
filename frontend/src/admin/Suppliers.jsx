import { useState } from 'react';
import { History, Pencil, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import useFetch from '../hooks/useFetch';
import { addSupplierPayment, createSupplier, deleteSupplier, getSupplierHistory, getSupplierStockReport, getSuppliers, updateSupplier } from '../services/adminService';
import { getErrorMessage } from '../services/api';
import { formatCurrency, formatDate } from '../utils/format';
import { Field, PageHeader, Tabs, TableWrap } from './ui';

const EMPTY = { name: '', contactPerson: '', email: '', phone: '', company: '', address: '', isActive: true };

function History_({ supplier, onClose }) {
  const { data, loading, reload } = useFetch(() => getSupplierHistory(supplier._id), [supplier._id]);
  const [pay, setPay] = useState({ amount: '', method: 'bank', note: '' });
  const submit = async (e) => {
    e.preventDefault();
    try { await addSupplierPayment(supplier._id, { ...pay, amount: Number(pay.amount) }); toast.success('Payment recorded'); setPay({ amount: '', method: 'bank', note: '' }); reload(); } catch (err) { toast.error(getErrorMessage(err)); }
  };
  return (
    <Modal open onClose={onClose} title={`${supplier.name} - purchasing & payments`} size="xl">
      {loading || !data ? <Loader /> : (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="panel p-4"><p className="text-sm text-ink-mute">Total purchased</p><p className="font-display text-2xl font-extrabold">{formatCurrency(data.totalPurchased)}</p></div>
            <div className="panel p-4"><p className="text-sm text-ink-mute">Total paid</p><p className="font-display text-2xl font-extrabold text-pine-700">{formatCurrency(data.totalPaid)}</p></div>
            <div className="panel p-4"><p className="text-sm text-ink-mute">Balance due</p><p className={`font-display text-2xl font-extrabold ${data.balanceDue > 0 ? 'text-brick-600' : ''}`}>{formatCurrency(data.balanceDue)}</p></div>
          </div>
          <section><h3 className="mb-2 text-lg font-bold">Purchase history</h3>
            {!data.purchaseOrders.length ? <p className="text-sm text-ink-mute">No purchase orders yet.</p> : (
              <TableWrap><table className="tbl"><thead><tr><th>PO</th><th>Date</th><th>Items</th><th className="text-right">Total</th><th>Status</th></tr></thead>
                <tbody>{data.purchaseOrders.map((p) => <tr key={p._id}><td className="font-mono text-xs">{p.poNumber}</td><td>{formatDate(p.createdAt)}</td><td>{p.items.map((i) => `${i.quantity} x ${i.product?.name || '?'}`).join(', ')}</td><td className="text-right">{formatCurrency(p.totalCost)}</td><td><StatusBadge status={p.status} /></td></tr>)}</tbody></table></TableWrap>
            )}
          </section>
          <section><h3 className="mb-2 text-lg font-bold">Payments</h3>
            <form onSubmit={submit} className="mb-3 flex flex-wrap items-end gap-2">
              <Field label="Amount (PKR)" id="sp-a"><input id="sp-a" type="number" min="0.01" step="0.01" required className="input w-36" value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} /></Field>
              <Field label="Method" id="sp-m"><select id="sp-m" className="input w-auto" value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })}><option value="bank">Bank transfer</option><option value="cash">Cash</option><option value="cheque">Cheque</option></select></Field>
              <Field label="Note" id="sp-n"><input id="sp-n" className="input w-56" value={pay.note} onChange={(e) => setPay({ ...pay, note: e.target.value })} /></Field>
              <button className="btn-primary">Record payment</button>
            </form>
            {!data.payments.length ? <p className="text-sm text-ink-mute">No payments recorded.</p> : (
              <TableWrap><table className="tbl"><thead><tr><th>Date</th><th>Method</th><th>Note</th><th className="text-right">Amount</th></tr></thead>
                <tbody>{data.payments.map((p) => <tr key={p._id}><td>{formatDate(p.date)}</td><td className="capitalize">{p.method}</td><td>{p.note || '-'}</td><td className="text-right font-semibold">{formatCurrency(p.amount)}</td></tr>)}</tbody></table></TableWrap>
            )}
          </section>
        </div>
      )}
    </Modal>
  );
}

function ReportTab() {
  const { data, loading } = useFetch(getSupplierStockReport, []);
  if (loading) return <Loader />;
  if (!data?.length) return <EmptyState title="No supplier stock yet" message="Assign suppliers to products to see this report." />;
  return (
    <TableWrap>
      <table className="tbl"><thead><tr><th>Supplier</th><th className="text-right">Products</th><th className="text-right">Units in stock</th><th className="text-right">Stock value (at cost)</th></tr></thead>
        <tbody>{data.map((r) => <tr key={r.supplier._id}><td className="font-semibold">{r.supplier.name}</td><td className="text-right">{r.totalProducts}</td><td className="text-right">{r.totalUnits}</td><td className="text-right font-semibold">{formatCurrency(r.totalValue)}</td></tr>)}</tbody></table>
    </TableWrap>
  );
}

export default function Suppliers() {
  const [tab, setTab] = useState('list');
  const { data, loading, reload } = useFetch(getSuppliers, []);
  const [form, setForm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [del, setDel] = useState(null);
  const [hist, setHist] = useState(null);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const open = (s) => { setEditingId(s?._id || null); setForm(s ? { ...EMPTY, ...s } : EMPTY); };
  const save = async (e) => {
    e.preventDefault();
    const { _id, createdAt, updatedAt, __v, payments, ...body } = form;
    try { if (editingId) await updateSupplier(editingId, body); else await createSupplier(body); toast.success('Supplier saved'); setForm(null); reload(); } catch (err) { toast.error(getErrorMessage(err)); }
  };
  const remove = async () => { try { await deleteSupplier(del._id); toast.success('Supplier deleted'); reload(); } catch (err) { toast.error(getErrorMessage(err)); } setDel(null); };

  return (
    <div>
      <PageHeader title="Suppliers" subtitle="Contacts, purchase history and payments." actions={<button className="btn-primary" onClick={() => open(null)}><Plus size={16} /> Add supplier</button>} />
      <Tabs tabs={[{ key: 'list', label: 'Suppliers' }, { key: 'report', label: 'Supplier-wise stock' }]} value={tab} onChange={setTab} />
      {tab === 'report' ? <ReportTab /> : loading ? <Loader /> : !data?.length ? <EmptyState title="No suppliers yet" /> : (
        <TableWrap>
          <table className="tbl">
            <thead><tr><th>Supplier</th><th>Contact</th><th>Email</th><th>Phone</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>{data.map((s) => (
              <tr key={s._id}>
                <td><p className="font-semibold">{s.name}</p><p className="text-xs text-ink-mute">{s.company}</p></td>
                <td>{s.contactPerson || '-'}</td><td>{s.email || '-'}</td><td>{s.phone || '-'}</td>
                <td><StatusBadge status={s.isActive ? 'active' : 'inactive'} /></td>
                <td><div className="flex justify-end gap-1">
                  <button className="btn-outline btn-sm" onClick={() => setHist(s)}><History size={14} /> History</button>
                  <button className="btn-ghost btn-sm" onClick={() => open(s)} aria-label={`Edit ${s.name}`}><Pencil size={14} /></button>
                  <button className="btn-ghost btn-sm text-brick-600" onClick={() => setDel(s)} aria-label={`Delete ${s.name}`}><Trash2 size={14} /></button>
                </div></td>
              </tr>))}
            </tbody>
          </table>
        </TableWrap>
      )}
      <Modal open={!!form} onClose={() => setForm(null)} title={editingId ? 'Edit supplier' : 'New supplier'} footer={<><button className="btn-outline" onClick={() => setForm(null)}>Cancel</button><button className="btn-primary" form="sup-form">Save</button></>}>
        {form && (
          <form id="sup-form" onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" id="su-n" className="sm:col-span-2"><input id="su-n" required className="input" value={form.name} onChange={set('name')} /></Field>
            <Field label="Company" id="su-c"><input id="su-c" className="input" value={form.company || ''} onChange={set('company')} /></Field>
            <Field label="Contact person" id="su-p"><input id="su-p" className="input" value={form.contactPerson || ''} onChange={set('contactPerson')} /></Field>
            <Field label="Email" id="su-e"><input id="su-e" type="email" className="input" value={form.email || ''} onChange={set('email')} /></Field>
            <Field label="Phone" id="su-ph"><input id="su-ph" className="input" value={form.phone || ''} onChange={set('phone')} /></Field>
            <Field label="Address" id="su-a" className="sm:col-span-2"><input id="su-a" className="input" value={form.address || ''} onChange={set('address')} /></Field>
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={form.isActive} onChange={set('isActive')} /> Active supplier</label>
          </form>
        )}
      </Modal>
      <ConfirmDialog open={!!del} danger title="Delete supplier?" message={`Delete ${del?.name}? Suppliers with purchase orders can only be deactivated.`} confirmLabel="Delete" onConfirm={remove} onCancel={() => setDel(null)} />
      {hist && <History_ supplier={hist} onClose={() => setHist(null)} />}
    </div>
  );
}
