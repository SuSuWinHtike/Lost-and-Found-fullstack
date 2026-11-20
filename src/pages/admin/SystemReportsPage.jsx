import React, { useCallback, useEffect, useState } from 'react';
import dashboardService from '../../services/dashboardService';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { FileSpreadsheet, Printer, RefreshCw } from 'lucide-react';

const csvCell = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;

const SystemReportsPage = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStats = useCallback(async () => {
    try {
      setStats(await dashboardService.getAdminDashboardStats());
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load system analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const totals = stats?.totals || {};
  const regions = stats?.regional_distribution || [];
  const monthlyActivity = stats?.monthly_activity || [];
  const reportTotal = (Number(totals.lost_reports) || 0) + (Number(totals.found_reports) || 0);
  const reunited = Number(totals.reunited_pets) || 0;
  const resolutionRate = reportTotal ? Math.round((reunited / reportTotal) * 100) : 0;

  const exportRows = [
    ['Report type', 'Period / region', 'Lost reports', 'Found reports', 'Total reports', 'Active reports', 'Reunited reports'],
    ...monthlyActivity.map((item) => [
      'Monthly activity',
      item.month,
      Number(item.Lost) || 0,
      Number(item.Found) || 0,
      (Number(item.Lost) || 0) + (Number(item.Found) || 0),
      '',
      Number(item.Reunited) || 0,
    ]),
    ...regions.map((region) => [
      'Regional activity',
      region.region,
      '',
      '',
      region.total,
      region.active,
      region.reunited,
    ]),
  ];

  const handleExportCsv = () => {
    const csv = exportRows.map((row) => row.map(csvCell).join(',')).join('\r\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `petlove-system-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => window.print();

  return (
    <div className="space-y-7 pb-16 print:space-y-4">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-800">
            Live database analytics
          </span>
          <h1 className="mt-2 text-2xl font-black tracking-tight text-stone-900 sm:text-3xl">System reports</h1>
          <p className="mt-1 text-sm leading-6 text-stone-500">Current report, reunification, and regional activity from the database.</p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <button type="button" onClick={loadStats} disabled={loading} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 text-sm font-bold text-stone-700 hover:bg-stone-50 disabled:opacity-60">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button type="button" onClick={handleExportCsv} disabled={!stats || loading} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 text-sm font-bold text-stone-700 hover:bg-stone-50 disabled:opacity-60">
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" /> Export CSV
          </button>
          <button type="button" onClick={handlePrint} disabled={!stats || loading} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-amber-500 px-4 text-sm font-bold text-white hover:bg-amber-600 disabled:opacity-60">
            <Printer className="h-4 w-4" /> Print / Save PDF
          </button>
        </div>
      </header>

      {error && (
        <div role="alert" className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between">
          <span>{error}</span>
          <button type="button" onClick={loadStats} className="font-bold underline underline-offset-2">Try again</button>
        </div>
      )}

      <section aria-label="System metrics" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Registered users', value: totals.total_users, caption: `${Number(totals.users_this_month) || 0} joined this month`, color: 'text-stone-900' },
          { label: 'Lost reports', value: totals.lost_reports, caption: 'All report statuses', color: 'text-rose-600' },
          { label: 'Found reports', value: totals.found_reports, caption: 'All report statuses', color: 'text-emerald-600' },
          { label: 'Reunited', value: totals.reunited_pets, caption: `${resolutionRate}% of all reports`, color: 'text-purple-700' },
        ].map((item) => (
          <article key={item.label} className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
            <p className="text-xs font-bold text-stone-500">{item.label}</p>
            <p className={`mt-2 text-2xl font-black ${item.color}`}>{loading ? '—' : (Number(item.value) || 0).toLocaleString()}</p>
            <p className="mt-1 text-[11px] text-stone-400">{loading ? 'Loading…' : item.caption}</p>
          </article>
        ))}
      </section>

      {loading && !stats ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">Loading analytics…</div>
      ) : stats ? (
        <>
          <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5">
              <h2 className="font-extrabold text-stone-900">Report activity — last six months</h2>
              <p className="mt-1 text-xs text-stone-500">Reports created and pets marked reunited per month.</p>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyActivity} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="reportArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="reunitedArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                  <XAxis dataKey="month" stroke="#78716c" fontSize={12} />
                  <YAxis allowDecimals={false} stroke="#78716c" fontSize={12} />
                  <Tooltip />
                  <Area type="monotone" dataKey="Lost" stackId="reports" stroke="#f59e0b" fill="url(#reportArea)" />
                  <Area type="monotone" dataKey="Found" stackId="reports" stroke="#f97316" fill="url(#reportArea)" />
                  <Area type="monotone" dataKey="Reunited" stroke="#10b981" fill="url(#reunitedArea)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-3 flex flex-wrap gap-4 text-xs font-medium text-stone-600">
              <span><i className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-amber-500" />Lost</span>
              <span><i className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-orange-500" />Found</span>
              <span><i className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-emerald-500" />Reunited</span>
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
            <div className="border-b border-stone-100 p-5">
              <h2 className="font-extrabold text-stone-900">Regional activity</h2>
              <p className="mt-1 text-xs text-stone-500">Counts are grouped by the region recorded on each pet report.</p>
            </div>
            {regions.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="bg-stone-50 text-xs font-bold uppercase tracking-wide text-stone-500">
                    <tr>
                      <th className="px-5 py-3">Region / state</th>
                      <th className="px-5 py-3">Reports</th>
                      <th className="px-5 py-3">Active search</th>
                      <th className="px-5 py-3">Reunited</th>
                      <th className="px-5 py-3">Reunification rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {regions.map((region) => (
                      <tr key={region.region}>
                        <td className="px-5 py-3 font-bold text-stone-800">{region.region}</td>
                        <td className="px-5 py-3 text-stone-600">{region.total}</td>
                        <td className="px-5 py-3 text-amber-700">{region.active}</td>
                        <td className="px-5 py-3 text-emerald-700">{region.reunited}</td>
                        <td className="px-5 py-3 font-bold text-purple-700">
                          {region.total ? `${Math.round((region.reunited / region.total) * 100)}%` : '0%'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="p-6 text-sm text-stone-500">No regional report data is available yet.</p>}
          </section>
        </>
      ) : (
        <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">Analytics are unavailable.</div>
      )}
    </div>
  );
};

export default SystemReportsPage;
