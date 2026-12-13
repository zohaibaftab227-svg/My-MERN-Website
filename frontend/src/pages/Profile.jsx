import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { saveProfile } from '../redux/authSlice';

export default function Profile() {
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '', address: user?.address || '' });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const res = await dispatch(saveProfile(form));
    setBusy(false);
    if (saveProfile.fulfilled.match(res)) toast.success('Profile updated');
    else toast.error(res.payload || 'Could not update profile');
  };

  return (
    <div className="container-x max-w-2xl py-10">
      <h1 className="page-title">My profile</h1>
      <form onSubmit={submit} className="panel mt-6 space-y-4 p-6">
        <div><label className="label" htmlFor="p-email">Email</label><input id="p-email" className="input bg-paper" value={user?.email || ''} disabled /></div>
        <div><label className="label" htmlFor="p-name">Full name</label><input id="p-name" required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
        <div><label className="label" htmlFor="p-phone">Phone</label><input id="p-phone" className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
        <div><label className="label" htmlFor="p-address">Address</label><textarea id="p-address" rows={3} className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
        <button className="btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save changes'}</button>
      </form>
    </div>
  );
}
