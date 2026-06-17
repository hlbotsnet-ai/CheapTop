'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';
import { formatUSD, formatDateTime } from '@/lib/utils';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import { Activity, Globe, MousePointer, TrendingUp, BarChart2, Calendar } from 'lucide-react';
import type { AnalyticsSummary } from '@/types';

interface AnalyticsEvent {
  id: string;
  type: string;
  page?: string;
  session_id?: string;
  created_at: string;
}

function StatCard({ icon: Icon, label, value, color }: {
  icon: React.ElementType; label: string; value: string | number; color: string;
}) {
  return (
    <Card className="flex items-center gap-4">
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${color}`}>
        <Icon size={20} className="text-white" />
      </div>
      <div className="min-w-0">
        <p className="text-sm text-slate-500">{label}</p>
        <p className="text-2xl font-bold text-slate-900 truncate">{value}</p>
      </div>
    </Card>
  );
}

export default function AnalyticsPage() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [eventsPage, setEventsPage] = useState(0);
  const PAGE_SIZE = 20;

  const qs = new URLSearchParams();
  if (from) qs.set('from', from);
  if (to) qs.set('to', to);
  const qsStr = qs.toString();

  const { data: summary, isLoading } = useQuery<AnalyticsSummary>({
    queryKey: ['analytics-summary', from, to],
    queryFn: () => api.get(`/api/v1/analytics/summary${qsStr ? `?${qsStr}` : ''}`),
  });

  const eventsQs = new URLSearchParams(qs);
  eventsQs.set('limit', String(PAGE_SIZE));
  eventsQs.set('offset', String(eventsPage * PAGE_SIZE));

  const { data: eventsData } = useQuery<{ data: AnalyticsEvent[]; total: number }>({
    queryKey: ['analytics-events', from, to, eventsPage],
    queryFn: () => api.get(`/api/v1/analytics/events?${eventsQs.toString()}`),
  });

  const totalEventsPages = Math.ceil((eventsData?.total ?? 0) / PAGE_SIZE);

  const chartData = (summary?.daily_pageviews ?? []).map((d) => ({
    date: d.date.slice(5),
    views: d.count,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-900">Analytics</h1>

        <Card padding={false}>
          <div className="flex items-center gap-2 px-4 py-2.5">
            <Calendar size={14} className="text-slate-400 shrink-0" />
            <input
              type="date"
              value={from}
              onChange={(e) => { setFrom(e.target.value); setEventsPage(0); }}
              className="text-sm text-slate-700 bg-transparent outline-none cursor-pointer"
            />
            <span className="text-slate-400 text-sm">→</span>
            <input
              type="date"
              value={to}
              onChange={(e) => { setTo(e.target.value); setEventsPage(0); }}
              className="text-sm text-slate-700 bg-transparent outline-none cursor-pointer"
            />
            {(from || to) && (
              <button
                onClick={() => { setFrom(''); setTo(''); setEventsPage(0); }}
                className="text-xs text-indigo-600 hover:underline ml-1"
              >
                Reset
              </button>
            )}
          </div>
        </Card>
      </div>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Spinner size="lg" className="text-indigo-600" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={Activity}     label="Tổng sự kiện"   value={(summary?.total_events ?? 0).toLocaleString('vi-VN')}   color="bg-indigo-600" />
            <StatCard icon={Globe}        label="Trang duy nhất" value={(summary?.unique_pages ?? 0).toLocaleString('vi-VN')}    color="bg-violet-600" />
            <StatCard icon={MousePointer} label="Sessions"       value={(summary?.unique_sessions ?? 0).toLocaleString('vi-VN')} color="bg-emerald-600" />
            <StatCard icon={TrendingUp}   label="Doanh thu (USD)" value={formatUSD(summary?.total_revenue ?? 0)}                color="bg-rose-500" />
          </div>

          {/* Pageviews chart */}
          <Card>
            <h2 className="mb-4 font-semibold text-slate-800 flex items-center gap-2">
              <BarChart2 size={16} /> Pageviews 30 ngày gần nhất
            </h2>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={chartData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="pvGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#6366f1" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 13 }}
                    labelStyle={{ color: '#475569', fontWeight: 600 }}
                    itemStyle={{ color: '#6366f1' }}
                  />
                  <Area type="monotone" dataKey="views" stroke="#6366f1" strokeWidth={2} fill="url(#pvGradient)" dot={false} activeDot={{ r: 4 }} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <p className="py-10 text-center text-sm text-slate-400">Chưa có dữ liệu pageview</p>
            )}
          </Card>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <h2 className="mb-4 font-semibold text-slate-800 flex items-center gap-2">
                <BarChart2 size={16} /> Theo loại sự kiện
              </h2>
              <div className="space-y-3">
                {summary?.events_by_type?.length ? summary.events_by_type.map((item) => {
                  const pct = summary.total_events ? Math.round((item.count / summary.total_events) * 100) : 0;
                  return (
                    <div key={item.type}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-slate-700 capitalize">{item.type}</span>
                        <span className="text-slate-500">{item.count.toLocaleString('vi-VN')}</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100">
                        <div className="h-2 rounded-full bg-indigo-500 transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                }) : <p className="text-sm text-slate-400">Chưa có dữ liệu</p>}
              </div>
            </Card>

            <Card>
              <h2 className="mb-4 font-semibold text-slate-800 flex items-center gap-2">
                <Globe size={16} /> Trang phổ biến
              </h2>
              <div className="space-y-2">
                {summary?.top_pages?.length ? summary.top_pages.slice(0, 10).map((item, i) => (
                  <div key={item.page} className="flex items-center gap-3">
                    <span className="w-5 text-xs text-slate-400 text-right shrink-0">{i + 1}</span>
                    <span className="flex-1 truncate text-sm text-slate-700">{item.page || '/'}</span>
                    <span className="text-sm font-semibold text-indigo-600 shrink-0">{item.count}</span>
                  </div>
                )) : <p className="text-sm text-slate-400">Chưa có dữ liệu</p>}
              </div>
            </Card>
          </div>

          {/* Raw events table */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-slate-800 flex items-center gap-2">
                <Activity size={16} /> Sự kiện gần đây
              </h2>
              {eventsData && (
                <span className="text-xs text-slate-400">{eventsData.total.toLocaleString('vi-VN')} sự kiện</span>
              )}
            </div>
            <div className="overflow-x-auto -mx-5">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="px-5 pb-2 text-left text-xs font-medium text-slate-500 uppercase tracking-wide">Loại</th>
                    <th className="px-5 pb-2 text-left text-xs font-medium text-slate-500 uppercase tracking-wide">Trang</th>
                    <th className="px-5 pb-2 text-left text-xs font-medium text-slate-500 uppercase tracking-wide hidden md:table-cell">Session</th>
                    <th className="px-5 pb-2 text-left text-xs font-medium text-slate-500 uppercase tracking-wide">Thời gian</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {eventsData?.data?.length ? eventsData.data.map((ev) => (
                    <tr key={ev.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-2.5">
                        <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                          {ev.type}
                        </span>
                      </td>
                      <td className="px-5 py-2.5 text-slate-600 max-w-[200px] truncate">{ev.page || '—'}</td>
                      <td className="px-5 py-2.5 text-slate-400 font-mono text-xs hidden md:table-cell">
                        {ev.session_id ? ev.session_id.slice(0, 8) : '—'}
                      </td>
                      <td className="px-5 py-2.5 text-slate-500 text-xs whitespace-nowrap">{formatDateTime(ev.created_at)}</td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={4} className="px-5 py-8 text-center text-slate-400">Chưa có sự kiện</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {totalEventsPages > 1 && (
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-100">
                <button
                  onClick={() => setEventsPage((p) => Math.max(0, p - 1))}
                  disabled={eventsPage === 0}
                  className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  ← Trước
                </button>
                <span className="text-sm text-slate-500">Trang {eventsPage + 1} / {totalEventsPages}</span>
                <button
                  onClick={() => setEventsPage((p) => Math.min(totalEventsPages - 1, p + 1))}
                  disabled={eventsPage >= totalEventsPages - 1}
                  className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Sau →
                </button>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
