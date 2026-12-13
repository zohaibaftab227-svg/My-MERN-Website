import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import { API_URL } from './api';
import { addNotification } from '../redux/notificationSlice';

let socket = null;

const socketOrigin = () =>
  import.meta.env.VITE_SOCKET_URL || API_URL.replace(/\/api\/?$/, '');

export function connectSocket(token, dispatch) {
  disconnectSocket();
  if (!token) return null;
  socket = io(socketOrigin(), { auth: { token }, transports: ['websocket', 'polling'] });
  socket.on('notification', (n) => {
    dispatch(addNotification(n));
    toast(n.title ? `${n.title}${n.message ? ' - ' + n.message : ''}` : n.message, { icon: '🔔' });
  });
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.off('notification');
    socket.disconnect();
    socket = null;
  }
}
