'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/store/auth';
import { PageHeader } from '@/components/PageHeader';

export default function ProfilePage() {
  const { user, loadMe } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [msg, setMsg] = useState<string | null>(null);
  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '' });
  const [pwdMsg, setPwdMsg] = useState<string | null>(null);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      await api.patch('/users/me', { name, phone });
      await loadMe();
      setMsg('Profile updated');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdMsg(null);
    try {
      await api.post('/users/me/password', pwd);
      setPwd({ currentPassword: '', newPassword: '' });
      setPwdMsg('Password changed');
    } catch (err) {
      setPwdMsg(err instanceof Error ? err.message : 'Change failed');
    }
  };

  return (
    <div className="max-w-lg">
      <PageHeader title="Profile" crumbs={[{ label: 'Dashboard', href: '/dashboard' }]} bleed={false} />

      <form onSubmit={saveProfile} className="card space-y-4 p-6">
        <h2 className="font-bold">Personal details</h2>
        {msg && <p className="text-sm text-brand-700">{msg}</p>}
        <div>
          <label className="label">Full name</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="label">Email</label>
          <input className="input bg-gray-50" value={user?.email || ''} disabled />
        </div>
        <div>
          <label className="label">Phone</label>
          <input className="input" value={phone || ''} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <button className="btn-primary">Save changes</button>
      </form>

      <form onSubmit={savePassword} className="card mt-6 space-y-4 p-6">
        <h2 className="font-bold">Change password</h2>
        {pwdMsg && <p className="text-sm text-brand-700">{pwdMsg}</p>}
        <div>
          <label className="label">Current password</label>
          <input type="password" className="input" value={pwd.currentPassword} onChange={(e) => setPwd((p) => ({ ...p, currentPassword: e.target.value }))} required />
        </div>
        <div>
          <label className="label">New password</label>
          <input type="password" minLength={8} className="input" value={pwd.newPassword} onChange={(e) => setPwd((p) => ({ ...p, newPassword: e.target.value }))} required />
        </div>
        <button className="btn-primary">Update password</button>
      </form>
    </div>
  );
}
