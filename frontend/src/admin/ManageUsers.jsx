import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import StatusBadge from '../components/StatusBadge';
import ConfirmDialog from '../components/ConfirmDialog';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import useFetch from '../hooks/useFetch';
import { deleteUser, getUsers, updateUserRole, updateUserStatus } from '../services/adminService';
import { getErrorMessage } from '../services/api';
import { formatDate } from '../utils/format';
import { PageHeader, TableWrap } from './ui';

const ROLES = ['customer', 'inventory_manager', 'admin', 'superadmin'];

export default function ManageUsers() {
  const me = useSelector((s) => s.auth.user);
  const isSuper = me?.role === 'superadmin';
  const [role, setRole] = useState('');
  const [search, setSearch] = useState('');
  const { data, loading, reload } = useFetch(() => getUsers({ role: role || undefined, search: search || undefined }), [role, search]);
  const [del, setDel] = useState(null);

  const run = async (fn, msg) => { try { await fn(); toast.success(msg); reload(); } catch (e) { toast.error(getErrorMessage(e)); } };
  const users = data || [];

  return (
    <div>
      <PageHeader title="Users" subtitle="Customers and staff accounts." actions={
        <>
          <input aria-label="Search users" className="input w-52" placeholder="Search name or email" value={search} onChange={(e) => setSearch(e.target.value)} />
          <select aria-label="Filter by role" className="input w-auto" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="">All roles</option>{ROLES.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
          </select>
        </>
      } />
      {loading ? <Loader /> : !users.length ? <EmptyState title="No users found" /> : (
        <TableWrap>
          <table className="tbl">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="font-semibold">{u.name}</td>
                  <td>{u.email}</td>
                  <td>
                    {isSuper && u._id !== me._id ? (
                      <select aria-label={`Role for ${u.name}`} className="input w-auto py-1.5" value={u.role} onChange={(e) => run(() => updateUserRole(u._id, e.target.value), 'Role updated')}>
                        {ROLES.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                      </select>
                    ) : <span className="chip bg-stone-200 capitalize">{u.role.replace('_', ' ')}</span>}
                  </td>
                  <td>{formatDate(u.createdAt)}</td>
                  <td><StatusBadge status={u.isActive ? 'active' : 'inactive'} /></td>
                  <td>
                    {u._id !== me._id && (
                      <div className="flex justify-end gap-1">
                        <button className="btn-outline btn-sm" onClick={() => run(() => updateUserStatus(u._id, !u.isActive), u.isActive ? 'User deactivated' : 'User activated')}>{u.isActive ? 'Deactivate' : 'Activate'}</button>
                        {isSuper && <button className="btn-ghost btn-sm text-brick-600" onClick={() => setDel(u)} aria-label={`Delete ${u.name}`}><Trash2 size={14} /></button>}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
      <ConfirmDialog open={!!del} danger title="Delete user?" message={`Permanently delete ${del?.name}?`} confirmLabel="Delete" onConfirm={() => { run(() => deleteUser(del._id), 'User deleted'); setDel(null); }} onCancel={() => setDel(null)} />
    </div>
  );
}
