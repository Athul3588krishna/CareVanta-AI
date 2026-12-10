import { useCallback, useEffect, useState } from 'react';
import api from '../services/api';

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [caretakers, setCaretakers] = useState([]);

  const loadAll = useCallback(async () => {
    try {
      const [usersRes, ctRes] = await Promise.all([
        api.get('/users?limit=50'),
        api.get('/caretakers?limit=50'),
      ]);
      setUsers(usersRes.data || []);
      setCaretakers(ctRes.data || []);
    } catch {
      // Handled gracefully
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const toggleUserActive = async (u) => {
    try {
      await api.patch(`/users/${u._id}`, { isActive: !u.isActive });
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const toggleCaretakerVerified = async (ct) => {
    try {
      await api.put('/caretakers/profile', {
        userId: ct.user?._id,
        isVerified: !ct.isVerified,
      });
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Users & Caretakers Management</h1>
        <p className="text-sm text-slate-500">
          Administer user accounts and verify caretaker profiles
        </p>
      </div>

      <section className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="text-lg font-bold text-slate-800 mb-4">Registered Users</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2.5 pr-4">Name</th>
                <th className="py-2.5 pr-4">Email</th>
                <th className="py-2.5 pr-4">Role</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="py-3 pr-4 font-medium text-slate-900">{u.name}</td>
                  <td className="py-3 pr-4 text-slate-600">{u.email}</td>
                  <td className="py-3 pr-4 uppercase text-xs font-bold text-teal-700">{u.role}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        u.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-3">
                    <button
                      onClick={() => toggleUserActive(u)}
                      className="px-3 py-1 text-xs font-semibold rounded border border-slate-300 hover:bg-slate-100 cursor-pointer"
                    >
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="text-lg font-bold text-slate-800 mb-4">Caretakers</h2>
        <div className="space-y-3">
          {caretakers.map((ct) => (
            <div
              key={ct._id}
              className="p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <p className="font-bold text-sm text-slate-900">{ct.user?.name || 'N/A'}</p>
                <p className="text-xs text-slate-500">
                  {ct.user?.email} • Availability: {ct.availabilityStatus}
                </p>
              </div>
              <button
                onClick={() => toggleCaretakerVerified(ct)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                  ct.isVerified
                    ? 'bg-green-100 text-green-800'
                    : 'bg-teal-700 text-white hover:bg-teal-800'
                }`}
              >
                {ct.isVerified ? 'Verified ✓' : 'Verify Caretaker'}
              </button>
            </div>
          ))}
          {caretakers.length === 0 && (
            <p className="text-sm text-slate-500">No caretakers registered.</p>
          )}
        </div>
      </section>
    </div>
  );
}
