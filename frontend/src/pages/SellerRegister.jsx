import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { BarChart3, Banknote, PackageCheck, Store, Truck } from 'lucide-react';
import { clearAuthError, registerSellerUser } from '../redux/authSlice';
import { getSellerFeeDetails } from '../services/authService';
import { getErrorMessage } from '../services/api';

const PERKS = [
  { icon: Store, title: 'Your own store page', text: 'List products, set prices in PKR and manage stock yourself.' },
  { icon: Banknote, title: 'Get paid your way', text: 'Add JazzCash, Easypaisa or a bank account and withdraw your earnings.' },
  { icon: PackageCheck, title: 'Order management', text: 'Confirm, pack and ship orders. Every parcel gets a tracking ID.' },
  { icon: BarChart3, title: 'Sales insights', text: 'Revenue charts, best sellers and low-stock alerts in one dashboard.' },
];

export default function SellerRegister() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, loading, error } = useSelector((s) => s.auth);
  const [form, setForm] = useState({ name: '', email: '', password: '', storeName: '', phone: '', city: '', address: '', description: '', feePaymentReference: '' });
  const [feeDetails, setFeeDetails] = useState(null);
  const [feeError, setFeeError] = useState('');
  const [documents, setDocuments] = useState({ cnicFront: null, cnicBack: null, selfie: null });
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    getSellerFeeDetails().then(setFeeDetails).catch((err) => setFeeError(getErrorMessage(err, 'Seller fee details are unavailable')));
  }, []);

  if (user?.role === 'seller') return <Navigate to="/seller" replace />;
  const set = (k) => (e) => { dispatch(clearAuthError()); setLocalError(''); setForm({ ...form, [k]: e.target.value }); };
  const setDocument = (key) => (e) => { setLocalError(''); setDocuments({ ...documents, [key]: e.target.files?.[0] || null }); };

  const submit = async (e) => {
    e.preventDefault();
    if (form.password.length < 12) return setLocalError('Password must be at least 12 characters');
    if (!/^(03\d{9}|\+923\d{9})$/.test(form.phone.replace(/[\s-]/g, ''))) return setLocalError('Enter a valid mobile number like 03001234567');
    if (!feeDetails) return setLocalError(feeError || 'Seller fee payment details are unavailable');
    if (!documents.cnicFront || !documents.cnicBack || !documents.selfie) return setLocalError('Upload your CNIC front, CNIC back and selfie');
    const data = new FormData();
    Object.entries({ ...form, phone: form.phone.replace(/[\s-]/g, '') }).forEach(([key, value]) => data.append(key, value));
    Object.entries(documents).forEach(([key, file]) => data.append(key, file));
    const res = await dispatch(registerSellerUser(data));
    if (registerSellerUser.fulfilled.match(res)) {
      toast.success('Application submitted. Your store will open after admin verifies your fee and documents.');
      navigate('/seller', { replace: true });
    }
  };

  return (
    <div>
      <section className="bg-navy text-white">
        <div className="container-x grid gap-8 py-12 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="chip bg-sun text-ink">Sell on ApnaMart</p>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight sm:text-5xl">Apply to open your online store</h1>
            <p className="mt-3 max-w-lg text-white/80">Reach customers across Pakistan. Sellers receive the full order payment with no sale commission.</p>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {PERKS.map((p) => (
                <li key={p.title} className="flex gap-3"><p.icon className="mt-1 shrink-0 text-sun" size={20} /><span><b className="block">{p.title}</b><span className="text-sm text-white/70">{p.text}</span></span></li>
              ))}
            </ul>
          </div>
          <form onSubmit={submit} className="rounded-xl bg-white p-6 text-ink shadow-lift">
            <h2 className="text-2xl font-extrabold">Seller account application</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2"><label htmlFor="storeName" className="label">Store name</label><input id="storeName" required className="input" value={form.storeName} onChange={set('storeName')} /></div>
              <div><label htmlFor="name" className="label">Your name</label><input id="name" required className="input" value={form.name} onChange={set('name')} autoComplete="name" /></div>
              <div><label htmlFor="phone" className="label">Mobile</label><input id="phone" required className="input" placeholder="03001234567" value={form.phone} onChange={set('phone')} autoComplete="tel" /></div>
              <div><label htmlFor="email" className="label">Email</label><input id="email" type="email" required className="input" value={form.email} onChange={set('email')} autoComplete="email" /></div>
              <div><label htmlFor="password" className="label">Password</label><input id="password" type="password" required minLength={12} className="input" value={form.password} onChange={set('password')} autoComplete="new-password" /></div>
              <div><label htmlFor="city" className="label">City</label><input id="city" required className="input" value={form.city} onChange={set('city')} /></div>
              <div><label htmlFor="address" className="label">Business address</label><input id="address" className="input" value={form.address} onChange={set('address')} /></div>
              <div className="sm:col-span-2"><label htmlFor="desc" className="label">About your store (optional)</label><textarea id="desc" rows={2} className="input" value={form.description} onChange={set('description')} /></div>
              <div className="sm:col-span-2 rounded-lg bg-paper p-3 text-sm">
                {feeDetails ? (
                  <>
                    <p className="font-bold">Seller account opening fee: Rs. {feeDetails.amount}</p>
                    <p>Send the fee to JazzCash number <b>{feeDetails.phone}</b>, account title <b>{feeDetails.payeeName}</b>.</p>
                    <p className="mt-1 text-ink-soft">Sandbox/manual process: no money is moved by this website. An admin must verify your transfer and documents before your store is activated.</p>
                  </>
                ) : <p role="status">{feeError || 'Loading seller payment details...'}</p>}
              </div>
              <div className="sm:col-span-2"><label htmlFor="feeReference" className="label">JazzCash transaction reference</label><input id="feeReference" required maxLength={100} className="input" value={form.feePaymentReference} onChange={set('feePaymentReference')} /></div>
              <div><label htmlFor="cnicFront" className="label">CNIC front photo</label><input id="cnicFront" type="file" accept="image/jpeg,image/png,image/webp" required className="input" onChange={setDocument('cnicFront')} /></div>
              <div><label htmlFor="cnicBack" className="label">CNIC back photo</label><input id="cnicBack" type="file" accept="image/jpeg,image/png,image/webp" required className="input" onChange={setDocument('cnicBack')} /></div>
              <div className="sm:col-span-2"><label htmlFor="selfie" className="label">Your photo (selfie)</label><input id="selfie" type="file" accept="image/jpeg,image/png,image/webp" required className="input" onChange={setDocument('selfie')} /></div>
              <p className="sm:col-span-2 text-xs text-ink-soft">Identity images are encrypted on the server and can only be viewed by an admin. Use your own unique password; passwords are never shown to other users.</p>
            </div>
            {(localError || error) && <p role="alert" className="mt-3 rounded-lg bg-brick-100 px-3 py-2 text-sm font-semibold text-brick-600">{localError || error}</p>}
            <button className="btn-accent mt-4 w-full" disabled={loading || !feeDetails}>{loading ? 'Submitting...' : 'Submit application'}</button>
            <p className="mt-3 text-center text-sm text-ink-soft">Already a seller? <Link to="/login" className="font-semibold text-pine-700 hover:underline">Sign in</Link></p>
          </form>
        </div>
      </section>
      <section className="container-x py-10">
        <p className="flex items-center justify-center gap-2 text-sm text-ink-soft"><Truck size={16} /> Orders you receive get a unique tracking ID automatically.</p>
      </section>
    </div>
  );
}
