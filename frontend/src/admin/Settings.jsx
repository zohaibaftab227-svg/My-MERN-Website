import { useState } from 'react';
import { useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import { PageHeader } from './ui';
import { changePassword } from '../redux/authSlice';

const EMPTY_FORM = { currentPassword: '', newPassword: '', confirmPassword: '' };

export default function AdminSettings() {
  const dispatch = useDispatch();
  const [form, setForm] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState(false);

  const updateField = (field) => (event) => {
    setForm((value) => ({ ...value, [field]: event.target.value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (form.newPassword !== form.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }

    setBusy(true);
    const result = await dispatch(changePassword(form));
    setBusy(false);
    if (changePassword.fulfilled.match(result)) {
      setForm(EMPTY_FORM);
      toast.success(result.payload.message || 'Password changed');
    } else {
      toast.error(result.payload || 'Could not change password');
    }
  };

  return (
    <div className="max-w-3xl">
      <PageHeader title="Owner settings" subtitle="Manage your superadmin account security." />
      <form onSubmit={submit} className="panel max-w-xl space-y-4 p-6">
        <div>
          <label className="label" htmlFor="current-password">Current password</label>
          <input
            id="current-password"
            className="input"
            type="password"
            autoComplete="current-password"
            value={form.currentPassword}
            onChange={updateField('currentPassword')}
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="new-password">New password</label>
          <input
            id="new-password"
            className="input"
            type="password"
            autoComplete="new-password"
            minLength={12}
            value={form.newPassword}
            onChange={updateField('newPassword')}
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="confirm-password">Confirm new password</label>
          <input
            id="confirm-password"
            className="input"
            type="password"
            autoComplete="new-password"
            minLength={12}
            value={form.confirmPassword}
            onChange={updateField('confirmPassword')}
            required
          />
        </div>
        <p className="text-sm text-ink-mute">
          Use 12 or more characters (up to 72 UTF-8 bytes) and at least 3 types: lowercase, uppercase, number, and symbol.
          Changing your password signs out other active sessions.
        </p>
        <button className="btn-primary" type="submit" disabled={busy}>
          {busy ? 'Updating...' : 'Change password'}
        </button>
      </form>
    </div>
  );
}
