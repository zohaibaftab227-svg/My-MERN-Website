import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import useFetch from '../hooks/useFetch';
import { sellerProducts } from '../services/sellerService';
import { createProduct, deleteProduct, getCategories, updateProduct } from '../services/productService';
import { getErrorMessage } from '../services/api';
import { formatCurrency, productImage } from '../utils/format';
import { Field, PageHeader, TableWrap } from '../admin/ui';

const EMPTY = { name: '', description: '', price: '', costPrice: '', category: '', brand: '', stock: 0, lowStockThreshold: 5, images: '', isActive: true };

export default function SellerProducts() {
  const { data, loading, reload } = useFetch(sellerProducts, []);
  const cats = useFetch(getCategories, [], { silent: true });
  const [q, setQ] = useState('');
  const [form, setForm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);
  const rows = useMemo(() => (data || []).filter((p) => `${p.name} ${p.sku} ${p.brand}`.toLowerCase().includes(q.toLowerCase())), [data, q]);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const openEdit = (p) => { setEditingId(p._id); setForm({ name: p.name, description: p.description || '', price: p.price, costPrice: p.costPrice || 0, category: p.category?._id || '', brand: p.brand || '', stock: p.stock, lowStockThreshold: p.lowStockThreshold, images: (p.images || []).join('\n'), isActive: p.isActive }); };
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    const body = { ...form, images: form.images.split('\n').map((s) => s.trim()).filter(Boolean) };
    if (!body.category) delete body.category;
    try {
      if (editingId) await updateProduct(editingId, body); else await createProduct(body);
      toast.success(editingId ? 'Product updated' : 'Product listed');
      setForm(null); reload();
    } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(false); }
  };
  const remove = async () => {
    setBusy(true);
    try { await deleteProduct(del._id); toast.success('Product removed'); setDel(null); reload(); } catch (e) { toast.error(getErrorMessage(e)); } finally { setBusy(false); }
  };

  return (
    <div>
      <PageHeader title="Products" subtitle="List, update and remove your products" actions={<button className="btn-accent" onClick={() => { setEditingId(null); setForm(EMPTY); }}><Plus size={16} /> Add product</button>} />
      <div className="relative mb-4 max-w-sm"><Search size={16} className="absolute left-3 top-3.5 text-ink-mute" /><label className="sr-only" htmlFor="sp-q">Search products</label><input id="sp-q" className="input pl-9" placeholder="Search your products" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {loading ? <Loader /> : !rows.length ? <EmptyState title="No products yet" message="Add your first product to start selling." /> : (
        <TableWrap>
          <table className="tbl"><thead><tr><th>Product</th><th>SKU</th><th className="text-right">Price</th><th className="text-right">Stock</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>{rows.map((p) => (
              <tr key={p._id}>
                <td><div className="flex items-center gap-3"><img src={productImage(p)} alt="" className="h-10 w-10 rounded object-cover" /><span className="font-semibold">{p.name}</span></div></td>
                <td className="font-mono text-xs">{p.sku}</td><td className="text-right">{formatCurrency(p.price)}</td><td className="text-right">{p.stock}</td>
                <td><StatusBadge status={!p.isActive ? 'cancelled' : p.status === 'out' ? 'failed' : p.status === 'low' ? 'low' : 'ok'}>{!p.isActive ? 'Hidden' : p.status === 'out' ? 'Out of stock' : p.status === 'low' ? 'Low stock' : 'In stock'}</StatusBadge></td>
                <td className="whitespace-nowrap text-right"><button className="btn-ghost btn-sm" onClick={() => openEdit(p)} aria-label={`Edit ${p.name}`}><Pencil size={15} /></button><button className="btn-ghost btn-sm text-brick-600" onClick={() => setDel(p)} aria-label={`Delete ${p.name}`}><Trash2 size={15} /></button></td>
              </tr>))}</tbody></table>
        </TableWrap>
      )}
      <Modal open={!!form} onClose={() => setForm(null)} title={editingId ? 'Edit product' : 'Add product'} size="lg">
        {form && (
          <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            <Field label="Product name" id="p-name" className="sm:col-span-2"><input id="p-name" required className="input" value={form.name} onChange={set('name')} /></Field>
            <Field label="Description" id="p-desc" className="sm:col-span-2"><textarea id="p-desc" rows={3} className="input" value={form.description} onChange={set('description')} /></Field>
            <Field label="Price (PKR)" id="p-price"><input id="p-price" type="number" min="1" step="1" required className="input" value={form.price} onChange={set('price')} /></Field>
            <Field label="Cost price (PKR)" id="p-cost"><input id="p-cost" type="number" min="0" step="1" className="input" value={form.costPrice} onChange={set('costPrice')} /></Field>
            <Field label="Category" id="p-cat"><select id="p-cat" className="input" value={form.category} onChange={set('category')}><option value="">Select</option>{(cats.data || []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></Field>
            <Field label="Brand" id="p-brand"><input id="p-brand" className="input" value={form.brand} onChange={set('brand')} /></Field>
            <Field label="Stock quantity" id="p-stock"><input id="p-stock" type="number" min="0" step="1" className="input" value={form.stock} onChange={set('stock')} /></Field>
            <Field label="Low stock alert at" id="p-low"><input id="p-low" type="number" min="0" className="input" value={form.lowStockThreshold} onChange={set('lowStockThreshold')} /></Field>
            <Field label="Image URLs (one per line)" id="p-img" className="sm:col-span-2"><textarea id="p-img" rows={3} className="input" value={form.images} onChange={set('images')} placeholder="https://..." /></Field>
            <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={form.isActive} onChange={set('isActive')} /> Visible to customers</label>
            <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn-outline" onClick={() => setForm(null)}>Cancel</button><button className="btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save product'}</button></div>
          </form>
        )}
      </Modal>
      <ConfirmDialog open={!!del} danger title="Remove this product?" message={del ? `${del.name} will no longer be sold.` : ''} confirmLabel="Remove" loading={busy} onConfirm={remove} onCancel={() => setDel(null)} />
    </div>
  );
}
