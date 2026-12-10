import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function AssignmentsPage() {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [users, setUsers] = useState([]);
  const [caretakers, setCaretakers] = useState([]);
  const [userId, setUserId] = useState('');
  const [caretakerId, setCaretakerId] = useState('');
  const [notes, setNotes] = useState('');

  const loadData = useCallback(async () => {
    try {
      const assignRes = await api.get('/assignments?limit=50');
      setAssignments(assignRes.data || []);

      if (user?.role === 'admin' || user?.role === 'user') {
        const ctRes = await api.get('/caretakers?limit=50');
        setCaretakers(ctRes.data || []);
      }

      if (user?.role === 'admin') {
        const usersRes = await api.get('/users?role=user&limit=50');
        setUsers(usersRes.data || []);
      }
    } catch {
      // Handled gracefully
    }
  }, [user?.role]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/assignments', {
        ...(user?.role === 'admin' && userId ? { userId } : {}),
        caretakerId,
        notes: notes.trim() || undefined,
      });
      setNotes('');
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const updateStatus = async (id, payload) => {
    try {
      await api.patch(`/assignments/${id}/status`, payload);
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Caretaker Assignments</h1>
        <p className="text-sm text-slate-500">
          Manage caretaker requests, approvals, and active care status
        </p>
      </div>

      {(user?.role === 'admin' || user?.role === 'user') && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-xl border border-slate-200 p-6 grid grid-cols-1 md:grid-cols-4 gap-4 items-end"
        >
          {user?.role === 'admin' && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Elderly User
              </label>
              <select
                required
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
              >
                <option value="">Select user</option>
                {users.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Caretaker
            </label>
            <select
              required
              value={caretakerId}
              onChange={(e) => setCaretakerId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
            >
              <option value="">Select caretaker</option>
              {caretakers.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.user?.name || 'Caretaker'} ({c.availabilityStatus})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Schedule or care notes"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <button
            type="submit"
            className="py-2 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm cursor-pointer"
          >
            {user?.role === 'admin' ? 'Assign Caretaker' : 'Request Caretaker'}
          </button>
        </form>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
        {assignments.map((a) => (
          <div
            key={a._id}
            className="p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-4"
          >
            <div>
              <p className="text-sm font-bold text-slate-900">
                User: {a.user?.name || 'N/A'} → Caretaker: {a.caretaker?.user?.name || 'N/A'}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Status: <span className="font-semibold uppercase">{a.status}</span> • Care Status:{' '}
                <span className="font-semibold">{a.careStatus}</span>
              </p>
              {a.notes && <p className="text-xs text-slate-600 mt-1">{a.notes}</p>}
            </div>

            <div className="flex flex-wrap gap-2">
              {user?.role === 'admin' && a.status === 'pending' && (
                <>
                  <button
                    onClick={() => updateStatus(a._id, { status: 'active' })}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-teal-700 text-white cursor-pointer"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => updateStatus(a._id, { status: 'rejected' })}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-600 text-white cursor-pointer"
                  >
                    Reject
                  </button>
                </>
              )}

              {user?.role === 'caretaker' && a.status === 'active' && (
                <select
                  value={a.careStatus}
                  onChange={(e) => updateStatus(a._id, { careStatus: e.target.value })}
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                >
                  <option value="stable">Stable</option>
                  <option value="attention_needed">Attention Needed</option>
                  <option value="critical">Critical</option>
                  <option value="inactive">Inactive</option>
                </select>
              )}

              {(user?.role === 'admin' || user?.role === 'user') &&
                ['pending', 'active'].includes(a.status) && (
                  <button
                    onClick={() => updateStatus(a._id, { status: 'cancelled' })}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 hover:bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
            </div>
          </div>
        ))}
        {assignments.length === 0 && (
          <p className="text-sm text-slate-500">No assignments found.</p>
        )}
      </div>
    </div>
  );
}
