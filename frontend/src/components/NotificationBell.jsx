import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { readNotification, readAllNotifications } from '../redux/notificationSlice';
import { timeAgo } from '../utils/format';

export default function NotificationBell({ dark = false }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const items = useSelector((s) => s.notifications.items);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const unread = items.filter((n) => !n.isRead).length;

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const openItem = (n) => {
    if (!n.isRead) dispatch(readNotification(n._id));
    setOpen(false);
    if (n.link) navigate(n.link);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        aria-expanded={open}
        aria-haspopup="true"
        className={`relative grid h-10 w-10 place-items-center rounded-lg ${dark ? 'text-white hover:bg-white/10' : 'hover:bg-ink/5'}`}
      >
        <Bell size={20} />
        {unread > 0 && (
          <span className="absolute right-0.5 top-0.5 grid h-4 min-w-[1rem] place-items-center rounded-full bg-brick-600 px-1 text-[10px] font-bold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="pop absolute right-0 z-40 mt-2 w-[min(22rem,90vw)] rounded-xl border border-line bg-card shadow-lift">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="text-base font-bold">Notifications</h2>
            <button
              onClick={() => dispatch(readAllNotifications())}
              disabled={!unread}
              className="inline-flex items-center gap-1 text-xs font-semibold text-pine-700 hover:underline disabled:opacity-40"
            >
              <CheckCheck size={14} /> Mark all read
            </button>
          </div>
          <ul className="max-h-96 overflow-y-auto">
            {items.length === 0 && <li className="px-4 py-8 text-center text-sm text-ink-mute">You are all caught up.</li>}
            {items.slice(0, 30).map((n) => (
              <li key={n._id || n.createdAt}>
                <button onClick={() => openItem(n)} className={`block w-full border-b border-line/70 px-4 py-3 text-left hover:bg-paper ${n.isRead ? '' : 'bg-pine-50/70'}`}>
                  <div className="flex items-start gap-2">
                    {!n.isRead && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-pine-600" aria-hidden="true" />}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{n.title}</p>
                      <p className="line-clamp-2 text-xs text-ink-soft">{n.message}</p>
                      <p className="mt-0.5 text-[11px] text-ink-mute">{timeAgo(n.createdAt)}</p>
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
