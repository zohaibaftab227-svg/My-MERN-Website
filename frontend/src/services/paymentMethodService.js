import api from './api';
export const listMethods = () => api.get('/payment-methods').then((r) => r.data);
export const addMethod = (data) => api.post('/payment-methods', data).then((r) => r.data);
export const setDefaultMethod = (id) => api.put(`/payment-methods/${id}/default`).then((r) => r.data);
export const removeMethod = (id) => api.delete(`/payment-methods/${id}`).then((r) => r.data);
