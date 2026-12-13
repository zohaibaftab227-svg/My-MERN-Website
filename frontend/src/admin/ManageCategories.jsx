import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import useFetch from '../hooks/useFetch';
import { createCategory, deleteCategory, getCategories, updateCategory } from '../services/productService';
import { getErrorMessage } from '../services/api';
import { Field, PageHeader } from './ui';

export default function ManageCategories() {
  const { data, loading, reload } = useFetch(getCategories, []);
  const [form, setForm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);

  const cats = data || [];
  const roots = cats.filter((c) => !c.parent);
  const kids = (id) => cats.filter((c) => (c.parent?._id || c.parent) === id);

  const open = (c, parent = '') => {
    setEditingId(c?._id || null);
    setForm({ name: c?.name || '', description: c?.description || '', parent: c ? (c.parent?._id || c.parent || '') : parent });
  };
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const body = { ...form, parent: form.parent || null };
      if (editingId) await updateCategory(editingId, body); else await createCategory(body);
      toast.success('Category saved');
      setForm(null);
      reload();
    } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(false); }
  };
  const remove = async () => {
    setBusy(true);
    try { await deleteCategory(del._id); toast.success('Category deleted'); setDel(null); reload(); } catch (err) { toast.error(getErrorMessage(err)); setDel(null); } finally { setBusy(false); }
  };

  const Row = ({ c, sub }) => (
    <li className={`flex items-center justify-between gap-3 py-2.5 ${sub ? 'pl-8' : ''}`}>
      <span className={sub ? 'text-sm' : 'font-semibold'}>{sub && '↳ '}{c.name}</span>
      <span className="flex gap-1">
        {!sub && <button className="btn-ghost btn-sm" onClick={() => open(null, c._id)}><Plus size={14} /> Subcategory</button>}
        <button className="btn-ghost btn-sm" onClick={() => open(c)} aria-label={`Edit ${c.name}`}><Pencil size={14} /></button>
        <button className="btn-ghost btn-sm text-brick-600" onClick={() => setDel(c)} aria-label={`Delete ${c.name}`}><Trash2 size={14} /></button>
      </span>
    </li>
  );

  return (
    <div>
      <PageHeader title="Categories" subtitle="Organise products into categories and subcategories." actions={<button className="btn-primary" onClick={() => open(null)}><Plus size={16} /> Add category</button>} />
      {loading ? <Loader /> : !roots.length ? <EmptyState title="No categories yet" /> : (
        <div className="panel p-2 sm:p-4">
          <ul className="divide-y divide-line">
            {roots.map((r) => (
              <li key={r._id}><ul><Row c={r} />{kids(r._id).map((k) => <Row key={k._id} c={k} sub />)}</ul></li>
            ))}
          </ul>
        </div>
      )}
      <Modal open={!!form} onClose={() => setForm(null)} title={editingId ? 'Edit category' : 'New category'} size="sm"
        footer={<><button className="btn-outline" onClick={() => setForm(null)}>Cancel</button><button className="btn-primary" form="cat-form" disabled={busy}>Save</button></>}>
        {form && (
          <form id="cat-form" onSubmit={save} className="space-y-4">
            <Field label="Name" id="c-name"><input id="c-name" required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Parent category" id="c-parent"><select id="c-parent" className="input" value={form.parent} onChange={(e) => setForm({ ...form, parent: e.target.value })}><option value="">None (top level)</option>{roots.filter((r) => r._id !== editingId).map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}</select></Field>
            <Field label="Description" id="c-desc"><textarea id="c-desc" rows={2} className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          </form>
        )}
      </Modal>
      <ConfirmDialog open={!!del} danger title="Delete category?" message={`Delete "${del?.name}"? It must have no products or subcategories.`} confirmLabel="Delete" loading={busy} onConfirm={remove} onCancel={() => setDel(null)} />
    </div>
  );
}
