import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { loginUser, clearAuthError } from '../redux/authSlice';
import { roleHome } from '../utils/format';

export default function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loading, error } = useSelector((s) => s.auth);
  const [form, setForm] = useState({ email: '', password: '' });

  if (user) return <Navigate to={location.state?.from && user.role === 'customer' ? location.state.from : roleHome(user.role)} replace />;

  const submit = async (e) => {
    e.preventDefault();
    const res = await dispatch(loginUser(form));
    if (loginUser.fulfilled.match(res)) {
      toast.success(`Welcome back, ${res.payload.user.name.split(' ')[0]}`);
      const role = res.payload.user.role;
      navigate(role === 'customer' ? location.state?.from || '/' : roleHome(role), { replace: true });
    }
  };

  return (
    <div className="container-x grid min-h-[75vh] items-center gap-10 py-12 lg:grid-cols-2">
      <div className="hidden lg:block">
        <p className="chip bg-marigold-100 text-amber-900">ApnaMart</p>
        <h1 className="mt-4 text-5xl font-extrabold leading-tight">Shop from Pakistan's sellers.<br />Or open your own store.</h1>
        <p className="mt-4 max-w-md text-ink-soft">Buy from thousands of products, track every order with a tracking ID, and sell on ApnaMart with payouts to JazzCash, Easypaisa or your bank.</p>
      </div>
      <div className="panel mx-auto w-full max-w-md p-6 sm:p-8">
        <h2 className="text-3xl font-extrabold">Sign in</h2>
        <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
          <div>
            <label htmlFor="email" className="label">Email</label>
            <input id="email" type="email" required autoComplete="email" className="input" value={form.email} onChange={(e) => { dispatch(clearAuthError()); setForm({ ...form, email: e.target.value }); }} />
          </div>
          <div>
            <label htmlFor="password" className="label">Password</label>
            <input id="password" type="password" required autoComplete="current-password" className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          {error && <p role="alert" className="rounded-lg bg-brick-100 px-3 py-2 text-sm font-semibold text-brick-600">{error}</p>}
          <button className="btn-primary w-full" disabled={loading}>{loading ? 'Signing in...' : 'Sign in'}</button>
        </form>

        <p className="mt-5 text-center text-sm text-ink-soft">Shopping? <Link to="/products" className="font-semibold text-pine-700 hover:underline">Browse products</Link> · <Link to="/sell" className="font-semibold text-pine-700 hover:underline">Sell on ApnaMart</Link></p>
      </div>
    </div>
  );
}
