import api from './api';
const d = (r) => r.data;
// users
export const getUsers = (params) => api.get('/users', { params }).then(d);
export const updateUserRole = (id, role) => api.put(`/users/${id}/role`, { role }).then(d);
export const updateUserStatus = (id, isActive) => api.put(`/users/${id}/status`, { isActive }).then(d);
export const deleteUser = (id) => api.delete(`/users/${id}`).then(d);
// coupons
export const getCoupons = () => api.get('/coupons').then(d);
export const createCoupon = (data) => api.post('/coupons', data).then(d);
export const updateCoupon = (id, data) => api.put(`/coupons/${id}`, data).then(d);
export const deleteCoupon = (id) => api.delete(`/coupons/${id}`).then(d);
// suppliers
export const getSuppliers = () => api.get('/suppliers').then(d);
export const createSupplier = (data) => api.post('/suppliers', data).then(d);
export const updateSupplier = (id, data) => api.put(`/suppliers/${id}`, data).then(d);
export const deleteSupplier = (id) => api.delete(`/suppliers/${id}`).then(d);
export const getSupplierHistory = (id) => api.get(`/suppliers/${id}/history`).then(d);
export const addSupplierPayment = (id, data) => api.post(`/suppliers/${id}/payments`, data).then(d);
export const getSupplierStockReport = () => api.get('/suppliers/reports/stock').then(d);
// purchase orders
export const getPurchaseOrders = () => api.get('/purchase-orders').then(d);
export const createPurchaseOrder = (data) => api.post('/purchase-orders', data).then(d);
export const receivePurchaseOrder = (id) => api.put(`/purchase-orders/${id}/receive`).then(d);
export const cancelPurchaseOrder = (id) => api.put(`/purchase-orders/${id}/cancel`).then(d);
// inventory
export const getInventory = () => api.get('/inventory').then(d);
export const getInventoryLogs = (params) => api.get('/inventory/logs', { params }).then(d);
export const adjustInventory = (data) => api.post('/inventory/adjust', data).then(d);
export const getLowStock = () => api.get('/inventory/low-stock').then(d);
export const getExpiring = (days = 30) => api.get('/inventory/expiring', { params: { days } }).then(d);
export const getMovementReport = (params) => api.get('/inventory/movement-report', { params }).then(d);
export const getPredictions = () => api.get('/inventory/predictions').then(d);
export const getWarehouses = () => api.get('/warehouses').then(d);
export const createWarehouse = (data) => api.post('/warehouses', data).then(d);
// analytics
export const getDashboard = () => api.get('/analytics/dashboard').then(d);
export const getSales = (period) => api.get('/analytics/sales', { params: { period } }).then(d);
export const getProfitable = () => api.get('/analytics/profitable').then(d);
export const getSlowMoving = () => api.get('/analytics/slow-moving').then(d);
export const getComparison = () => api.get('/analytics/comparison').then(d);
// notifications
export const getNotifications = () => api.get('/notifications').then(d);
export const markNotificationRead = (id) => api.put(`/notifications/${id}/read`).then(d);
export const markAllNotificationsRead = () => api.put('/notifications/read-all').then(d);
