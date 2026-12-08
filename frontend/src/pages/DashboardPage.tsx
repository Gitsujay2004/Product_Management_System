import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Tags, Users, Activity, ArrowUpRight, Database } from 'lucide-react';
import { categoriesApi, healthApi, productsApi, usersApi } from '../api/services';
import { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { HealthResponse, MetricsResponse, Product } from '../types/api';

export function DashboardPage() {
  const { isAdmin, user } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [totalProducts, setTotalProducts] = useState(0);
  const [totalCategories, setTotalCategories] = useState(0);
  const [totalUsers, setTotalUsers] = useState<number | null>(null);
  const [recentProducts, setRecentProducts] = useState<Product[]>([]);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [metrics, setMetrics] = useState<MetricsResponse | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      try {
        const [productsRes, categoriesRes, healthRes, metricsRes] = await Promise.all([
          productsApi.list({ page: 1, limit: 5, sort_by: 'created_at', sort_order: 'desc' }),
          categoriesApi.list(),
          healthApi.health(),
          healthApi.metrics(),
        ]);

        if (!active) return;
        setTotalProducts(productsRes.pagination.total);
        setRecentProducts(productsRes.data);
        setTotalCategories(categoriesRes.length);
        setHealth(healthRes);
        setMetrics(metricsRes);

        if (isAdmin) {
          const usersRes = await usersApi.list();
          if (active) setTotalUsers(usersRes.length);
        }
      } catch (err) {
        if (active) showToast(extractErrorMessage(err, 'Failed to load dashboard'), 'error');
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [isAdmin, showToast]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Welcome back, {user?.username}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Live catalogue and PostgreSQL backend overview
          </p>
        </div>

        <Link
          to="/products"
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 transition self-start"
        >
          <span>Browse Products</span>
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-400">Total Products</span>
            <Package className="h-5 w-5 text-indigo-400" />
          </div>
          <p className="mt-3 text-3xl font-bold text-white">
            {loading ? '—' : totalProducts}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-400">Categories</span>
            <Tags className="h-5 w-5 text-emerald-400" />
          </div>
          <p className="mt-3 text-3xl font-bold text-white">
            {loading ? '—' : totalCategories}
          </p>
        </div>

        {isAdmin ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-400">Registered Users</span>
              <Users className="h-5 w-5 text-amber-400" />
            </div>
            <p className="mt-3 text-3xl font-bold text-white">
              {loading || totalUsers === null ? '—' : totalUsers}
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-400">API Requests</span>
              <Activity className="h-5 w-5 text-amber-400" />
            </div>
            <p className="mt-3 text-3xl font-bold text-white">
              {loading || !metrics ? '—' : metrics.total_requests}
            </p>
          </div>
        )}

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-400">PostgreSQL Health</span>
            <Database className="h-5 w-5 text-sky-400" />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                health?.database === 'healthy' ? 'bg-emerald-400' : 'bg-rose-400'
              }`}
            />
            <span className="text-xl font-bold text-white capitalize">
              {loading ? 'Checking...' : health?.database || 'unknown'}
            </span>
          </div>
          {metrics && (
            <p className="text-xs text-slate-400 mt-1">
              Avg latency: {metrics.average_response_time_ms} ms
            </p>
          )}
        </div>
      </div>

      {/* Recent Products */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <h2 className="text-base font-semibold text-white">Latest Products</h2>
          <Link to="/products" className="text-xs font-medium text-indigo-400 hover:text-indigo-300">
            View all
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950/60 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-6 py-3 font-medium">Product</th>
                <th className="px-6 py-3 font-medium">SKU</th>
                <th className="px-6 py-3 font-medium">Price</th>
                <th className="px-6 py-3 font-medium">Stock</th>
                <th className="px-6 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {!loading && recentProducts.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-400">
                    No products found yet.
                  </td>
                </tr>
              )}
              {recentProducts.map((product) => (
                <tr key={product.id} className="hover:bg-slate-800/40 transition">
                  <td className="px-6 py-3.5 font-medium text-white">{product.name}</td>
                  <td className="px-6 py-3.5 text-slate-400 font-mono text-xs">{product.sku}</td>
                  <td className="px-6 py-3.5 text-slate-200">${product.price}</td>
                  <td className="px-6 py-3.5 text-slate-200">{product.stock}</td>
                  <td className="px-6 py-3.5">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        product.status.toLowerCase() === 'active'
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-slate-700 text-slate-300'
                      }`}
                    >
                      {product.status}
                    </span>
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
