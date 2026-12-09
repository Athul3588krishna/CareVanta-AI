import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ClipboardList,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getSocket } from '../services/socket';

export default function Layout() {
  const { user, logout } = useAuth();
  const [liveAlert, setLiveAlert] = useState(null);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return undefined;

    const onAlert = (alert) => {
      setLiveAlert(alert);
    };

    socket.on('alert:new', onAlert);
    socket.on('alert:escalated', onAlert);

    return () => {
      socket.off('alert:new', onAlert);
      socket.off('alert:escalated', onAlert);
    };
  }, []);

  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/monitoring', label: 'Monitoring & Alerts', icon: AlertTriangle },
    { to: '/medical', label: 'Medical Records', icon: HeartPulse },
    { to: '/assignments', label: 'Assignments', icon: ClipboardList },
    ...(user?.role === 'admin'
      ? [{ to: '/users', label: 'Users & Caretakers', icon: Users }]
      : []),
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col">
        <div className="p-6 border-b border-slate-200">
          <div className="flex items-center gap-2 text-teal-700 font-extrabold text-xl">
            <Activity className="w-6 h-6" />
            <span>CareVanta AI</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">Intelligent Elderly Care</p>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                    isActive
                      ? 'bg-teal-50 text-teal-700'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200">
          <div className="mb-3">
            <p className="text-sm font-semibold text-slate-800 truncate">{user?.name}</p>
            <span className="inline-block mt-1 px-2 py-0.5 text-xs font-semibold rounded-full bg-teal-100 text-teal-800 uppercase">
              {user?.role}
            </span>
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-semibold text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0">
        {liveAlert && (
          <div className="bg-red-600 text-white px-6 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <AlertTriangle className="w-4 h-4" />
              <span>
                Live Alert ({liveAlert.severity?.toUpperCase()}): {liveAlert.message}
              </span>
            </div>
            <button
              onClick={() => setLiveAlert(null)}
              className="text-xs underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="p-6 md:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
