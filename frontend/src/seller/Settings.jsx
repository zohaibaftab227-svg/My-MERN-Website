import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Loader from '../components/Loader';
import useFetch from '../hooks/useFetch';
import { saveSellerProfile, sellerProfile } from '../services/sellerService';
import { getErrorMessage } from '../services/api';
import { Field, PageHeader } from '../admin/ui';

export default function SellerSettings() {
  const { data, loading, reload } = useFetch(sellerProfile, []);
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setF({ name: data.name, ...Object.fromEntries(['storeName', 'description', 'phone', 'city', 'address', 'logo'].map((k) => [k, data.sellerProfile?.[k] || ''])) }); }, [data]);
  if (loading && !f) return <Loader full />;
  if (!f) return null;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await saveSellerProfile(f); toast.success('Store updated'); reload(); } catch (err) { toast.error(getErrorMessage(err)); } finally { setBusy(false); }
  };
  return (
    <div>
      <PageHeader title="Store settings" subtitle="No platform commission is deducted from completed order payments." />
      <form onSubmit={save} className="panel grid max-w-3xl gap-4 p-5 sm:grid-cols-2">
        <Field label="Store name" id="st-n" className="sm:col-span-2"><input id="st-n" required className="input" value={f.storeName} onChange={set('storeName')} /></Field>
        <Field label="About your store" id="st-d" className="sm:col-span-2"><textarea id="st-d" rows={3} className="input" value={f.description} onChange={set('description')} /></Field>
        <Field label="Owner name" id="st-o"><input id="st-o" className="input" value={f.name} onChange={set('name')} /></Field>
        <Field label="Mobile" id="st-p"><input id="st-p" className="input" value={f.phone} onChange={set('phone')} /></Field>
        <Field label="City" id="st-c"><input id="st-c" className="input" value={f.city} onChange={set('city')} /></Field>
        <Field label="Address" id="st-a" className="sm:col-span-2"><input id="st-a" className="input" value={f.address} onChange={set('address')} /></Field>
        <Field label="Logo URL" id="st-l" className="sm:col-span-2"><input id="st-l" className="input" value={f.logo} onChange={set('logo')} /></Field>
        <div className="sm:col-span-2"><button className="btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save changes'}</button></div>
      </form>
    </div>
  );
}
