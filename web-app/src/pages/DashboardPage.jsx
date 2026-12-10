import { useCallback, useEffect, useState } from 'react';
import { Activity, AlertTriangle, ClipboardCheck, ShieldAlert, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { getSocket } from '../services/socket';

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [summary, setSummary] = useState(null);
  const [alerts, setAlerts] = useState([]);

  const loadData = useCallback(async () => {
    try {
      const [sumRes, alertRes] = await Promise.all([
        api.get('/monitoring/summary?period=weekly'),
        api.get('/alerts?limit=5'),
      ]);
      setSummary(sumRes.data);
      setAlerts(alertRes.data || []);

      if (user?.role === 'admin') {
        const statsRes = await api.get('/users/stats/overview');
        setStats(statsRes.data);
      }
    } catch {
      // Gracefully handled
    }
  }, [user?.role]);

  useEffect(() => {
    loadData();
    const socket = getSocket();
    if (!socket) return undefined;

    const refresh = () => loadData();
    socket.on('alert:new', refresh);
    socket.on('alert:status_updated', refresh);
    socket.on('alert:escalated', refresh);

    return () => {
      socket.off('alert:new', refresh);
      socket.off('alert:status_updated', refresh);
      socket.off('alert:escalated', refresh);
    };
  }, [loadData]);

  const sendSos = async () => {
    try {
      await api.post('/alerts', {
        severity: 'critical',
        status: 'active',
        message: 'Manual SOS triggered from web portal',
      });
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {user?.name}
          </h1>
          <p className="text-sm text-slate-500">
            Real-time overview of elderly care monitoring and alerts
          </p>
        </div>

        {user?.role === 'user' && (
          <button
            onClick={sendSos}
            className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <ShieldAlert className="w-5 h-5" />
            Trigger Emergency SOS
          </button>
        )}
      </div>

      {user?.role === 'admin' && stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={Users} label="Total Users" value={stats.totalUsers} color="teal" />
          <StatCard icon={ClipboardCheck} label="Active Assignments" value={stats.activeAssignments} color="blue" />
          <StatCard icon={AlertTriangle} label="Active Alerts" value={stats.activeAlerts} color="red" />
          <StatCard icon={Activity} label="Monitoring Events" value={stats.totalMonitoringEvents} color="amber" />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="text-lg font-bold text-slate-800 mb-4">
            Weekly Activity Summary ({summary?.totalEvents ?? 0} events)
          </h2>
          <div className="space-y-3">
            {(summary?.byCategory || []).map((cat) => (
              <div
                key={cat.category}
                className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0"
              >
                <span className="text-sm font-medium text-slate-700">{cat.category}</span>
                <span className="text-sm font-bold text-teal-700">
                  {cat.count} ({Math.round((cat.avgConfidence || 0) * 100)}% avg conf.)
                </span>
              </div>
            ))}
            {(!summary?.byCategory || summary.byCategory.length === 0) && (
              <p className="text-sm text-slate-500">No monitoring events recorded this week.</p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="text-lg font-bold text-slate-800 mb-4">Recent Emergency Alerts</h2>
          <div className="space-y-3">
            {alerts.map((a) => (
              <div
                key={a._id}
                className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-start justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-800">{a.message}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {a.user?.name || 'User'} • {new Date(a.createdAt).toLocaleString()}
                  </p>
                </div>
                <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-red-100 text-red-700 uppercase">
                  {a.status}
                </span>
              </div>
            ))}
            {alerts.length === 0 && (
              <p className="text-sm text-slate-500">No emergency alerts recorded.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color }) {
  const colorMap = {
    teal: 'bg-teal-50 text-teal-700',
    blue: 'bg-blue-50 text-blue-700',
    red: 'bg-red-50 text-red-700',
    amber: 'bg-amber-50 text-amber-700',
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 flex items-center gap-4">
      <div className={`p-3 rounded-xl ${colorMap[color] || colorMap.teal}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <p className="text-xs font-medium text-slate-500 uppercase">{label}</p>
        <p className="text-2xl font-extrabold text-slate-900">{value}</p>
      </div>
    </div>
  );
}
