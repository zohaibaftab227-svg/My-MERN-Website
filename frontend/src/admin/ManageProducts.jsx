import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import useFetch from '../hooks/useFetch';
import { getInventory, getWarehouses, getSuppliers } from '../services/adminService';
import { createProduct, deleteProduct, getCategories, updateProduct } from '../services/productService';
import { getErrorMessage } from '../services/api';
import { formatCurrency, productImage } from '../utils/format';
import { Field, PageHeader, TableWrap } from './ui';

const EMPTY = { name: '', description: '', price: '', costPrice: '', category: '', brand: '', stock: 0, sku: '', lowStockThreshold: 10, images: '', expiryDate: '', warehouse: '', supplier: '', isActive: true };
const PER = 10;

export default function ManageProducts() {
  const { data, loading, reload } = useFetch(getInventory, []);
  const cats = useFetch(getCategories, [], { silent: true });
  const whs = useFetch(getWarehouses, [], { silent: true });
  const sups = useFetch(getSuppliers, [], { silent: true });
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null); // null = closed
  const [editingId, setEditingId] = useState(null);
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => (data || []).filter((p) => `${p.name} ${p.sku} ${p.brand}`.toLowerCase().includes(q.toLowerCase())), [data, q]);
  const pages = Math.max(Math.ceil(filtered.length / PER), 1);
  const rows = filtered.slice((page - 1) * PER, page * PER);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const openNew = () => { setEditingId(null); setForm(EMPTY); };
  const openEdit = (p) => {
    setEditingId(p._id);
    setForm({
      name: p.name, description: p.description || '', price: p.price, costPrice: p.costPrice || 0, category: p.category?._id || '', brand: p.brand || '', stock: p.stock,
      sku: p.sku || '', lowStockThreshold: p.lowStockThreshold, images: (p.images || []).join('\n'), expiryDate: p.expiryDate ? p.expiryDate.slice(0, 10) : '',
      warehouse: p.warehouse?._id || '', supplier: p.supplier?._id || '', isActive: p.isActive,
    });
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    const body = { ...form, images: form.images.split('\n').map((s) => s.trim()).filter(Boolean) };
    ['category', 'warehouse', 'supplier', 'expiryDate', 'sku'].forEach((k) => { if (!body[k]) delete body[k]; });
    try {
      if (editingId) await updateProduct(editingId, body); else await createProduct(body);
      toast.success(editingId ? 'Product updated' : 'Product created');
      setForm(null);
      reload();
    } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(false); }
  };

  const remove = async () => {
    setBusy(true);
    try { await deleteProduct(del._id); toast.success('Product deleted'); setDel(null); reload(); } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(false); }
  };

  return (
    <div>
      <PageHeader title="Products" subtitle={`${data?.length || 0} products in the catalogue`} actions={<button className="btn-primary" onClick={openNew}><Plus size={16} /> Add product</button>} />
      <div className="relative mb-4 max-w-sm">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-mute" />
        <label htmlFor="pq" className="sr-only">Search products</label>
        <input id="pq" className="input pl-9" placeholder="Search name, SKU or brand" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
      </div>
      {loading ? <Loader /> : !rows.length ? <EmptyState title="No products found" /> : (
        <>
          <TableWrap>
            <table className="tbl">
              <thead><tr><th>Product</th><th>SKU</th><th>Category</th><th className="text-right">Price</th><th className="text-right">Stock</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p._id}>
                    <td><div className="flex items-center gap-3"><img src={productImage(p)} alt="" className="h-10 w-10 rounded-lg object-cover" /><div><p className="font-semibold">{p.name}</p><p className="text-xs text-ink-mute">{p.brand}</p></div></div></td>
                    <td className="font-mono text-xs">{p.sku}</td>
                    <td>{p.category?.name || '-'}</td>
                    <td className="text-right">{formatCurrency(p.price)}</td>
                    <td className="text-right font-semibold">{p.stock}</td>
                    <td><div className="flex gap-1"><StatusBadge status={p.status} />{!p.isActive && <StatusBadge status="inactive" />}</div></td>
                    <td><div className="flex justify-end gap-1">
                      <button className="btn-ghost btn-sm" onClick={() => openEdit(p)} aria-label={`Edit ${p.name}`}><Pencil size={14} /></button>
                      <button className="btn-ghost btn-sm text-brick-600" onClick={() => setDel(p)} aria-label={`Delete ${p.name}`}><Trash2 size={14} /></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
          <Pagination page={page} pages={pages} onChange={setPage} />
        </>
      )}

      <Modal open={!!form} onClose={() => setForm(null)} title={editingId ? 'Edit product' : 'New product'} size="lg"
        footer={<><button className="btn-outline" onClick={() => setForm(null)}>Cancel</button><button className="btn-primary" form="product-form" disabled={busy}>{busy ? 'Saving...' : 'Save product'}</button></>}>
        {form && (
          <form id="product-form" onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" id="pf-name" className="sm:col-span-2"><input id="pf-name" required className="input" value={form.name} onChange={set('name')} /></Field>
            <Field label="Description" id="pf-desc" className="sm:col-span-2"><textarea id="pf-desc" rows={3} className="input" value={form.description} onChange={set('description')} /></Field>
            <Field label="Price (PKR)" id="pf-price"><input id="pf-price" type="number" min="0" step="1" required className="input" value={form.price} onChange={set('price')} /></Field>
            <Field label="Cost price (PKR)" id="pf-cost"><input id="pf-cost" type="number" min="0" step="1" className="input" value={form.costPrice} onChange={set('costPrice')} /></Field>
            <Field label="Category" id="pf-cat"><select id="pf-cat" className="input" value={form.category} onChange={set('category')}><option value="">None</option>{(cats.data || []).map((c) => <option key={c._id} value={c._id}>{c.parent ? '— ' : ''}{c.name}</option>)}</select></Field>
            <Field label="Brand" id="pf-brand"><input id="pf-brand" className="input" value={form.brand} onChange={set('brand')} /></Field>
            <Field label="Stock" id="pf-stock"><input id="pf-stock" type="number" min="0" className="input" value={form.stock} onChange={set('stock')} /></Field>
            <Field label="Low-stock threshold" id="pf-low"><input id="pf-low" type="number" min="0" className="input" value={form.lowStockThreshold} onChange={set('lowStockThreshold')} /></Field>
            <Field label="SKU" id="pf-sku"><input id="pf-sku" className="input" value={form.sku} onChange={set('sku')} /></Field>
            <Field label="Expiry date (optional)" id="pf-exp"><input id="pf-exp" type="date" className="input" value={form.expiryDate} onChange={set('expiryDate')} /></Field>
            <Field label="Warehouse" id="pf-wh"><select id="pf-wh" className="input" value={form.warehouse} onChange={set('warehouse')}><option value="">None</option>{(whs.data || []).map((w) => <option key={w._id} value={w._id}>{w.name}</option>)}</select></Field>
            <Field label="Supplier" id="pf-sup"><select id="pf-sup" className="input" value={form.supplier} onChange={set('supplier')}><option value="">None</option>{(sups.data || []).map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}</select></Field>
            <Field label="Image URLs (one per line)" id="pf-img" className="sm:col-span-2"><textarea id="pf-img" rows={3} className="input font-mono text-xs" value={form.images} onChange={set('images')} placeholder="https://..." /></Field>
            <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2"><input type="checkbox" checked={form.isActive} onChange={set('isActive')} /> Visible in the store</label>
          </form>
        )}
      </Modal>
      <ConfirmDialog open={!!del} danger title="Delete product?" message={`"${del?.name}" will be removed permanently. Past orders keep their own copy of the details.`} confirmLabel="Delete" loading={busy} onConfirm={remove} onCancel={() => setDel(null)} />
    </div>
  );
}
