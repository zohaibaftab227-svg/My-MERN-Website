// All prices on ApnaMart are in Pakistani Rupees (PKR)
export const formatCurrency = (n) => `Rs ${Math.round(Number(n) || 0).toLocaleString('en-PK')}`;

export const formatDate = (d, withTime = false) => {
  if (!d) return '-';
  const date = new Date(d);
  if (isNaN(date)) return '-';
  return date.toLocaleDateString('en-GB', {
    year: 'numeric', month: 'short', day: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
};

export const timeAgo = (d) => {
  const diff = (Date.now() - new Date(d).getTime()) / 1000;
  if (isNaN(diff)) return '';
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
};

export const idOf = (v) => (v && typeof v === 'object' ? v._id : v);
export const productImage = (p) =>
  (p && p.images && p.images[0]) ||
  'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="#E7EAEA"/><path d="M130 150h140v110H130z M165 150v-20a35 35 0 0170 0v20" fill="none" stroke="#9AA3A3" stroke-width="10"/></svg>'
  );

export const roleHome = (role) =>
  role === 'superadmin' ? '/owner-console' : role === 'admin' ? '/admin' : role === 'inventory_manager' ? '/admin/inventory' : role === 'seller' ? '/seller' : '/';

export const isStaff = (role) => ['admin', 'superadmin', 'inventory_manager'].includes(role);
export const isAdminRole = (role) => ['admin', 'superadmin'].includes(role);
export const isSeller = (role) => role === 'seller';

export const toList = (data, key) => (Array.isArray(data) ? data : (key && data?.[key]) || []);

// Shipping rules (must match the backend constants)
export const FREE_SHIPPING_OVER = 5000;
export const SHIPPING_FEE = 250;

export const storeNameOf = (seller) => seller?.sellerProfile?.storeName || seller?.name || 'ApnaMart';
