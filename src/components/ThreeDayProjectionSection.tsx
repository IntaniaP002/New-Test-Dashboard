import React, { useState, useMemo, useEffect } from 'react';
import {
  Gauge,
  Zap,
  Activity,
  BarChart2,
  Sliders,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import {
  OverallForecastSummary,
  ThreeDayProjectionSummary,
} from '../types';

interface ThreeDayProjectionSectionProps {
  forecastSummary: OverallForecastSummary;
  projectionSummary: ThreeDayProjectionSummary;
}

export const ThreeDayProjectionSection: React.FC<ThreeDayProjectionSectionProps> = ({
  forecastSummary,
  projectionSummary,
}) => {
  const { waterWashStatus, isConditionSatisfied } = forecastSummary;
  const isDueWindow = waterWashStatus === 'DUE_NOW' || isConditionSatisfied;

  const { days, startDate } = projectionSummary;
  const totalDays = projectionSummary.totalDays || days.length || 3;
  const totalRunningHours = projectionSummary.totalRunningHours || totalDays * 4;
  const isMultiDay = totalDays > 1;

  // Single interactive day selector (defaults to final target day)
  const [selectedDayOffset, setSelectedDayOffset] = useState<number>(totalDays);
  const [viewMode, setViewMode] = useState<'single' | 'all' | 'chart'>('single');

  // Keep selectedDayOffset valid whenever the forecast horizon changes
  useEffect(() => {
    setSelectedDayOffset(totalDays);
  }, [totalDays, startDate]);

  const activeDay = useMemo(() => {
    if (!days.length) return null;
    const clamped = Math.min(Math.max(1, selectedDayOffset), days.length);
    return days.find((d) => d.dayOffset === clamped) || days[clamped - 1] || days[days.length - 1];
  }, [days, selectedDayOffset]);

  const midpointDay = Math.max(1, Math.round(totalDays / 2));

  // Chart dataset: H-0 (Terkini) + all days in projection
  const chartData = useMemo(() => {
    return [
      {
        label: 'H-0 (0 Jam)',
        fullLabel: 'H-0 (Terkini - 0 Jam Operasi)',
        date: startDate,
        PR: forecastSummary.parameters.PR.currentDeterioration ?? 0,
        P3_0: forecastSummary.parameters.P3_0.currentDeterioration ?? 0,
        realPower: forecastSummary.parameters.realPower.currentDeterioration ?? 0,
      },
      ...days.map((d) => {
        const rh = d.runningHoursOffset || d.dayOffset * 4;
        return {
          label: `${d.dayLabel} (+${rh} Jam)`,
          fullLabel: `${d.dayLabel} (+${rh} Jam Operasi • ${d.date})`,
          date: d.date,
          runningHours: rh,
          PR: d.PR.deterioration,
          P3_0: d.P3_0.deterioration,
          realPower: d.realPower.deterioration,
        };
      }),
    ];
  }, [startDate, days, forecastSummary.parameters]);

  const formatDateIndo = (dateStr?: string) => {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr + 'T00:00:00');
      return d.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  // Consistent 0/3 - 3/3 status badge helper
  const renderStatusBadge = (metCount: number) => {
    if (metCount >= 3) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
          Water Wash (3/3)
        </span>
      );
    }
    if (metCount === 2) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
          Caution (2/3)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
        Normal ({metCount}/3)
      </span>
    );
  };

  const activeDayRh = activeDay ? activeDay.runningHoursOffset || activeDay.dayOffset * 4 : 0;
  const isTargetDay = Boolean(activeDay && activeDay.dayOffset === totalDays);
  const isStartDay = Boolean(activeDay && activeDay.dayOffset === 1);

  return (
    <div
      id="three-day-projection-section"
      className={`mt-3 rounded-lg border p-3.5 space-y-3 transition-all duration-200 ${
        isDueWindow
          ? 'bg-gradient-to-b from-rose-50/50 via-white to-amber-50/30 border-rose-200 shadow-xs'
          : 'bg-slate-50/40 border-slate-200 shadow-xs'
      }`}
    >
      {/* Compact Control Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs">
        {viewMode === 'single' && isMultiDay ? (
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="font-semibold text-slate-700 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-slate-500" />
              Pilih Hari:
            </span>
            <input
              type="range"
              min={1}
              max={totalDays}
              value={Math.min(Math.max(1, selectedDayOffset), totalDays)}
              onChange={(e) => setSelectedDayOffset(Number(e.target.value))}
              className="w-32 sm:w-44 accent-sky-600 cursor-pointer"
              title={`Geser untuk memilih hari H+1 s/d H+${totalDays}`}
            />
            <div className="inline-flex items-center gap-1 text-[11px]">
              <button
                type="button"
                onClick={() => setSelectedDayOffset(1)}
                className={`px-2 py-0.5 rounded font-semibold border transition-colors ${
                  selectedDayOffset === 1
                    ? 'bg-slate-800 text-white border-slate-800'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                H+1
              </button>
              {totalDays >= 4 && midpointDay > 1 && midpointDay < totalDays && (
                <button
                  type="button"
                  onClick={() => setSelectedDayOffset(midpointDay)}
                  className={`px-2 py-0.5 rounded font-semibold border transition-colors ${
                    selectedDayOffset === midpointDay
                      ? 'bg-sky-700 text-white border-sky-700'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  H+{midpointDay}
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedDayOffset(totalDays)}
                className={`px-2 py-0.5 rounded font-semibold border transition-colors ${
                  selectedDayOffset === totalDays
                    ? isConditionSatisfied
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-amber-600 text-white border-amber-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                H+{totalDays} (Target)
              </button>
            </div>
          </div>
        ) : (
          <span className="text-slate-600 font-semibold">
            {viewMode === 'all'
              ? `Proyeksi Harian (H+1 – H+${totalDays})`
              : viewMode === 'chart'
              ? `Grafik Proyeksi (${totalRunningHours} Jam / ${totalDays} Hari)`
              : 'Proyeksi Parameter'}
          </span>
        )}

        {/* Unified View Switcher */}
        <div className="inline-flex rounded-md p-0.5 bg-slate-200/80 border border-slate-200 text-[11px] shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('single')}
            className={`px-2.5 py-1 rounded font-semibold transition-all ${
              viewMode === 'single'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Ringkasan
          </button>
          {isMultiDay && (
            <button
              type="button"
              onClick={() => setViewMode('all')}
              className={`px-2.5 py-1 rounded font-semibold transition-all ${
                viewMode === 'all'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua {totalDays} Hari
            </button>
          )}
          <button
            type="button"
            onClick={() => setViewMode('chart')}
            className={`px-2.5 py-1 rounded font-semibold transition-all inline-flex items-center gap-1 ${
              viewMode === 'chart'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart2 className="w-3 h-3" />
            Grafik
          </button>
        </div>
      </div>

      {/* SINGLE COMPACT PROJECTION CARD */}
      {viewMode === 'single' && activeDay && (
        <div
          className={`rounded-lg border overflow-hidden bg-white shadow-2xs ${
            isTargetDay
              ? isConditionSatisfied
                ? 'border-rose-300'
                : 'border-amber-300'
              : 'border-slate-200'
          }`}
        >
          {/* Card Top Bar */}
          <div
            className={`px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 ${
              isTargetDay
                ? isConditionSatisfied
                  ? 'bg-rose-50/70 border-rose-200'
                  : 'bg-amber-50/70 border-amber-200'
                : 'bg-slate-50/80 border-slate-200'
            }`}
          >
            <div className="flex items-center gap-2.5 flex-wrap">
              <span
                className={`text-xs font-black px-2.5 py-0.5 rounded-full ${
                  isTargetDay
                    ? isConditionSatisfied
                      ? 'bg-rose-600 text-white'
                      : 'bg-amber-600 text-white'
                    : isStartDay
                    ? 'bg-slate-800 text-white'
                    : 'bg-sky-700 text-white'
                }`}
              >
                {activeDay.dayLabel} • +{activeDayRh} Jam
              </span>
              <span className="text-xs font-bold text-slate-900">
                {formatDateIndo(activeDay.date)}
              </span>
              {(isTargetDay || isStartDay) && (
                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  • {isTargetDay ? (isConditionSatisfied ? 'Target WW' : 'Estimasi Batas') : 'Awal Periode'}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-500 hidden sm:inline">Status Proyeksi:</span>
              {renderStatusBadge(activeDay.thresholdsMetCount)}
            </div>
          </div>

          {/* Single Horizontal 3-Parameter Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
            {/* PR */}
            <div className="px-4 py-3 flex items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <Gauge className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>PR</span>
                  <span className="text-[10px] font-normal text-slate-400 font-mono">(≥2.5%)</span>
                </div>
                <div className="text-sm font-extrabold font-mono text-slate-900 mt-0.5">
                  {activeDay.PR.projectedValue}
                </div>
              </div>
              <span
                className={`text-sm font-mono font-extrabold ${
                  activeDay.PR.isThresholdExceeded ? 'text-rose-700' : 'text-emerald-700'
                }`}
              >
                +{activeDay.PR.deterioration}%
              </span>
            </div>

            {/* P3.0 */}
            <div className="px-4 py-3 flex items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <Activity className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                  <span>P3.0</span>
                  <span className="text-[10px] font-normal text-slate-400 font-mono">(≥2.5%)</span>
                </div>
                <div className="text-sm font-extrabold font-mono text-slate-900 mt-0.5">
                  {activeDay.P3_0.projectedValue}{' '}
                  <span className="text-[11px] font-normal font-sans text-slate-400">PSIA</span>
                </div>
              </div>
              <span
                className={`text-sm font-mono font-extrabold ${
                  activeDay.P3_0.isThresholdExceeded ? 'text-rose-700' : 'text-emerald-700'
                }`}
              >
                +{activeDay.P3_0.deterioration}%
              </span>
            </div>

            {/* Real Power */}
            <div className="px-4 py-3 flex items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <Zap className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span>Real Power</span>
                  <span className="text-[10px] font-normal text-slate-400 font-mono">(≥4.0%)</span>
                </div>
                <div className="text-sm font-extrabold font-mono text-slate-900 mt-0.5">
                  {activeDay.realPower.projectedValue}{' '}
                  <span className="text-[11px] font-normal font-sans text-slate-400">MW</span>
                </div>
              </div>
              <span
                className={`text-sm font-mono font-extrabold ${
                  activeDay.realPower.isThresholdExceeded ? 'text-rose-700' : 'text-emerald-700'
                }`}
              >
                +{activeDay.realPower.deterioration}%
              </span>
            </div>
          </div>
        </div>
      )}

      {/* FULL DAILY TABLE (ALL DAYS) */}
      {viewMode === 'all' && (
        <div className="overflow-auto rounded-lg border border-slate-200 bg-white max-h-[420px]">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-700 font-bold sticky top-0 z-10 [&_th:not([class*='bg-'])]:bg-slate-50 [&_th]:shadow-[inset_0_-1px_0_#e2e8f0]">
              <tr>
                <th className="py-2 px-3">Hari</th>
                <th className="py-2 px-3">Jam Operasi</th>
                <th className="py-2 px-3">Tanggal</th>
                <th className="py-2 px-3">PR (≥2.5%)</th>
                <th className="py-2 px-3">P3.0 (≥2.5%)</th>
                <th className="py-2 px-3">Real Power (≥4.0%)</th>
                <th className="py-2 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {days.map((day) => {
                const isTarget = day.dayOffset === totalDays;
                const rh = day.runningHoursOffset || day.dayOffset * 4;
                return (
                  <tr
                    key={day.dayOffset}
                    className={`hover:bg-slate-50/60 transition-colors ${
                      isTarget ? 'bg-amber-50/40 font-semibold' : ''
                    }`}
                  >
                    <td className="py-2 px-3 font-mono font-bold text-slate-900">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] ${
                          isTarget
                            ? isConditionSatisfied
                              ? 'bg-rose-600 text-white'
                              : 'bg-amber-600 text-white'
                            : 'bg-slate-100 text-slate-800'
                        }`}
                      >
                        {day.dayLabel}
                      </span>
                    </td>
                    <td className="py-2 px-3 font-mono font-semibold text-sky-800 text-[11px]">
                      +{rh} Jam
                    </td>
                    <td className="py-2 px-3 text-slate-700 whitespace-nowrap">
                      {formatDateIndo(day.date)}
                    </td>
                    <td
                      className={`py-2 px-3 font-mono whitespace-nowrap ${
                        day.PR.isThresholdExceeded ? 'text-rose-700 font-bold' : 'text-slate-700'
                      }`}
                    >
                      +{day.PR.deterioration}% <span className="text-slate-400 font-normal">({day.PR.projectedValue})</span>
                    </td>
                    <td
                      className={`py-2 px-3 font-mono whitespace-nowrap ${
                        day.P3_0.isThresholdExceeded ? 'text-rose-700 font-bold' : 'text-slate-700'
                      }`}
                    >
                      +{day.P3_0.deterioration}% <span className="text-slate-400 font-normal">({day.P3_0.projectedValue} PSIA)</span>
                    </td>
                    <td
                      className={`py-2 px-3 font-mono whitespace-nowrap ${
                        day.realPower.isThresholdExceeded ? 'text-rose-700 font-bold' : 'text-slate-700'
                      }`}
                    >
                      +{day.realPower.deterioration}% <span className="text-slate-400 font-normal">({day.realPower.projectedValue} MW)</span>
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      {renderStatusBadge(day.thresholdsMetCount)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* CHART VIEW */}
      {viewMode === 'chart' && (
        <div className="bg-white p-4 rounded-lg border border-slate-200">
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="label"
                  stroke="#64748b"
                  tick={{ fontSize: 12.5 }}
                  interval={totalDays > 14 ? Math.ceil(totalDays / 7) : 'preserveStartEnd'}
                />
                <YAxis
                  stroke="#64748b"
                  unit="%"
                  tick={{ fontSize: 12.5 }}
                  domain={[0, 'dataMax + 1']}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#e2e8f0',
                    borderRadius: '0.375rem',
                    fontSize: '13.5px',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                  }}
                  labelFormatter={(label, payload) => {
                    const pt = payload?.[0]?.payload;
                    return pt ? `${pt.fullLabel || label}` : label;
                  }}
                  formatter={(val: any) => [`+${val}%`, '']}
                />
                <Legend wrapperStyle={{ fontSize: '13px', paddingTop: '8px' }} />
                <ReferenceLine
                  y={2.5}
                  stroke="#ef4444"
                  strokeDasharray="4 4"
                  label={{ value: 'Ambang PR & P3.0 (2.5%)', fill: '#dc2626', fontSize: 12 }}
                />
                <ReferenceLine
                  y={4.0}
                  stroke="#0284c7"
                  strokeDasharray="4 4"
                  label={{ value: 'Ambang Power (4.0%)', fill: '#0369a1', fontSize: 12 }}
                />
                <Line
                  type="monotone"
                  dataKey="PR"
                  name="PR (%)"
                  stroke="#2563eb"
                  strokeWidth={2}
                  dot={totalDays > 15 ? false : { r: 3 }}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type="monotone"
                  dataKey="P3_0"
                  name="P3.0 (%)"
                  stroke="#9333ea"
                  strokeWidth={2}
                  dot={totalDays > 15 ? false : { r: 3 }}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type="monotone"
                  dataKey="realPower"
                  name="Real Power (%)"
                  stroke="#0284c7"
                  strokeWidth={2}
                  dot={totalDays > 15 ? false : { r: 3 }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};
