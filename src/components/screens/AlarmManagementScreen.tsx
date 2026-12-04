import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, CheckCheck, Trash2 } from 'lucide-react';
import { useSim } from '../../simulation/store';
import { AlarmPriority } from '../../types/simulation';

const PRIORITIES: Array<'ALL' | AlarmPriority> = ['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];

const PRIORITY_STYLE: Record<AlarmPriority, string> = {
  CRITICAL: 'text-rose-400',
  HIGH: 'text-orange-400',
  MEDIUM: 'text-amber-300',
  LOW: 'text-sky-300',
};

export const AlarmManagementScreen: React.FC = () => {
  const { state, ackAlarm, ackAllAlarms, clearResolvedAlarms, setOperatingMode, toggleFault } = useSim();
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | AlarmPriority>('ALL');
  const [stateFilter, setStateFilter] = useState<'ALL' | 'ACTIVE' | 'UNACK' | 'HISTORY'>('ALL');

  const activeAlarms = state.alarms.filter((a) => a.active);
  const counts = {
    critical: activeAlarms.filter((a) => a.priority === 'CRITICAL').length,
    high: activeAlarms.filter((a) => a.priority === 'HIGH').length,
    medium: activeAlarms.filter((a) => a.priority === 'MEDIUM').length,
    low: activeAlarms.filter((a) => a.priority === 'LOW').length,
    unack: activeAlarms.filter((a) => !a.acknowledged).length,
  };

  const filtered = useMemo(() => {
    return state.alarms.filter((a) => {
      if (priorityFilter !== 'ALL' && a.priority !== priorityFilter) return false;
      if (stateFilter === 'ACTIVE' && !a.active) return false;
      if (stateFilter === 'UNACK' && (!a.active || a.acknowledged)) return false;
      if (stateFilter === 'HISTORY' && a.active) return false;
      return true;
    });
  }, [state.alarms, priorityFilter, stateFilter]);

  return (
    <div className="space-y-4">
      {/* Priority Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        <div className="px-3.5 py-2.5 bg-[#131A24] border border-[#243042] rounded">
          <div className="text-[11px] text-slate-400">Critical Active</div>
          <div className="mt-1 text-xl font-mono tabular-nums font-semibold text-rose-400">{counts.critical}</div>
        </div>
        <div className="px-3.5 py-2.5 bg-[#131A24] border border-[#243042] rounded">
          <div className="text-[11px] text-slate-400">High Active</div>
          <div className="mt-1 text-xl font-mono tabular-nums font-semibold text-orange-400">{counts.high}</div>
        </div>
        <div className="px-3.5 py-2.5 bg-[#131A24] border border-[#243042] rounded">
          <div className="text-[11px] text-slate-400">Medium Active</div>
          <div className="mt-1 text-xl font-mono tabular-nums font-semibold text-amber-300">{counts.medium}</div>
        </div>
        <div className="px-3.5 py-2.5 bg-[#131A24] border border-[#243042] rounded">
          <div className="text-[11px] text-slate-400">Low Active</div>
          <div className="mt-1 text-xl font-mono tabular-nums font-semibold text-sky-300">{counts.low}</div>
        </div>
        <div className="px-3.5 py-2.5 bg-[#131A24] border border-[#243042] rounded">
          <div className="text-[11px] text-slate-400">Unacknowledged</div>
          <div className={`mt-1 text-xl font-mono tabular-nums font-semibold ${counts.unack > 0 ? 'text-rose-300' : 'text-emerald-400'}`}>
            {counts.unack}
          </div>
        </div>
      </div>

      {/* Filter & Actions Bar */}
      <div className="bg-[#131A24] border border-[#243042] rounded p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-[#0D131A] border border-[#243042] rounded p-0.5 gap-0.5">
            {(['ALL', 'ACTIVE', 'UNACK', 'HISTORY'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStateFilter(s)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded whitespace-nowrap ${
                  stateFilter === s ? 'bg-sky-500/25 text-sky-300' : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {s === 'ALL' ? 'All Events' : s === 'ACTIVE' ? 'Active' : s === 'UNACK' ? 'Unacked' : 'Cleared'}
              </button>
            ))}
          </div>
          <div className="flex items-center bg-[#0D131A] border border-[#243042] rounded p-0.5 gap-0.5">
            {PRIORITIES.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPriorityFilter(p)}
                className={`px-2 py-1 text-[11px] font-mono rounded whitespace-nowrap ${
                  priorityFilter === p ? 'bg-[#1E293B] text-slate-100 font-semibold' : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {p === 'ALL' ? 'All Prio' : p}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={counts.unack === 0}
            onClick={ackAllAlarms}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-sky-500/15 text-sky-300 border border-sky-500/40 rounded hover:bg-sky-500/25 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>Acknowledge All</span>
          </button>
          <button
            type="button"
            onClick={clearResolvedAlarms}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#192230] text-slate-300 border border-[#334155] rounded hover:bg-[#243042] whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Purge Cleared</span>
          </button>
        </div>
      </div>

      {/* Alarm Table */}
      <div className="bg-[#131A24] border border-[#243042] rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-[#243042] text-[11px] text-slate-400 bg-[#0F151D]">
                <th className="px-3.5 py-2 font-medium">Timestamp</th>
                <th className="px-3.5 py-2 font-medium">Priority</th>
                <th className="px-3.5 py-2 font-medium">Tag</th>
                <th className="px-3.5 py-2 font-medium">Section</th>
                <th className="px-3.5 py-2 font-medium">Alarm Description</th>
                <th className="px-3.5 py-2 font-medium text-right">Value / Limit</th>
                <th className="px-3.5 py-2 font-medium">State</th>
                <th className="px-3.5 py-2 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E293B]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center space-y-3">
                    <div className="text-slate-300 font-medium">No alarms match the selected filter.</div>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      The plant is currently operating within nominal limits. To test the alarm system, switch to Training Mode or inject a sample fault below.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setOperatingMode('TRAINING')}
                        className="px-3 py-1.5 text-xs font-medium bg-amber-500/15 text-amber-300 border border-amber-500/40 rounded hover:bg-amber-500/25"
                      >
                        Open Training Fault Panel
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFault('FAULT_TURBINE_VIB')}
                        className="px-3 py-1.5 text-xs font-medium bg-[#192230] text-slate-200 border border-[#334155] rounded hover:bg-[#243042]"
                      >
                        Test Turbine Vibration Fault
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((a) => (
                  <tr
                    key={a.id}
                    className={
                      a.active && !a.acknowledged
                        ? a.priority === 'CRITICAL'
                          ? 'bg-rose-950/35'
                          : 'bg-amber-950/20'
                        : a.active
                        ? 'bg-[#17202D]'
                        : 'text-slate-500'
                    }
                  >
                    <td className="px-3.5 py-2.5 font-mono tabular-nums whitespace-nowrap text-[11px]">
                      {a.timestamp}
                    </td>
                    <td className={`px-3.5 py-2.5 font-mono font-semibold text-[11px] whitespace-nowrap ${PRIORITY_STYLE[a.priority]}`}>
                      <span className="inline-flex items-center gap-1">
                        {a.active && <AlertTriangle className={`w-3 h-3 ${!a.acknowledged ? 'alarm-unack-flash' : ''}`} />}
                        <span>{a.priority}</span>
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5 font-mono font-semibold text-slate-100 whitespace-nowrap">{a.tag}</td>
                    <td className="px-3.5 py-2.5 text-slate-400 whitespace-nowrap">{a.section}</td>
                    <td className="px-3.5 py-2.5 text-slate-200">{a.message}</td>
                    <td className="px-3.5 py-2.5 font-mono tabular-nums text-right whitespace-nowrap">
                      <span className="text-slate-100">{a.valueText}</span>
                      <span className="text-slate-500 text-[10px] ml-1.5">({a.limitText})</span>
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-[11px] whitespace-nowrap">
                      {a.active ? (
                        a.acknowledged ? (
                          <span className="text-amber-300">ACTIVE · ACK</span>
                        ) : (
                          <span className="text-rose-400 font-semibold">ACTIVE · UNACK</span>
                        )
                      ) : (
                        <span className="text-emerald-500/80">CLEARED</span>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                      {!a.acknowledged ? (
                        <button
                          type="button"
                          onClick={() => ackAlarm(a.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] bg-[#192230] text-slate-100 border border-[#334155] rounded hover:bg-[#243042]"
                        >
                          <Check className="w-3 h-3" />
                          <span>Ack</span>
                        </button>
                      ) : (
                        <span className="text-[10px] font-mono text-slate-500">
                          {a.ackTimestamp?.slice(11) ?? 'ACK'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
