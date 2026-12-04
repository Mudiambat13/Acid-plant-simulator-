import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useSim } from '../../simulation/store';
import { InstrumentCategory } from '../../types/simulation';
import { fmt } from '../../utils/format';

const CATEGORIES: Array<'ALL' | InstrumentCategory> = [
  'ALL',
  'Temperature',
  'Pressure',
  'Flow',
  'Level',
  'Analyzer',
  'Speed',
  'Vibration',
  'Power',
];

const Sparkline: React.FC<{ data: number[]; alarm: boolean }> = ({ data, alarm }) => {
  if (data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = Math.max(1e-4, max - min);
  const w = 96;
  const h = 24;
  const pts = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * w;
      const y = h - 2 - ((v - min) / span) * (h - 4);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg width={w} height={h} className="overflow-visible block">
      <polyline
        points={pts}
        fill="none"
        stroke={alarm ? '#F87171' : '#38BDF8'}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const InstrumentationScreen: React.FC = () => {
  const { state } = useSim();
  const [category, setCategory] = useState<'ALL' | InstrumentCategory>('ALL');
  const [query, setQuery] = useState('');
  const [onlyAlarms, setOnlyAlarms] = useState(false);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Object.values(state.instruments).filter((inst) => {
      if (category !== 'ALL' && inst.category !== category) return false;
      if (onlyAlarms && inst.alarmState === 'NORMAL') return false;
      if (
        q &&
        !inst.tag.toLowerCase().includes(q) &&
        !inst.name.toLowerCase().includes(q) &&
        !inst.section.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [state.instruments, category, query, onlyAlarms]);

  const alarmCount = Object.values(state.instruments).filter(
    (i) => i.alarmState !== 'NORMAL'
  ).length;

  return (
    <div className="space-y-4">
      {/* Filter Toolbar */}
      <div className="bg-[#131A24] border border-[#243042] rounded p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 bg-[#0D131A] border border-[#243042] rounded p-1">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                category === c
                  ? 'bg-sky-500/25 text-sky-300'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {c === 'ALL' ? 'All Tags' : c}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter tag or service..."
              className="pl-8 pr-3 py-1.5 text-xs bg-[#0D131A] border border-[#243042] rounded text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-sky-500 w-48"
            />
          </div>
          <button
            type="button"
            onClick={() => setOnlyAlarms((v) => !v)}
            className={`px-2.5 py-1.5 text-xs font-medium rounded border whitespace-nowrap transition-colors ${
              onlyAlarms
                ? 'bg-rose-500/20 text-rose-300 border-rose-500/50'
                : 'bg-[#0D131A] text-slate-300 border-[#243042] hover:border-slate-500'
            }`}
          >
            In Alarm ({alarmCount})
          </button>
        </div>
      </div>

      {/* Instrument Registry Table */}
      <div className="bg-[#131A24] border border-[#243042] rounded overflow-hidden">
        <div className="px-4 py-2.5 border-b border-[#243042] flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-200">ISA-5.1 Field Instrumentation Directory</span>
          <span className="font-mono tabular-nums text-slate-400">
            Showing {items.length} of {Object.keys(state.instruments).length} instruments
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-[#243042] text-[11px] text-slate-400 bg-[#0F151D]">
                <th className="px-3.5 py-2 font-medium">Tag</th>
                <th className="px-3.5 py-2 font-medium">Description</th>
                <th className="px-3.5 py-2 font-medium">Section</th>
                <th className="px-3.5 py-2 font-medium text-right">Process Value</th>
                <th className="px-3.5 py-2 font-medium">Range Span</th>
                <th className="px-3.5 py-2 font-medium">Alarm Limits</th>
                <th className="px-3.5 py-2 font-medium">Status</th>
                <th className="px-3.5 py-2 font-medium">Live Trend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E293B]">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                    No instruments match the current filter criteria.
                  </td>
                </tr>
              ) : (
                items.map((inst) => {
                  const pct = Math.max(
                    0,
                    Math.min(100, ((inst.value - inst.minRange) / (inst.maxRange - inst.minRange)) * 100)
                  );
                  const isCrit = inst.alarmState === 'HI_HI' || inst.alarmState === 'LO_LO';
                  const isWarn = inst.alarmState === 'HIGH' || inst.alarmState === 'LOW';
                  const statusTone = isCrit
                    ? 'text-rose-400 font-semibold'
                    : isWarn
                    ? 'text-amber-300 font-semibold'
                    : 'text-emerald-400';

                  const limits: string[] = [];
                  if (inst.loLo !== undefined) limits.push(`LL ${inst.loLo}`);
                  if (inst.lo !== undefined) limits.push(`L ${inst.lo}`);
                  if (inst.hi !== undefined) limits.push(`H ${inst.hi}`);
                  if (inst.hiHi !== undefined) limits.push(`HH ${inst.hiHi}`);

                  return (
                    <tr
                      key={inst.tag}
                      className={`${
                        isCrit
                          ? 'bg-rose-950/25'
                          : isWarn
                          ? 'bg-amber-950/15'
                          : 'hover:bg-[#17202D]'
                      }`}
                    >
                      <td className="px-3.5 py-2.5 font-mono font-semibold text-sky-300 whitespace-nowrap">
                        {inst.tag}
                      </td>
                      <td className="px-3.5 py-2.5 text-slate-200">{inst.name}</td>
                      <td className="px-3.5 py-2.5 text-slate-400 whitespace-nowrap">{inst.section}</td>
                      <td className="px-3.5 py-2.5 font-mono tabular-nums text-right whitespace-nowrap">
                        <span className={`font-semibold text-sm ${isCrit ? 'text-rose-300' : isWarn ? 'text-amber-200' : 'text-slate-100'}`}>
                          {fmt(inst.value, inst.decimals)}
                        </span>
                        <span className="text-[11px] text-slate-500 ml-1.5">{inst.unit}</span>
                      </td>
                      <td className="px-3.5 py-2.5 w-36">
                        <div className="h-1.5 bg-[#0B0F14] border border-[#243042] rounded-sm overflow-hidden">
                          <div
                            className={`h-full ${
                              isCrit ? 'bg-rose-500' : isWarn ? 'bg-amber-400' : 'bg-sky-400'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[9px] font-mono tabular-nums text-slate-500 mt-0.5">
                          <span>{inst.minRange}</span>
                          <span>{inst.maxRange}</span>
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5 font-mono tabular-nums text-[10px] text-slate-400 whitespace-nowrap">
                        {limits.length > 0 ? limits.join(' · ') : '—'}
                      </td>
                      <td className={`px-3.5 py-2.5 font-mono text-[11px] whitespace-nowrap ${statusTone}`}>
                        {inst.alarmState === 'NORMAL'
                          ? 'NOMINAL'
                          : inst.alarmState === 'HI_HI'
                          ? '▲ HI-HI'
                          : inst.alarmState === 'LO_LO'
                          ? '▼ LO-LO'
                          : inst.alarmState === 'HIGH'
                          ? '▲ HIGH'
                          : '▼ LOW'}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <Sparkline data={inst.history} alarm={isCrit || isWarn} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
