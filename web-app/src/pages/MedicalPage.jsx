import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function MedicalPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState(
    user?.role === 'user' ? user._id : ''
  );
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState({
    bloodGroup: 'Unknown',
    allergies: '',
    chronicConditions: '',
    doctorNotes: '',
  });

  useEffect(() => {
    if (user?.role !== 'user') {
      api
        .get('/users?role=user&limit=50')
        .then((res) => {
          const list = res.data || [];
          setUsers(list);
          if (list.length > 0 && !selectedUserId) {
            setSelectedUserId(list[0]._id);
          }
        })
        .catch(() => {});
    }
  }, [user?.role, selectedUserId]);

  const loadRecords = useCallback(async () => {
    if (!selectedUserId) return;
    try {
      const res = await api.get(`/medical-records/${selectedUserId}`);
      setRecords(res.data || []);
    } catch {
      setRecords([]);
    }
  }, [selectedUserId]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedUserId) return;

    try {
      await api.post('/medical-records', {
        userId: selectedUserId,
        bloodGroup: form.bloodGroup,
        allergies: form.allergies.split(',').map((s) => s.trim()).filter(Boolean),
        chronicConditions: form.chronicConditions.split(',').map((s) => s.trim()).filter(Boolean),
        doctorNotes: form.doctorNotes.trim() || undefined,
      });
      setForm({ bloodGroup: 'Unknown', allergies: '', chronicConditions: '', doctorNotes: '' });
      loadRecords();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Medical Records</h1>
          <p className="text-sm text-slate-500">
            Securely view and update authorized medical history
          </p>
        </div>

        {user?.role !== 'user' && (
          <select
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
            className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm"
          >
            <option value="">Select User</option>
            {users.map((u) => (
              <option key={u._id} value={u._id}>
                {u.name} ({u.email})
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-xl border border-slate-200 p-6 space-y-4"
        >
          <h2 className="text-lg font-bold text-slate-800">Add Medical Record</h2>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Blood Group</label>
            <select
              value={form.bloodGroup}
              onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
            >
              {['Unknown', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Allergies (comma separated)
            </label>
            <input
              type="text"
              value={form.allergies}
              onChange={(e) => setForm({ ...form, allergies: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              placeholder="Penicillin, Peanuts"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Chronic Conditions (comma separated)
            </label>
            <input
              type="text"
              value={form.chronicConditions}
              onChange={(e) => setForm({ ...form, chronicConditions: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              placeholder="Hypertension, Diabetes"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Doctor Notes</label>
            <textarea
              rows={3}
              value={form.doctorNotes}
              onChange={(e) => setForm({ ...form, doctorNotes: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={!selectedUserId}
            className="w-full py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm disabled:opacity-50 cursor-pointer"
          >
            Save Medical Record
          </button>
        </form>

        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-6 space-y-3">
          <h2 className="text-lg font-bold text-slate-800">Medical History</h2>
          {records.map((rec) => (
            <div key={rec._id} className="p-4 rounded-xl border border-slate-200 space-y-1">
              <div className="flex justify-between items-center">
                <span className="font-bold text-teal-700 text-sm">
                  Blood Group: {rec.bloodGroup}
                </span>
                <span className="text-xs text-slate-500">
                  {new Date(rec.recordedAt || rec.createdAt).toLocaleDateString()}
                </span>
              </div>
              <p className="text-sm text-slate-700">
                <span className="font-semibold">Allergies:</span>{' '}
                {(rec.allergies || []).join(', ') || 'None'}
              </p>
              <p className="text-sm text-slate-700">
                <span className="font-semibold">Conditions:</span>{' '}
                {(rec.chronicConditions || []).join(', ') || 'None'}
              </p>
              {rec.doctorNotes && (
                <p className="text-sm text-slate-600">
                  <span className="font-semibold">Notes:</span> {rec.doctorNotes}
                </p>
              )}
            </div>
          ))}
          {records.length === 0 && (
            <p className="text-sm text-slate-500">No medical records found for this user.</p>
          )}
        </div>
      </div>
    </div>
  );
}
