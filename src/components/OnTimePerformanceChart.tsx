import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { TrendingUp, Calendar, AlertCircle, ShieldCheck } from 'lucide-react';
import { Tenant } from '../data/supplyChainData';

interface OnTimePerformanceChartProps {
  activeTenant: Tenant;
}

interface DataPoint {
  date: string;
  dayNum: number;
  onTimeRate: number;
  slaTarget: number;
  totalDelivered: number;
  delayed: number;
}

export const OnTimePerformanceChart: React.FC<OnTimePerformanceChartProps> = ({
  activeTenant,
}) => {
  const [timeWindow, setTimeWindow] = useState<'30' | '14' | '7'>('30');

  // Generate consistent 30-day historical data tailored to active tenant
  const full30DayData: DataPoint[] = useMemo(() => {
    const data: DataPoint[] = [];
    const baseDate = new Date(2026, 9, 13); // 13 Oct 2026

    // Tenant specific trend profiles
    // Acme: had dip around day -5 to -2 due to typhoon in Pacific
    // PharmaCare: consistently near 98-100%
    // Nordic: stable around 92-96%
    for (let i = 29; i >= 0; i--) {
      const d = new Date(baseDate);
      d.setDate(d.getDate() - i);
      const dateStr = d.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short',
      });

      let rate = 95;
      let total = 8 + (i % 6);
      let delayed = 0;

      if (activeTenant.id === 'acme-tech') {
        if (i <= 4) {
          // Recent typhoon delay
          rate = 74 + (i * 2);
          delayed = 2;
        } else if (i >= 12 && i <= 15) {
          rate = 82;
          delayed = 1;
        } else {
          rate = 92 + ((i * 3) % 7);
          delayed = 0;
        }
      } else if (activeTenant.id === 'pharmacare') {
        rate = 97 + ((i * 2) % 4);
        delayed = rate < 98 ? 1 : 0;
      } else {
        // Nordic timber
        rate = 91 + ((i * 4) % 8);
        delayed = rate < 93 ? 1 : 0;
      }

      data.push({
        date: dateStr,
        dayNum: 30 - i,
        onTimeRate: Math.min(100, Math.max(65, rate)),
        slaTarget: 95,
        totalDelivered: total,
        delayed,
      });
    }

    return data;
  }, [activeTenant.id]);

  // Filter based on selected time window
  const filteredData = useMemo(() => {
    const count = parseInt(timeWindow, 10);
    return full30DayData.slice(-count);
  }, [full30DayData, timeWindow]);

  // Calculate statistics for the active period
  const averageRate = useMemo(() => {
    const sum = filteredData.reduce((acc, curr) => acc + curr.onTimeRate, 0);
    return Math.round((sum / filteredData.length) * 10) / 10;
  }, [filteredData]);

  const minRate = useMemo(() => {
    return Math.min(...filteredData.map((d) => d.onTimeRate));
  }, [filteredData]);

  const maxRate = useMemo(() => {
    return Math.max(...filteredData.map((d) => d.onTimeRate));
  }, [filteredData]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
      {/* Chart Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/10 border border-emerald-500/30 text-emerald-400">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-white text-base tracking-tight">
                Taux de Respect des Délais (On-Time Performance)
              </h3>
              <span className="text-[11px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                SLA Cible : 95%
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Historique des 30 derniers jours • Compte actif :{' '}
              <strong className="text-slate-200">{activeTenant.name}</strong>
            </p>
          </div>
        </div>

        {/* Controls: Time window selector & Key KPI pills */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Quick Stats Pill */}
          <div className="hidden md:flex items-center gap-4 bg-slate-950/70 border border-slate-800 px-3.5 py-1.5 rounded-xl text-xs">
            <div>
              <span className="text-slate-500 block text-[10px]">Moyenne</span>
              <span
                className={`font-mono font-bold ${
                  averageRate >= 95 ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {averageRate}%
              </span>
            </div>
            <div className="w-px h-5 bg-slate-800" />
            <div>
              <span className="text-slate-500 block text-[10px]">Point Bas</span>
              <span className="font-mono font-bold text-red-400">{minRate}%</span>
            </div>
            <div className="w-px h-5 bg-slate-800" />
            <div>
              <span className="text-slate-500 block text-[10px]">Pic</span>
              <span className="font-mono font-bold text-cyan-400">{maxRate}%</span>
            </div>
          </div>

          {/* Timeframe Filter Buttons */}
          <div className="flex items-center bg-slate-800 p-1 rounded-xl border border-slate-700/80 text-xs">
            {(['7', '14', '30'] as const).map((days) => (
              <button
                key={days}
                onClick={() => setTimeWindow(days)}
                className={`px-3 py-1 rounded-lg font-medium transition ${
                  timeWindow === days
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {days === '30' ? '30 jours' : `${days}j`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Recharts Container */}
      <div className="w-full h-64 pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={filteredData}
            margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
          >
            <defs>
              <linearGradient id="lineGradient" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="60%" stopColor="#3b82f6" />
                <stop offset="100%" stopColor="#10b981" />
              </linearGradient>
            </defs>

            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#1e293b"
              vertical={false}
            />

            <XAxis
              dataKey="date"
              stroke="#64748b"
              fontSize={11}
              tickLine={false}
              axisLine={{ stroke: '#334155' }}
              interval={timeWindow === '30' ? 4 : timeWindow === '14' ? 1 : 0}
            />

            <YAxis
              domain={[60, 100]}
              stroke="#64748b"
              fontSize={11}
              tickLine={false}
              axisLine={{ stroke: '#334155' }}
              tickFormatter={(v) => `${v}%`}
              ticks={[60, 70, 80, 90, 95, 100]}
            />

            <Tooltip
              content={({ active, payload, label }) => {
                if (active && payload && payload.length) {
                  const data = payload[0].payload as DataPoint;
                  const isUnderSla = data.onTimeRate < data.slaTarget;
                  return (
                    <div className="bg-slate-900/95 border border-slate-700/90 rounded-xl p-3 shadow-2xl backdrop-blur-md text-xs">
                      <div className="flex items-center justify-between gap-3 font-semibold text-slate-200 border-b border-slate-800 pb-1.5 mb-2">
                        <span>{label} 2026</span>
                        <span
                          className={`font-mono px-1.5 py-0.5 rounded ${
                            isUnderSla
                              ? 'bg-red-500/20 text-red-300'
                              : 'bg-emerald-500/20 text-emerald-300'
                          }`}
                        >
                          {data.onTimeRate}% à l’heure
                        </span>
                      </div>
                      <div className="space-y-1 text-[11px] text-slate-300">
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-slate-400">Objectif SLA :</span>
                          <span className="font-mono text-amber-400">95%</span>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-slate-400">Expéditions livrées :</span>
                          <span className="font-mono text-white">{data.totalDelivered}</span>
                        </div>
                        {data.delayed > 0 && (
                          <div className="flex items-center justify-between gap-4 text-red-300">
                            <span>Retards enregistrés :</span>
                            <span className="font-mono font-bold">+{data.delayed}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />

            {/* SLA Target Reference Line at 95% */}
            <ReferenceLine
              y={95}
              stroke="#f59e0b"
              strokeDasharray="4 4"
              strokeWidth={1.5}
              label={{
                value: 'Cible SLA 95%',
                position: 'insideTopRight',
                fill: '#f59e0b',
                fontSize: 10,
                offset: 6,
              }}
            />

            {/* Main Trend Line */}
            <Line
              type="monotone"
              dataKey="onTimeRate"
              stroke="url(#lineGradient)"
              strokeWidth={3}
              dot={{
                r: 3,
                fill: '#0284c7',
                stroke: '#0f172a',
                strokeWidth: 2,
              }}
              activeDot={{
                r: 6,
                fill: '#38bdf8',
                stroke: '#ffffff',
                strokeWidth: 2,
              }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Footer Insight from Atlas */}
      <div className="mt-4 pt-3 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>
            {activeTenant.id === 'acme-tech'
              ? "Rebond observé après la perturbation typhon sur l'axe TPE-FRA (+8% sur les 4 derniers jours)."
              : activeTenant.id === 'pharmacare'
              ? "Performance d'excellence continue (98.6%) conforme aux normes GDP Pharma."
              : "Stabilité des rotations maritimes scandinaves avec 94.2% de respect du créneau portuaire."}
          </span>
        </div>
        <div className="text-[11px] text-slate-500 font-mono">
          Mise à jour télématique quotidienne • 00:00 UTC
        </div>
      </div>
    </div>
  );
};
