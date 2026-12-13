import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ArrowLeft, Boxes, LayoutDashboard, Menu, Package, Settings, ShoppingBag, Wallet, X } from 'lucide-react';
import NotificationBell from './NotificationBell';

const ITEMS = [
  { to: '/seller', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/seller/products', label: 'Products', icon: Package },
  { to: '/seller/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/seller/inventory', label: 'Inventory', icon: Boxes },
  { to: '/seller/payments', label: 'Payments', icon: Wallet },
  { to: '/seller/settings', label: 'Store settings', icon: Settings },
];

export default function SellerLayout() {
  const user = useSelector((s) => s.auth.user);
  const [open, setOpen] = useState(false);
  const cls = ({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold ${isActive ? 'bg-sun text-ink' : 'text-white/80 hover:bg-white/10'}`;
  const nav = (
    <nav aria-label="Seller Center" className="space-y-1">
      {ITEMS.map((i) => <NavLink key={i.to} to={i.to} end={i.end} className={cls} onClick={() => setOpen(false)}><i.icon size={18} aria-hidden="true" /> {i.label}</NavLink>)}
    </nav>
  );
  const brand = <Link to="/seller" className="mb-6 block px-2 font-display text-xl font-extrabold text-white">Apna<span className="text-sun">Mart</span> <span className="text-xs font-semibold text-white/60">Seller Center</span></Link>;
  return (
    <div className="min-h-screen bg-paper lg:flex">
      <aside className="no-print hidden w-64 shrink-0 flex-col bg-navy p-4 lg:flex">
        {brand}{nav}
        <Link to="/" className="mt-auto flex items-center gap-2 px-3 py-2 text-sm text-white/60 hover:text-white"><ArrowLeft size={16} /> View marketplace</Link>
      </aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-ink/60" onClick={() => setOpen(false)} aria-hidden="true" />
          <aside className="pop absolute left-0 top-0 h-full w-72 overflow-y-auto bg-navy p-4">
            <button onClick={() => setOpen(false)} aria-label="Close menu" className="mb-4 rounded p-1 text-white hover:bg-white/10"><X size={20} /></button>
            {brand}{nav}
          </aside>
        </div>
      )}
      <div className="min-w-0 flex-1">
        <header className="no-print flex h-14 items-center justify-between border-b border-line bg-white px-4 sm:px-6">
          <button className="grid h-10 w-10 place-items-center rounded-lg hover:bg-ink/5 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={22} /></button>
          <p className="hidden text-sm text-ink-mute lg:block">{user?.storeName || user?.name} <span className="chip ml-1 bg-pine-100 text-pine-800">Seller</span></p>
          <NotificationBell />
        </header>
        {user?.sellerStatus === 'suspended' && <p role="alert" className="bg-brick-100 px-4 py-2 text-sm font-semibold text-brick-600">Your store is suspended. Contact ApnaMart support.</p>}
        <main id="main" className="p-4 sm:p-6">
          {user?.sellerStatus === 'pending_review' ? (
            <section className="panel mx-auto max-w-2xl p-6">
              <h1 className="text-2xl font-extrabold">Application under review</h1>
              <p className="mt-2 text-ink-soft">Your Rs. 200 JazzCash fee reference and CNIC/selfie images must be verified by an admin before seller tools are enabled. This demo does not transfer or verify JazzCash payments automatically.</p>
            </section>
          ) : <Outlet />}
        </main>
      </div>
    </div>
  );
}
