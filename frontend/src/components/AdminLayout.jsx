import { useState } from 'react';
import { NavLink, Outlet, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { BarChart3, Boxes, CreditCard, FolderTree, LayoutDashboard, Menu, Package, ShoppingBag, Tag, Truck, Users, X, ClipboardList, ArrowLeft, Store, Settings } from 'lucide-react';
import NotificationBell from './NotificationBell';
import { isAdminRole } from '../utils/format';

const ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true, admin: true },
  { to: '/admin/products', label: 'Products', icon: Package, admin: true },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree, admin: true },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag, admin: true },
  { to: '/admin/sellers', label: 'Sellers', icon: Store, ownerOnly: true },
  { to: '/admin/settings', label: 'Settings', icon: Settings, ownerOnly: true },
  { to: '/admin/users', label: 'Users', icon: Users, admin: true },
  { to: '/admin/coupons', label: 'Coupons', icon: Tag, admin: true },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin/suppliers', label: 'Suppliers', icon: Truck },
  { to: '/admin/purchase-orders', label: 'Purchase orders', icon: ClipboardList },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard, admin: true },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
];

export default function AdminLayout({ basePath = '/admin' }) {
  const user = useSelector((s) => s.auth.user);
  const [open, setOpen] = useState(false);
  const items = ITEMS
    .filter((i) => !i.admin || isAdminRole(user?.role))
    .filter((i) => !i.ownerOnly || user?.role === 'superadmin')
    .map((i) => ({ ...i, to: i.to.replace(/^\/admin/, basePath) }));
  const cls = ({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold ${isActive ? 'bg-marigold-400 text-ink' : 'text-paper/80 hover:bg-white/10'}`;

  const nav = (
    <nav aria-label="Admin" className="space-y-1">
      {items.map((i) => (
        <NavLink key={i.to} to={i.to} end={i.end} className={cls} onClick={() => setOpen(false)}>
          <i.icon size={18} aria-hidden="true" /> {i.label}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-paper lg:flex">
      <aside className="no-print hidden w-64 shrink-0 flex-col bg-ink p-4 text-paper lg:flex">
        <Link to={basePath} className="mb-6 flex items-center gap-2 px-2 font-display text-xl font-extrabold">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-marigold-400 text-ink"><ShoppingBag size={18} /></span> ApnaMart
        </Link>
        {nav}
        <Link to="/" className="mt-auto flex items-center gap-2 px-3 py-2 text-sm text-paper/60 hover:text-white"><ArrowLeft size={16} /> Back to store</Link>
      </aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-ink/60" onClick={() => setOpen(false)} aria-hidden="true" />
          <aside className="pop absolute left-0 top-0 h-full w-72 overflow-y-auto bg-ink p-4 text-paper">
            <button onClick={() => setOpen(false)} aria-label="Close menu" className="mb-4 rounded p-1 hover:bg-white/10"><X size={20} /></button>
            {nav}
          </aside>
        </div>
      )}
      <div className="min-w-0 flex-1">
        <header className="no-print flex h-14 items-center justify-between border-b border-line bg-card px-4 sm:px-6">
          <button className="grid h-10 w-10 place-items-center rounded-lg hover:bg-ink/5 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={22} /></button>
          <p className="hidden text-sm text-ink-mute lg:block">Signed in as <span className="font-semibold text-ink">{user?.name}</span> <span className="chip ml-1 bg-pine-100 capitalize text-pine-800">{user?.role?.replace('_', ' ')}</span></p>
          <NotificationBell />
        </header>
        <main id="main" className="p-4 sm:p-6"><Outlet /></main>
      </div>
    </div>
  );
}
