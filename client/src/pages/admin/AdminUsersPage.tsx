import { useEffect, useState } from 'react';
import {
  fetchAdminUsers,
  updateUserRole,
  type AdminUser,
} from '../../services/adminApi';
import { useAppSelector } from '../../hooks/useAppDispatch';
import { selectUser } from '../../features/userAuth/userAuthSlice';

export default function AdminUsersPage() {
  const me = useAppSelector(selectUser);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load(q = search) {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminUsers({ page: 1, search: q || undefined });
      setUsers(data.users);
    } catch (err) {
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'Failed to load users'
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function changeRole(user: AdminUser, role: 'customer' | 'admin') {
    if (user.role === role) return;
    setBusyId(user.id);
    setError(null);
    try {
      const updated = await updateUserRole(user.id, role);
      setUsers((list) =>
        list.map((u) => (u.id === user.id ? { ...u, role: updated.role } : u))
      );
    } catch (err) {
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'Role update failed'
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-stone-900">Customers & roles</h2>
        <p className="text-sm text-stone-500">
          New accounts register as <strong>customer</strong>. Promote trusted users to{' '}
          <strong>admin</strong> here.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          load(search);
        }}
        className="flex gap-2"
      >
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search email or name…"
          className="w-full max-w-md rounded-lg border border-stone-300 px-3 py-2 text-sm"
        />
        <button type="submit" className="rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium">
          Search
        </button>
      </form>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white shadow-sm">
        {loading ? (
          <p className="p-5 text-sm text-stone-500">Loading…</p>
        ) : (
          <table className="min-w-full text-left text-sm">
            <thead className="border-b bg-stone-50 text-xs uppercase text-stone-500">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-stone-100">
                  <td className="px-4 py-3">
                    <p className="font-medium text-stone-900">
                      {u.firstName} {u.lastName}
                      {u.id === me?.id ? (
                        <span className="ml-2 text-xs text-amber-600">(you)</span>
                      ) : null}
                    </p>
                    <p className="text-xs text-stone-500">{u.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${
                        u.role === 'admin'
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-stone-100 text-stone-700'
                      }`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-stone-500">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={u.role}
                      disabled={busyId === u.id || u.id === me?.id}
                      onChange={(e) =>
                        changeRole(u, e.target.value as 'customer' | 'admin')
                      }
                      className="rounded-md border border-stone-300 px-2 py-1 text-sm disabled:opacity-50"
                    >
                      <option value="customer">customer</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
