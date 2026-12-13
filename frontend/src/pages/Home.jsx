import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Truck, Sparkles, Boxes } from 'lucide-react';
import { useSelector } from 'react-redux';
import ProductCard from '../components/ProductCard';
import Loader from '../components/Loader';
import useFetch from '../hooks/useFetch';
import { getProducts, getCategories, getRecommendedForMe } from '../services/productService';

const PERKS = [
  { icon: Truck, title: 'Free delivery', text: 'On orders over Rs 5,000' },
  { icon: ShieldCheck, title: 'Secure payments', text: 'Cards or cash on delivery' },
  { icon: Boxes, title: 'Track every order', text: 'A tracking ID for each parcel' },
  { icon: Sparkles, title: 'Trusted sellers', text: 'Shop from verified stores' },
];

export default function Home() {
  const user = useSelector((s) => s.auth.user);
  const newest = useFetch(() => getProducts({ sort: 'newest', limit: 8 }), [], { silent: true });
  const top = useFetch(() => getProducts({ sort: 'rating', limit: 4 }), [], { silent: true });
  const cats = useFetch(() => getCategories(), [], { silent: true });
  const rec = useFetch(() => (user ? getRecommendedForMe() : Promise.resolve([])), [user?._id], { silent: true });

  const roots = (cats.data || []).filter((c) => !c.parent);
  const recommended = (rec.data || []).slice(0, 4);

  return (
    <>
      <section className="border-b border-line bg-gradient-to-br from-navy to-navy-600 text-paper">
        <div className="container-x grid items-center gap-10 py-14 lg:grid-cols-2 lg:py-20">
          <div className="hero-in">
            <p className="chip bg-marigold-400 text-ink">Pakistan's marketplace</p>
            <h1 className="mt-4 text-5xl font-extrabold leading-[1.05] sm:text-6xl">Shop everything. <span className="text-sun">Sell anything.</span></h1>
            <p className="mt-5 max-w-lg text-lg text-paper/80">Electronics, fashion, home and more from independent sellers, with prices in PKR and tracked delivery to your door.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/products" className="btn-accent">Shop now <ArrowRight size={16} /></Link>
              <Link to="/sell" className="btn border border-paper/30 text-paper hover:bg-white/10">Become a seller</Link>
            </div>
          </div>
          <div className="hidden grid-cols-2 gap-3 lg:grid" aria-hidden="true">
            {(top.data?.products || []).slice(0, 4).map((p, i) => (
              <img key={p._id} src={p.images?.[0]} alt="" className={`aspect-square w-full rounded-2xl object-cover ${i % 2 ? 'translate-y-6' : ''}`} />
            ))}
          </div>
        </div>
      </section>

      <section className="container-x grid grid-cols-2 gap-4 py-8 lg:grid-cols-4">
        {PERKS.map((p) => (
          <div key={p.title} className="flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-marigold-100"><p.icon size={20} /></span>
            <div><p className="font-semibold">{p.title}</p><p className="text-xs text-ink-mute">{p.text}</p></div>
          </div>
        ))}
      </section>

      {roots.length > 0 && (
        <section className="container-x py-6">
          <h2 className="mb-4 text-2xl font-extrabold sm:text-3xl">Shop by category</h2>
          <div className="flex flex-wrap gap-2">
            {roots.map((c) => <Link key={c._id} to={`/products?category=${c._id}`} className="btn-outline">{c.name}</Link>)}
          </div>
        </section>
      )}

      {recommended.length > 0 && (
        <section className="container-x py-8">
          <h2 className="text-2xl font-extrabold sm:text-3xl">Recommended for you</h2>
          <p className="mb-5 mt-1 text-sm text-ink-soft">Based on what you browsed and bought.</p>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">{recommended.map((p) => <ProductCard key={p._id} product={p} />)}</div>
        </section>
      )}

      <section className="container-x py-4">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-navy p-6 text-white">
          <div><h2 className="text-2xl font-extrabold">Have something to sell?</h2><p className="text-sm text-white/75">Open your store, list products and get paid to JazzCash, Easypaisa or your bank.</p></div>
          <Link to="/sell" className="btn-accent">Start selling</Link>
        </div>
      </section>

      <section className="container-x py-8">
        <div className="mb-5 flex items-end justify-between">
          <h2 className="text-2xl font-extrabold sm:text-3xl">New arrivals</h2>
          <Link to="/products" className="text-sm font-semibold text-pine-700 hover:underline">View all</Link>
        </div>
        {newest.loading ? <Loader /> : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">{(newest.data?.products || []).map((p) => <ProductCard key={p._id} product={p} />)}</div>
        )}
      </section>
    </>
  );
}
