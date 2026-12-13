import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="no-print mt-16 text-white">
      <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="block w-full bg-navy-600 py-3 text-center text-sm font-semibold hover:bg-navy-700">Back to top</button>
      <div className="bg-navy-700">
        <div className="container-x grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <nav aria-label="Get to know us">
            <h2 className="font-bold">Get to know us</h2>
            <ul className="mt-3 space-y-2 text-sm text-white/75">
              <li><Link className="hover:text-white hover:underline" to="/">About ApnaMart</Link></li>
              <li><Link className="hover:text-white hover:underline" to="/products?sort=newest">New arrivals</Link></li>
              <li><Link className="hover:text-white hover:underline" to="/products?sort=rating">Top rated</Link></li>
            </ul>
          </nav>
          <nav aria-label="Make money with us">
            <h2 className="font-bold">Make money with us</h2>
            <ul className="mt-3 space-y-2 text-sm text-white/75">
              <li><Link className="hover:text-white hover:underline" to="/sell">Sell on ApnaMart</Link></li>
              <li><Link className="hover:text-white hover:underline" to="/seller">Seller Center</Link></li>
              <li><Link className="hover:text-white hover:underline" to="/sell">Get paid with JazzCash & Easypaisa</Link></li>
            </ul>
          </nav>
          <nav aria-label="Let us help you">
            <h2 className="font-bold">Let us help you</h2>
            <ul className="mt-3 space-y-2 text-sm text-white/75">
              <li><Link className="hover:text-white hover:underline" to="/track">Track your order</Link></li>
              <li><Link className="hover:text-white hover:underline" to="/orders">Your orders</Link></li>
              <li><Link className="hover:text-white hover:underline" to="/account/payments">Saved cards</Link></li>
              <li><Link className="hover:text-white hover:underline" to="/profile">Your account</Link></li>
            </ul>
          </nav>
          <div>
            <h2 className="font-bold">Pay your way</h2>
            <p className="mt-3 text-sm text-white/75">Debit and credit cards, or cash on delivery anywhere in Pakistan.</p>
          </div>
        </div>
      </div>
      <div className="bg-navy py-6 text-center">
        <p className="font-display text-2xl font-extrabold">Apna<span className="text-sun">Mart</span></p>
        <p className="mt-1 text-xs text-white/60">&copy; {new Date().getFullYear()} ApnaMart.</p>
      </div>
    </footer>
  );
}
