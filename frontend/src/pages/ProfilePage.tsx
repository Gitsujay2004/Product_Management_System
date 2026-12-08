import { useEffect, useState } from 'react';
import { ShieldCheck, UserCircle, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { usersApi } from '../api/services';
import { useAuth } from '../context/AuthContext';
import type { UserRecord } from '../types/api';

export function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserRecord | null>(null);

  useEffect(() => {
    usersApi.me().then(setProfile).catch(() => {});
  }, []);

  const current = profile || user;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">My Profile</h1>
        <p className="text-sm text-slate-400 mt-1">Authenticated account details</p>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
            <UserCircle className="h-8 w-8" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">{current?.username}</h2>
            <p className="text-sm text-slate-400">{current?.email}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-slate-800 bg-slate-950 p-4 text-sm">
          <div>
            <p className="text-xs text-slate-400">User ID</p>
            <p className="font-mono text-xs text-slate-200 mt-1 break-all">{current?.id}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Role</p>
            <p className="mt-1 inline-flex items-center gap-1.5 font-medium text-white uppercase text-xs">
              <ShieldCheck className="h-4 w-4 text-amber-400" />
              {current?.role}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Status</p>
            <p className="mt-1 text-emerald-300 font-medium">
              {current?.is_active ? 'Active' : 'Inactive'}
            </p>
          </div>
          {profile?.created_at && (
            <div>
              <p className="text-xs text-slate-400">Member Since</p>
              <p className="mt-1 text-slate-200">
                {new Date(profile.created_at).toLocaleDateString()}
              </p>
            </div>
          )}
        </div>

        <button
          onClick={handleLogout}
          className="inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-sm font-medium text-rose-200 hover:bg-rose-500/20 transition"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign out of this session</span>
        </button>
      </div>
    </div>
  );
}
