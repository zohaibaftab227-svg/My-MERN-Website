import { useEffect } from 'react';
import { Routes, Route, Outlet, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AdminLayout from './components/AdminLayout';
import ProtectedRoute from './components/ProtectedRoute';
import { fetchCart } from './redux/cartSlice';
import { fetchWishlist, resetWishlist } from './redux/wishlistSlice';
import { fetchNotifications, resetNotifications } from './redux/notificationSlice';
import { fetchMe, logout } from './redux/authSlice';
import { connectSocket, disconnectSocket } from './services/socket';

import Home from './pages/Home';
import Products from './pages/Products';
import ProductDetails from './pages/ProductDetails';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Orders from './pages/Orders';
import OrderDetails from './pages/OrderDetails';
import Wishlist from './pages/Wishlist';
import Login from './pages/Login';
import Profile from './pages/Profile';
import NotFound from './pages/NotFound';
import OrderSuccess from './pages/OrderSuccess';
import Track from './pages/Track';
import PaymentMethods from './pages/PaymentMethods';
import Store from './pages/Store';
import SellerRegister from './pages/SellerRegister';

import Dashboard from './admin/Dashboard';
import ManageProducts from './admin/ManageProducts';
import ManageCategories from './admin/ManageCategories';
import ManageOrders from './admin/ManageOrders';
import ManageUsers from './admin/ManageUsers';
import ManageCoupons from './admin/ManageCoupons';
import Inventory from './admin/Inventory';
import Suppliers from './admin/Suppliers';
import PurchaseOrders from './admin/PurchaseOrders';
import Payments from './admin/Payments';
import Reports from './admin/Reports';
import Sellers from './admin/Sellers';
import AdminSettings from './admin/Settings';
import SellerLayout from './components/SellerLayout';
import SellerDashboard from './seller/Dashboard';
import SellerProducts from './seller/Products';
import SellerOrders from './seller/Orders';
import SellerInventory from './seller/Inventory';
import SellerPayments from './seller/Payments';
import SellerSettings from './seller/Settings';

function StoreLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main id="main" className="flex-1"><Outlet /></main>
      <Footer />
    </div>
  );
}

const ADMIN = ['admin', 'superadmin'];
const STAFF = ['admin', 'superadmin', 'inventory_manager'];
const OWNER = ['superadmin'];

const adminPages = () => (
  <>
    <Route index element={<ProtectedRoute roles={ADMIN}><Dashboard /></ProtectedRoute>} />
    <Route path="products" element={<ProtectedRoute roles={ADMIN}><ManageProducts /></ProtectedRoute>} />
    <Route path="categories" element={<ProtectedRoute roles={ADMIN}><ManageCategories /></ProtectedRoute>} />
    <Route path="orders" element={<ProtectedRoute roles={ADMIN}><ManageOrders /></ProtectedRoute>} />
    <Route path="sellers" element={<ProtectedRoute roles={OWNER}><Sellers /></ProtectedRoute>} />
    <Route path="settings" element={<ProtectedRoute roles={OWNER}><AdminSettings /></ProtectedRoute>} />
    <Route path="users" element={<ProtectedRoute roles={ADMIN}><ManageUsers /></ProtectedRoute>} />
    <Route path="coupons" element={<ProtectedRoute roles={ADMIN}><ManageCoupons /></ProtectedRoute>} />
    <Route path="payments" element={<ProtectedRoute roles={ADMIN}><Payments /></ProtectedRoute>} />
    <Route path="inventory" element={<Inventory />} />
    <Route path="suppliers" element={<Suppliers />} />
    <Route path="purchase-orders" element={<PurchaseOrders />} />
    <Route path="reports" element={<Reports />} />
    <Route path="*" element={<NotFound inAdmin />} />
  </>
);

export default function App() {
  const dispatch = useDispatch();
  const { token, user } = useSelector((s) => s.auth);
  const { pathname } = useLocation();

  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  useEffect(() => {
    const onUnauth = () => dispatch(logout());
    window.addEventListener('apnamart:unauthorized', onUnauth);
    return () => window.removeEventListener('apnamart:unauthorized', onUnauth);
  }, [dispatch]);

  useEffect(() => {
    if (token && user) {
      dispatch(fetchMe());
      dispatch(fetchCart());
      dispatch(fetchWishlist());
      dispatch(fetchNotifications());
      connectSocket(token, dispatch);
    } else {
      disconnectSocket();
      dispatch(fetchCart());
      dispatch(resetWishlist());
      dispatch(resetNotifications());
    }
    return () => disconnectSocket();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, dispatch]);

  return (
    <Routes>
      <Route element={<StoreLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/products" element={<Products />} />
        <Route path="/products/:id" element={<ProductDetails />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
        <Route path="/orders/:id" element={<ProtectedRoute><OrderDetails /></ProtectedRoute>} />
        <Route path="/wishlist" element={<ProtectedRoute><Wishlist /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/order-success" element={<OrderSuccess />} />
        <Route path="/account/payments" element={<ProtectedRoute><PaymentMethods /></ProtectedRoute>} />
        <Route path="/track" element={<Track />} />
        <Route path="/track/:trackingId" element={<Track />} />
        <Route path="/store/:id" element={<Store />} />
        <Route path="/sell" element={<SellerRegister />} />
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route path="/seller" element={<ProtectedRoute roles={['seller']}><SellerLayout /></ProtectedRoute>}>
        <Route index element={<SellerDashboard />} />
        <Route path="products" element={<SellerProducts />} />
        <Route path="orders" element={<SellerOrders />} />
        <Route path="inventory" element={<SellerInventory />} />
        <Route path="payments" element={<SellerPayments />} />
        <Route path="settings" element={<SellerSettings />} />
        <Route path="*" element={<NotFound inAdmin />} />
      </Route>

      <Route path="/admin" element={<ProtectedRoute roles={STAFF}><AdminLayout /></ProtectedRoute>}>
        {adminPages()}
      </Route>
      <Route path="/owner-console" element={<ProtectedRoute roles={OWNER}><AdminLayout basePath="/owner-console" /></ProtectedRoute>}>
        {adminPages()}
      </Route>
    </Routes>
  );
}
