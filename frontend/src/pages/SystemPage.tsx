import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Trash2, Activity, Database, KeyRound } from 'lucide-react';
import { healthApi, sessionsApi } from '../api/services';
import { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import type { HealthResponse, MetricsResponse, SessionRecord } from '../types/api';

export function SystemPage() {
  const { showToast } = useToast();

  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [readiness, setReadiness] = useState<HealthResponse | null>(null);
  const [metrics, setMetrics] = useState<MetricsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [s, h, r, m] = await Promise.all([
        sessionsApi.list(),
        healthApi.health(),
        healthApi.readiness(),
        healthApi.metrics(),
      ]);
      setSessions(s);
      setHealth(h);
      setReadiness(r);
      setMetrics(m);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load system status'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleRevoke = async (session: SessionRecord) => {
    if (!window.confirm('Revoke this refresh session?')) return;
    try {
      await sessionsApi.remove(session.id);
      showToast('Session revoked', 'success');
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to revoke session'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Sessions &amp; Health</h1>
          <p className="text-sm text-slate-400 mt-1">
            Monitor FastAPI metrics, PostgreSQL readiness, and active refresh sessions
          </p>
        </div>

        <button
          onClick={loadAll}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 transition self-start"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Health & Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center justify-between text-sm text-slate-400">
            <span>API Health</span>
            <Activity className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-xl font-bold text-white capitalize">
            {health?.status || '—'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center justify-between text-sm text-slate-400">
            <span>DB Readiness</span>
            <Database className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-2 text-xl font-bold text-white capitalize">
            {readiness?.database || '—'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Total Requests</p>
          <p className="mt-2 text-xl font-bold text-white">{metrics?.total_requests ?? 0}</p>
          <p className="text-xs text-slate-500 mt-1">
            4xx: {metrics?.total_client_errors ?? 0} · 5xx: {metrics?.total_server_errors ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Avg Latency</p>
          <p className="mt-2 text-xl font-bold text-white">
            {metrics?.average_response_time_ms ?? 0} ms
          </p>
        </div>
      </div>

      {/* Active Sessions */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900 overflow-hidden">
        <div className="flex items-center gap-2 px-6 py-4 border-b border-slate-800">
          <KeyRound className="h-4 w-4 text-indigo-400" />
          <h2 className="text-base font-semibold text-white">
            Active Refresh Sessions ({sessions.length})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950/60 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-6 py-3 font-medium">Session ID</th>
                <th className="px-6 py-3 font-medium">User ID</th>
                <th className="px-6 py-3 font-medium">Token Preview</th>
                <th className="px-6 py-3 font-medium">Expires At</th>
                <th className="px-6 py-3 font-medium text-right">Revoke</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {!loading && sessions.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-400">
                    No active sessions.
                  </td>
                </tr>
              )}
              {sessions.map((s) => (
                <tr key={s.id} className="hover:bg-slate-800/40 transition">
                  <td className="px-6 py-3.5 font-mono text-xs text-slate-300">{s.id}</td>
                  <td className="px-6 py-3.5 font-mono text-xs text-slate-400">{s.user_id}</td>
                  <td className="px-6 py-3.5 font-mono text-xs text-indigo-300">
                    {s.token_preview}
                  </td>
                  <td className="px-6 py-3.5 text-slate-300">
                    {new Date(s.expires_at).toLocaleString()}
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <button
                      onClick={() => handleRevoke(s)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-300 transition"
                      title="Revoke session"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
