import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ChevronDown, Heart, LogOut, MapPin, Menu, Search, ShoppingCart, Store, X } from 'lucide-react';
import NotificationBell from './NotificationBell';
import { logout } from '../redux/authSlice';
import { resetCart } from '../redux/cartSlice';
import { resetWishlist } from '../redux/wishlistSlice';
import { resetNotifications } from '../redux/notificationSlice';
import { disconnectSocket } from '../services/socket';
import { getCategories } from '../services/productService';
import { roleHome } from '../utils/format';

export default function Navbar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSelector((s) => s.auth.user);
  const cartCount = useSelector((s) => s.cart.items.reduce((n, i) => n + i.quantity, 0));
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [cats, setCats] = useState([]);
  const [menu, setMenu] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const uref = useRef(null);

  useEffect(() => { getCategories().then((c) => setCats(c.filter((x) => !x.parent))).catch(() => {}); }, []);
  useEffect(() => { setMenu(false); setUserMenu(false); }, [location.pathname]);
  useEffect(() => {
    const onDoc = (e) => { if (uref.current && !uref.current.contains(e.target)) setUserMenu(false); };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const search = (e) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (q.trim()) p.set('search', q.trim());
    if (cat) p.set('category', cat);
    navigate(`/products${p.toString() ? `?${p}` : ''}`);
    setMenu(false);
  };

  const doLogout = () => {
    disconnectSocket();
    dispatch(logout());
    dispatch(resetCart());
    dispatch(resetWishlist());
    dispatch(resetNotifications());
    navigate('/');
  };

  const first = user?.name?.split(' ')[0];
  const strip = ({ isActive }) => `whitespace-nowrap rounded px-2.5 py-1.5 text-sm hover:outline hover:outline-1 hover:outline-white ${isActive ? 'font-bold' : ''}`;
  const menuItem = 'block px-4 py-2 text-sm hover:bg-paper';

  return (
    <header className="no-print sticky top-0 z-30 text-white">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:text-ink">Skip to content</a>

      <div className="bg-navy">
        <div className="container-x flex h-16 items-center gap-2 sm:gap-4">
          <button className="grid h-10 w-10 place-items-center rounded hover:bg-white/10 lg:hidden" onClick={() => setMenu(!menu)} aria-label="Toggle menu" aria-expanded={menu}>
            {menu ? <X size={22} /> : <Menu size={22} />}
          </button>
          <Link to="/" className="flex items-baseline rounded px-1 font-display text-2xl font-extrabold tracking-tight" aria-label="ApnaMart home">
            Apna<span className="text-sun">Mart</span><span className="ml-0.5 text-[10px] font-semibold text-white/70">.pk</span>
          </Link>
          <div className="hidden items-center gap-1 rounded px-2 py-1 text-xs leading-tight text-white/80 xl:flex" aria-hidden="true">
            <MapPin size={16} /> <span>Deliver to<br /><span className="text-sm font-bold text-white">Pakistan</span></span>
          </div>

          <form onSubmit={search} role="search" className="hidden min-w-0 flex-1 overflow-hidden rounded-md bg-white text-ink focus-within:ring-2 focus-within:ring-sun md:flex">
            <label htmlFor="nav-cat" className="sr-only">Category</label>
            <select id="nav-cat" value={cat} onChange={(e) => setCat(e.target.value)} className="max-w-[9rem] border-r border-line bg-paper px-2 text-xs text-ink-soft focus:outline-none">
              <option value="">All</option>
              {cats.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
            <label htmlFor="nav-q" className="sr-only">Search ApnaMart</label>
            <input id="nav-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ApnaMart" className="min-w-0 flex-1 px-3 py-2.5 text-sm focus:outline-none" />
            <button className="grid w-12 place-items-center bg-sun text-ink hover:bg-orange-400" aria-label="Search"><Search size={20} /></button>
          </form>

          <div className="ml-auto flex items-center gap-1 sm:gap-2 md:ml-0">
            <div className="relative" ref={uref}>
              {user ? (
                <button onClick={() => setUserMenu(!userMenu)} aria-expanded={userMenu} aria-haspopup="true" className="rounded px-2 py-1 text-left text-xs leading-tight hover:outline hover:outline-1 hover:outline-white">
                  <span className="block text-white/80">Hello, {first}</span>
                  <span className="flex items-center gap-0.5 text-sm font-bold">Account <ChevronDown size={14} /></span>
                </button>
              ) : (
                <Link to="/login" className="block rounded px-2 py-1 text-xs leading-tight hover:outline hover:outline-1 hover:outline-white">
                  <span className="block text-white/80">Hello, sign in</span><span className="text-sm font-bold">Account</span>
                </Link>
              )}
              {userMenu && user && (
                <div className="pop absolute right-0 z-40 mt-2 w-60 overflow-hidden rounded-lg border border-line bg-white py-1 text-ink shadow-lift">
                  <p className="border-b border-line px-4 py-2 text-xs text-ink-mute">{user.email}</p>
                  {user.role === 'customer' && (<>
                    <Link className={menuItem} to="/orders">Your orders</Link>
                    <Link className={menuItem} to="/wishlist">Wishlist</Link>
                    <Link className={menuItem} to="/account/payments">Saved cards</Link>
                    <Link className={menuItem} to="/profile">Your profile</Link>
                    <Link className={`${menuItem} font-semibold text-pine-700`} to="/sell">Sell on ApnaMart</Link>
                  </>)}
                  {user.role === 'seller' && <Link className={`${menuItem} font-semibold text-pine-700`} to="/seller">Seller Center</Link>}
                  {(user.role === 'admin' || user.role === 'inventory_manager') && <Link className={`${menuItem} font-semibold text-pine-700`} to={roleHome(user.role)}>Admin panel</Link>}
                  <button className={`${menuItem} flex w-full items-center gap-2 border-t border-line text-left`} onClick={doLogout}><LogOut size={14} /> Sign out</button>
                </div>
              )}
            </div>
            {(!user || user.role === 'customer') && (
              <Link to="/orders" className="hidden rounded px-2 py-1 text-xs leading-tight hover:outline hover:outline-1 hover:outline-white sm:block">
                <span className="block text-white/80">Returns</span><span className="text-sm font-bold">& Orders</span>
              </Link>
            )}
            {user && <NotificationBell dark />}
            {user?.role === 'customer' && <Link to="/wishlist" className="hidden h-10 w-10 place-items-center rounded hover:bg-white/10 sm:grid" aria-label="Wishlist"><Heart size={20} /></Link>}
            {(!user || user.role === 'customer') && (
              <Link to="/cart" className="relative flex items-center gap-1 rounded px-2 py-1 hover:outline hover:outline-1 hover:outline-white" aria-label={`Cart, ${cartCount} items`}>
                <ShoppingCart size={26} />
                <span className="absolute -top-0.5 left-6 grid h-5 min-w-[1.25rem] place-items-center rounded-full bg-sun px-1 text-xs font-extrabold text-ink">{cartCount}</span>
                <span className="mt-2 hidden text-sm font-bold sm:block">Cart</span>
              </Link>
            )}
          </div>
        </div>
        <form onSubmit={search} role="search" className="container-x pb-3 md:hidden">
          <div className="flex overflow-hidden rounded-md bg-white text-ink">
            <label htmlFor="nav-q-m" className="sr-only">Search ApnaMart</label>
            <input id="nav-q-m" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ApnaMart" className="min-w-0 flex-1 px-3 py-2.5 text-sm focus:outline-none" />
            <button className="grid w-12 place-items-center bg-sun" aria-label="Search"><Search size={20} /></button>
          </div>
        </form>
      </div>

      <nav aria-label="Categories" className={`bg-navy-700 ${menu ? 'block' : 'hidden'} lg:block`}>
        <div className="container-x flex flex-col gap-0.5 py-1 lg:flex-row lg:items-center lg:overflow-x-auto">
          <NavLink to="/products" end className={strip}>All products</NavLink>
          {cats.map((c) => <NavLink key={c._id} to={`/products?category=${c._id}`} className={strip}>{c.name}</NavLink>)}
          <NavLink to="/products?sort=price_asc" className={strip}>Best prices</NavLink>
          <NavLink to="/track" className={strip}>Track order</NavLink>
          <NavLink to="/sell" className={`${strip} ml-auto flex items-center gap-1 font-semibold text-sun`}><Store size={15} /> Sell on ApnaMart</NavLink>
        </div>
      </nav>
    </header>
  );
}
