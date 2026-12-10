import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { getSocket } from '../services/socket';

export default function MonitoringPage() {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [events, setEvents] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('');

  const loadData = useCallback(async () => {
    try {
      const eventQuery = categoryFilter
        ? `/monitoring/events?limit=30&activityCategory=${encodeURIComponent(categoryFilter)}`
        : '/monitoring/events?limit=30';

      const [alertRes, eventRes] = await Promise.all([
        api.get('/alerts?limit=30'),
        api.get(eventQuery),
      ]);
      setAlerts(alertRes.data || []);
      setEvents(eventRes.data || []);
    } catch {
      // Handled gracefully
    }
  }, [categoryFilter]);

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

  const updateAlertStatus = async (id, status) => {
    try {
      await api.patch(`/alerts/${id}/status`, { status });
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Monitoring & Emergency Alerts</h1>
        <p className="text-sm text-slate-500">
          Real-time fall alerts, response controls, and Explainable AI (XAI) detection logs
        </p>
      </div>

      <section className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="text-lg font-bold text-slate-800 mb-4">Emergency Alerts</h2>
        <div className="space-y-3">
          {alerts.map((a) => {
            const isPending = ['active', 'countdown'].includes(a.status);
            return (
              <div
                key={a._id}
                className="p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 text-xs font-bold rounded bg-red-100 text-red-700 uppercase">
                      {a.severity}
                    </span>
                    <span className="px-2 py-0.5 text-xs font-bold rounded bg-slate-100 text-slate-700 uppercase">
                      {a.status}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 mt-1">{a.message}</p>
                  <p className="text-xs text-slate-500">
                    User: {a.user?.name || 'N/A'} • {new Date(a.createdAt).toLocaleString()}
                  </p>
                </div>

                {isPending && (
                  <div className="flex gap-2">
                    {user?.role === 'user' ? (
                      <>
                        <button
                          onClick={() => updateAlertStatus(a._id, 'cancelled')}
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 hover:bg-slate-100 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => updateAlertStatus(a._id, 'false_alarm')}
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 hover:bg-slate-100 cursor-pointer"
                        >
                          False Alarm
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => updateAlertStatus(a._id, 'acknowledged')}
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800 cursor-pointer"
                        >
                          Acknowledge
                        </button>
                        <button
                          onClick={() => updateAlertStatus(a._id, 'resolved')}
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-green-600 text-white hover:bg-green-700 cursor-pointer"
                        >
                          Resolve
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          {alerts.length === 0 && (
            <p className="text-sm text-slate-500">No emergency alerts found.</p>
          )}
        </div>
      </section>

      <section className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <h2 className="text-lg font-bold text-slate-800">AI Monitoring Events</h2>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
          >
            <option value="">All Categories</option>
            <option value="Normal Activity">Normal Activity</option>
            <option value="Potential Fall">Potential Fall</option>
            <option value="Abnormal Movement">Abnormal Movement</option>
            <option value="Prolonged Inactivity">Prolonged Inactivity</option>
          </select>
        </div>

        <div className="space-y-3">
          {events.map((ev) => (
            <div key={ev._id} className="p-4 rounded-xl border border-slate-200">
              <div className="flex flex-wrap justify-between gap-2">
                <span className="font-bold text-sm text-slate-900">{ev.activityCategory}</span>
                <span className="text-xs font-semibold text-blue-700">
                  {Math.round((ev.confidenceScore || 0) * 100)}% confidence
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                User: {ev.user?.name || 'N/A'} • Camera: {ev.cameraId} •{' '}
                {new Date(ev.detectedAt).toLocaleString()}
              </p>
              {ev.xaiExplanation?.summary && (
                <div className="mt-2 p-2.5 rounded-lg bg-teal-50 text-xs text-teal-900">
                  <span className="font-bold">XAI Reason:</span> {ev.xaiExplanation.summary}
                </div>
              )}
            </div>
          ))}
          {events.length === 0 && (
            <p className="text-sm text-slate-500">No monitoring events recorded.</p>
          )}
        </div>
      </section>
    </div>
  );
}
