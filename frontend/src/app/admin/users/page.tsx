'use client';

import { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';
import type { User } from '@/lib/types';
import { formatDate } from '@/lib/format';

interface AdminUser extends User {
  is_active: boolean;
}

export default function AdminUsers() {
  const [users, setUsers] = useState<AdminUser[]>([]);

  const load = useCallback(async () => {
    const d = await api.get<{ users: AdminUser[] }>('/admin/users?limit=50');
    setUsers(d.users);
  }, []);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  const toggle = async (u: AdminUser) => {
    await api.patch(`/admin/users/${u.id}/active`, { is_active: !u.is_active });
    await load();
  };

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Users</h1>
      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-100 text-ink-soft">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Email</th>
              <th className="p-3">Role</th>
              <th className="p-3">Joined</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-gray-50">
                <td className="p-3 font-medium">{u.name}</td>
                <td className="p-3">{u.email}</td>
                <td className="p-3">
                  <span className={`badge ${u.role === 'admin' ? 'bg-brand-100 text-brand-700' : 'bg-gray-100 text-gray-600'}`}>
                    {u.role}
                  </span>
                </td>
                <td className="p-3">{formatDate(u.created_at)}</td>
                <td className="p-3">
                  <span className={`badge ${u.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {u.is_active ? 'Active' : 'Disabled'}
                  </span>
                </td>
                <td className="p-3 text-right">
                  {u.role !== 'admin' && (
                    <button onClick={() => toggle(u)} className="text-brand-700 hover:underline">
                      {u.is_active ? 'Disable' : 'Enable'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
