import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import useFetch from '../hooks/useFetch';
import { createCoupon, deleteCoupon, getCoupons, updateCoupon } from '../services/adminService';
import { getErrorMessage } from '../services/api';
import { formatCurrency, formatDate } from '../utils/format';
import { Field, PageHeader, TableWrap } from './ui';

const EMPTY = { code: '', type: 'percent', value: 10, minOrderAmount: 0, maxDiscount: 0, usageLimit: 0, expiresAt: '', isActive: true };

export default function ManageCoupons() {
  const { data, loading, reload } = useFetch(getCoupons, []);
  const [form, setForm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const open = (c) => {
    setEditingId(c?._id || null);
    setForm(c ? { ...c, expiresAt: c.expiresAt ? c.expiresAt.slice(0, 10) : '' } : EMPTY);
  };
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    const { _id, usedCount, createdAt, updatedAt, __v, ...body } = form;
    if (!body.expiresAt) delete body.expiresAt;
    try {
      if (editingId) await updateCoupon(editingId, body); else await createCoupon(body);
      toast.success(editingId ? 'Coupon updated' : 'Coupon created and customers notified');
      setForm(null);
      reload();
    } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(false); }
  };
  const remove = async () => {
    try { await deleteCoupon(del._id); toast.success('Coupon deleted'); setDel(null); reload(); } catch (err) { toast.error(getErrorMessage(err)); }
  };
  const coupons = data || [];

  return (
    <div>
      <PageHeader title="Discount coupons" actions={<button className="btn-primary" onClick={() => open(null)}><Plus size={16} /> New coupon</button>} />
      {loading ? <Loader /> : !coupons.length ? <EmptyState title="No coupons yet" /> : (
        <TableWrap>
          <table className="tbl">
            <thead><tr><th>Code</th><th>Discount</th><th>Min order</th><th>Used</th><th>Expires</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c._id}>
                  <td className="font-mono font-bold">{c.code}</td>
                  <td>{c.type === 'percent' ? `${c.value}%${c.maxDiscount ? ` (max ${formatCurrency(c.maxDiscount)})` : ''}` : formatCurrency(c.value)}</td>
                  <td>{formatCurrency(c.minOrderAmount)}</td>
                  <td>{c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ''}</td>
                  <td>{c.expiresAt ? formatDate(c.expiresAt) : 'Never'}</td>
                  <td><StatusBadge status={c.isActive && !(c.expiresAt && new Date(c.expiresAt) < new Date()) ? 'active' : 'inactive'} /></td>
                  <td><div className="flex justify-end gap-1">
                    <button className="btn-ghost btn-sm" onClick={() => open(c)} aria-label={`Edit ${c.code}`}><Pencil size={14} /></button>
                    <button className="btn-ghost btn-sm text-brick-600" onClick={() => setDel(c)} aria-label={`Delete ${c.code}`}><Trash2 size={14} /></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
      <Modal open={!!form} onClose={() => setForm(null)} title={editingId ? 'Edit coupon' : 'New coupon'}
        footer={<><button className="btn-outline" onClick={() => setForm(null)}>Cancel</button><button className="btn-primary" form="coupon-form" disabled={busy}>Save</button></>}>
        {form && (
          <form id="coupon-form" onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            <Field label="Code" id="cp-code"><input id="cp-code" required className="input uppercase" value={form.code} onChange={set('code')} /></Field>
            <Field label="Type" id="cp-type"><select id="cp-type" className="input" value={form.type} onChange={set('type')}><option value="percent">Percent</option><option value="fixed">Fixed amount</option></select></Field>
            <Field label={form.type === 'percent' ? 'Value (%)' : 'Value (PKR)'} id="cp-val"><input id="cp-val" type="number" min="0" required className="input" value={form.value} onChange={set('value')} /></Field>
            <Field label="Minimum order (PKR)" id="cp-min"><input id="cp-min" type="number" min="0" className="input" value={form.minOrderAmount} onChange={set('minOrderAmount')} /></Field>
            <Field label="Max discount (0 = none)" id="cp-max"><input id="cp-max" type="number" min="0" className="input" value={form.maxDiscount} onChange={set('maxDiscount')} /></Field>
            <Field label="Usage limit (0 = unlimited)" id="cp-lim"><input id="cp-lim" type="number" min="0" className="input" value={form.usageLimit} onChange={set('usageLimit')} /></Field>
            <Field label="Expiry date" id="cp-exp"><input id="cp-exp" type="date" className="input" value={form.expiresAt} onChange={set('expiresAt')} /></Field>
            <label className="flex items-center gap-2 self-end pb-2 text-sm font-semibold"><input type="checkbox" checked={form.isActive} onChange={set('isActive')} /> Active</label>
          </form>
        )}
      </Modal>
      <ConfirmDialog open={!!del} danger title="Delete coupon?" message={`Delete ${del?.code}?`} confirmLabel="Delete" onConfirm={remove} onCancel={() => setDel(null)} />
    </div>
  );
}
