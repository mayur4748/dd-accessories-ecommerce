'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/store/auth';
import { PageHeader } from '@/components/PageHeader';

type Feedback = { text: string; ok: boolean } | null;

function Notice({ msg }: { msg: Feedback }) {
  if (!msg) return null;
  return (
    <p
      className={`rounded-lg px-3 py-2 text-sm ${
        msg.ok ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
      }`}
    >
      {msg.text}
    </p>
  );
}

export default function ProfilePage() {
  const { user, loadMe } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [msg, setMsg] = useState<Feedback>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '' });
  const [pwdMsg, setPwdMsg] = useState<Feedback>(null);
  const [savingPwd, setSavingPwd] = useState(false);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setSavingProfile(true);
    try {
      await api.patch('/users/me', { name, phone });
      await loadMe();
      setMsg({ text: 'Profile updated', ok: true });
    } catch (err) {
      setMsg({ text: err instanceof Error ? err.message : 'Update failed', ok: false });
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdMsg(null);
    setSavingPwd(true);
    try {
      await api.post('/users/me/password', pwd);
      setPwd({ currentPassword: '', newPassword: '' });
      setPwdMsg({ text: 'Password changed', ok: true });
    } catch (err) {
      setPwdMsg({ text: err instanceof Error ? err.message : 'Change failed', ok: false });
    } finally {
      setSavingPwd(false);
    }
  };

  const initials =
    (user?.name || user?.email || '?')
      .split(' ')
      .map((p) => p[0])
      .filter(Boolean)
      .slice(0, 2)
      .join('')
      .toUpperCase() || '?';
  const role = (user as { role?: string } | null)?.role;

  return (
    <div>
      <PageHeader title="Profile" crumbs={[{ label: 'Dashboard', href: '/dashboard' }]} bleed={false} />

      {/* Identity summary */}
      <div className="card mb-6 flex items-center gap-4 p-5">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xl font-bold text-white">
          {initials}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-lg font-bold">{user?.name || 'Your account'}</p>
            {role && (
              <span className="badge bg-brand-50 capitalize text-brand-700">{role}</span>
            )}
          </div>
          <p className="truncate text-sm text-ink-soft">{user?.email}</p>
          {user?.phone && <p className="text-sm text-ink-soft">{user.phone}</p>}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Personal details */}
        <form onSubmit={saveProfile} className="card space-y-4 p-6">
          <div>
            <h2 className="font-bold">Personal details</h2>
            <p className="text-xs text-ink-soft">Update your name and contact number.</p>
          </div>
          <Notice msg={msg} />
          <div>
            <label className="label">Full name</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="label">Email</label>
            <input className="input bg-gray-50" value={user?.email || ''} disabled />
            <p className="mt-1 text-xs text-ink-soft">Email can’t be changed. Contact support if needed.</p>
          </div>
          <div>
            <label className="label">Phone</label>
            <input className="input" value={phone || ''} onChange={(e) => setPhone(e.target.value)} placeholder="+91 90000 00000" />
          </div>
          <button disabled={savingProfile} className="btn-primary">
            {savingProfile ? 'Saving…' : 'Save changes'}
          </button>
        </form>

        {/* Change password */}
        <form onSubmit={savePassword} className="card h-fit space-y-4 p-6">
          <div>
            <h2 className="font-bold">Change password</h2>
            <p className="text-xs text-ink-soft">Choose a strong password of at least 8 characters.</p>
          </div>
          <Notice msg={pwdMsg} />
          <div>
            <label className="label">Current password</label>
            <input type="password" className="input" value={pwd.currentPassword} onChange={(e) => setPwd((p) => ({ ...p, currentPassword: e.target.value }))} required />
          </div>
          <div>
            <label className="label">New password</label>
            <input type="password" minLength={8} className="input" value={pwd.newPassword} onChange={(e) => setPwd((p) => ({ ...p, newPassword: e.target.value }))} required />
          </div>
          <button disabled={savingPwd} className="btn-primary">
            {savingPwd ? 'Updating…' : 'Update password'}
          </button>
        </form>
      </div>
    </div>
  );
}
