import React, { useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSim } from '../../simulation/store';
import { HistoryPoint } from '../../types/simulation';
import { fmt } from '../../utils/format';

interface PenOption {
  key: keyof HistoryPoint;
  tag: string;
  label: string;
  unit: string;
  color: string;
  axis: 'left' | 'right';
}

const PEN_OPTIONS: PenOption[] = [
  { key: 'furnaceTemp', tag: 'TT-101', label: 'Furnace Temp', unit: '°C', color: '#F97316', axis: 'left' },
  { key: 'whbOutTemp', tag: 'TT-201', label: 'WHB Outlet Temp', unit: '°C', color: '#FB923C', axis: 'left' },
  { key: 'bed1Temp', tag: 'TT-301', label: 'Bed 1 Out Temp', unit: '°C', color: '#F59E0B', axis: 'left' },
  { key: 'steamTemp', tag: 'TT-202', label: 'Main Steam Temp', unit: '°C', color: '#BAE6FD', axis: 'left' },
  { key: 'powerMw', tag: 'WT-501', label: 'Generator Power', unit: 'MW', color: '#10B981', axis: 'right' },
  { key: 'steamFlow', tag: 'FT-301', label: 'Steam Flow', unit: 't/h', color: '#38BDF8', axis: 'right' },
  { key: 'steamPressure', tag: 'PT-301', label: 'Steam Pressure', unit: 'bar', color: '#60A5FA', axis: 'right' },
  { key: 'drumLevel', tag: 'LT-201', label: 'Drum Level', unit: '%', color: '#818CF8', axis: 'right' },
  { key: 'so2Conc', tag: 'AT-101', label: 'SO₂ Conc', unit: '%', color: '#FACC15', axis: 'right' },
  { key: 'overallConv', tag: 'AT-202', label: 'SO₂ Conversion', unit: '%', color: '#34D399', axis: 'right' },
  { key: 'acidConc', tag: 'AT-301', label: 'Acid Conc', unit: 'wt%', color: '#EC4899', axis: 'right' },
  { key: 'sulfurFlow', tag: 'FT-101', label: 'Sulfur Flow', unit: 't/h', color: '#EAB308', axis: 'right' },
  { key: 'airFlow', tag: 'FT-201', label: 'Air Flow', unit: 'kNm³/h', color: '#94A3B8', axis: 'right' },
  { key: 'condenserPressure', tag: 'PT-501', label: 'Condenser Press', unit: 'bar(a)', color: '#A78BFA', axis: 'right' },
  { key: 'substationLoadMw', tag: 'WT-601', label: 'Substation Load', unit: 'MW', color: '#22D3EE', axis: 'right' },
  { key: 'roPermeateFlowM3h', tag: 'RO-601', label: 'RO Permeate', unit: 'm³/h', color: '#38BDF8', axis: 'right' },
  { key: 'dmConductivity', tag: 'AT-601', label: 'DM Conductivity', unit: 'µS/cm', color: '#34D399', axis: 'right' },
];

const PRESETS: Array<{ label: string; keys: Array<keyof HistoryPoint> }> = [
  { label: 'Thermal & Power', keys: ['furnaceTemp', 'steamTemp', 'powerMw', 'steamFlow'] },
  { label: 'Power & Substation', keys: ['powerMw', 'substationLoadMw', 'steamFlow', 'steamPressure'] },
  { label: 'Water Treatment', keys: ['roPermeateFlowM3h', 'dmConductivity', 'steamFlow', 'drumLevel'] },
  { label: 'Combustion & SO₂', keys: ['furnaceTemp', 'airFlow', 'sulfurFlow', 'so2Conc'] },
  { label: 'Boiler & Drum', keys: ['whbOutTemp', 'steamPressure', 'steamFlow', 'drumLevel'] },
  { label: 'Conversion & Acid', keys: ['bed1Temp', 'overallConv', 'acidConc'] },
];

export const HistoricalTrendsScreen: React.FC = () => {
  const { state } = useSim();
  const [selected, setSelected] = useState<Array<keyof HistoryPoint>>([
    'furnaceTemp',
    'steamTemp',
    'powerMw',
    'steamFlow',
  ]);
  const [windowSize, setWindowSize] = useState<number>(60);

  const togglePen = (key: keyof HistoryPoint) => {
    setSelected((prev) =>
      prev.includes(key)
        ? prev.length > 1
          ? prev.filter((k) => k !== key)
          : prev
        : prev.length >= 6
        ? [...prev.slice(1), key]
        : [...prev, key]
    );
  };

  const data = state.history.slice(-windowSize);
  const activePens = PEN_OPTIONS.filter((p) => selected.includes(p.key));

  return (
    <div className="space-y-4">
      {/* Presets & Window Selector */}
      <div className="bg-[#131A24] border border-[#243042] rounded p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-slate-400 mr-1">Presets:</span>
          {PRESETS.map((pr) => (
            <button
              key={pr.label}
              type="button"
              onClick={() => setSelected(pr.keys)}
              className="px-2.5 py-1 text-[11px] font-medium bg-[#0D131A] text-slate-200 border border-[#243042] rounded hover:border-sky-500/50 hover:text-sky-300 whitespace-nowrap"
            >
              {pr.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1 bg-[#0D131A] border border-[#243042] rounded p-0.5">
          {[
            [30, '1 min'],
            [60, '2 min'],
            [120, '4 min'],
            [180, 'All'],
          ].map(([n, label]) => (
            <button
              key={String(n)}
              type="button"
              onClick={() => setWindowSize(Number(n))}
              className={`px-2 py-1 text-[11px] font-mono rounded whitespace-nowrap ${
                windowSize === n ? 'bg-sky-500/25 text-sky-300 font-semibold' : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Multi-Pen Trend Recorder */}
      <div className="bg-[#0E141B] border border-[#243042] rounded p-4">
        <div className="flex items-center justify-between mb-3 text-xs">
          <span className="font-semibold text-slate-200">
            Multi-Pen Historical Trend Recorder ({data.length} samples · 2 s resolution)
          </span>
          <span className="text-slate-400 font-mono text-[11px]">
            Left Axis: Temperature (°C) · Right Axis: Flow / Press / Power / %
          </span>
        </div>
        <div className="h-[370px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
              <CartesianGrid stroke="#1A2433" strokeDasharray="3 3" />
              <XAxis dataKey="label" tick={{ fill: '#94A3B8', fontSize: 10 }} minTickGap={28} />
              <YAxis yAxisId="left" tick={{ fill: '#FB923C', fontSize: 10 }} domain={['auto', 'auto']} />
              <YAxis yAxisId="right" orientation="right" tick={{ fill: '#38BDF8', fontSize: 10 }} domain={['auto', 'auto']} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0B0F14',
                  border: '1px solid #334155',
                  fontSize: '11px',
                  fontFamily: 'IBM Plex Mono, monospace',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', fontFamily: 'IBM Plex Mono, monospace' }} />
              {activePens.map((pen) => (
                <Line
                  key={String(pen.key)}
                  yAxisId={pen.axis}
                  type="monotone"
                  dataKey={pen.key}
                  name={`${pen.tag} ${pen.label} (${pen.unit})`}
                  stroke={pen.color}
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Pen Selector Matrix */}
      <div className="bg-[#131A24] border border-[#243042] rounded p-3.5 space-y-2.5">
        <div className="text-xs font-semibold text-slate-200">
          Select Active Trend Pens (up to 6 simultaneous)
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2">
          {PEN_OPTIONS.map((pen) => {
            const on = selected.includes(pen.key);
            const latest = data[data.length - 1]?.[pen.key];
            return (
              <button
                key={String(pen.key)}
                type="button"
                onClick={() => togglePen(pen.key)}
                className={`p-2 rounded text-left border transition-colors ${
                  on
                    ? 'bg-[#192434] border-sky-500/50 text-slate-100'
                    : 'bg-[#0E141B] border-[#243042] text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span style={{ color: on ? pen.color : undefined }} className="font-semibold">
                    {pen.tag}
                  </span>
                  <span
                    className="inline-block w-2.5 h-0.5"
                    style={{ backgroundColor: on ? pen.color : '#334155' }}
                  />
                </div>
                <div className="text-[11px] truncate mt-0.5">{pen.label}</div>
                <div className="text-xs font-mono tabular-nums text-slate-200 mt-1">
                  {typeof latest === 'number'
                    ? fmt(latest, pen.key === 'condenserPressure' ? 3 : pen.unit === '%' || pen.unit === 'wt%' ? 2 : 1)
                    : '—'}{' '}
                  <span className="text-[10px] text-slate-500">{pen.unit}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Statistics Summary Table for Active Pens */}
      <div className="bg-[#131A24] border border-[#243042] rounded overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead>
            <tr className="border-b border-[#243042] text-[11px] text-slate-400 bg-[#0F151D]">
              <th className="px-3.5 py-2 font-medium">Tag</th>
              <th className="px-3.5 py-2 font-medium">Variable</th>
              <th className="px-3.5 py-2 font-medium text-right">Current</th>
              <th className="px-3.5 py-2 font-medium text-right">Minimum</th>
              <th className="px-3.5 py-2 font-medium text-right">Average</th>
              <th className="px-3.5 py-2 font-medium text-right">Maximum</th>
              <th className="px-3.5 py-2 font-medium">Unit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1E293B] font-mono tabular-nums">
            {activePens.map((pen) => {
              const vals = data.map((d) => Number(d[pen.key])).filter(Number.isFinite);
              const cur = vals[vals.length - 1] ?? 0;
              const min = vals.length ? Math.min(...vals) : 0;
              const max = vals.length ? Math.max(...vals) : 0;
              const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
              const dec = pen.key === 'condenserPressure' ? 3 : 2;
              return (
                <tr key={String(pen.key)}>
                  <td className="px-3.5 py-2 font-semibold" style={{ color: pen.color }}>{pen.tag}</td>
                  <td className="px-3.5 py-2 font-sans text-slate-200">{pen.label}</td>
                  <td className="px-3.5 py-2 text-right text-slate-100">{fmt(cur, dec)}</td>
                  <td className="px-3.5 py-2 text-right text-slate-400">{fmt(min, dec)}</td>
                  <td className="px-3.5 py-2 text-right text-slate-300">{fmt(avg, dec)}</td>
                  <td className="px-3.5 py-2 text-right text-slate-400">{fmt(max, dec)}</td>
                  <td className="px-3.5 py-2 text-slate-500">{pen.unit}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
