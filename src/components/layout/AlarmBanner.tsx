import React from 'react';
import { AlertTriangle, Check, CheckCircle2, ChevronRight } from 'lucide-react';
import { useSim } from '../../simulation/store';
import { AlarmPriority } from '../../types/simulation';

const PRIORITY_RANK: Record<AlarmPriority, number> = {
  CRITICAL: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

const PRIORITY_TEXT_CLASS: Record<AlarmPriority, string> = {
  CRITICAL: 'text-rose-400',
  HIGH: 'text-orange-400',
  MEDIUM: 'text-amber-300',
  LOW: 'text-sky-300',
};

export const AlarmBanner: React.FC = () => {
  const { state, ackAlarm, setActiveScreen } = useSim();
  const activeAlarms = state.alarms
    .filter((a) => a.active)
    .sort((a, b) => {
      if (a.acknowledged !== b.acknowledged) return a.acknowledged ? 1 : -1;
      return PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
    });

  const top = activeAlarms[0];

  if (!top) {
    return (
      <div className="h-8 bg-[#0D131A] border-b border-[#243042] px-4 flex items-center justify-between text-xs text-slate-400 shrink-0">
        <div className="flex items-center gap-2 min-w-0 truncate">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          <span className="text-slate-300 font-medium">No active alarms</span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="text-slate-500 truncate">{state.pv.startupLabel}</span>
        </div>
        <button
          type="button"
          onClick={() => setActiveScreen('alarms')}
          className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-sky-300 transition-colors whitespace-nowrap shrink-0"
        >
          <span>Alarm Log ({state.alarms.length})</span>
          <ChevronRight className="w-3 h-3" />
        </button>
      </div>
    );
  }

  const bgTone =
    top.priority === 'CRITICAL'
      ? 'bg-rose-950/55 border-rose-500/40'
      : top.priority === 'HIGH'
      ? 'bg-orange-950/45 border-orange-500/35'
      : 'bg-amber-950/35 border-amber-500/30';

  return (
    <div className={`h-8 border-b px-4 flex items-center justify-between gap-3 text-xs shrink-0 ${bgTone}`}>
      <div className="flex items-center gap-2.5 min-w-0">
        <AlertTriangle
          className={`w-3.5 h-3.5 shrink-0 ${PRIORITY_TEXT_CLASS[top.priority]} ${
            !top.acknowledged ? 'alarm-unack-flash' : ''
          }`}
        />
        <span className={`font-mono font-semibold text-[11px] shrink-0 ${PRIORITY_TEXT_CLASS[top.priority]}`}>
          {top.priority}
        </span>
        <span className="text-slate-500" aria-hidden="true">/</span>
        <span className="font-mono font-semibold text-slate-100 shrink-0">{top.tag}</span>
        <span className="text-slate-200 truncate">{top.message}</span>
        <span className="hidden md:inline font-mono tabular-nums text-slate-300 shrink-0">
          {top.valueText} ({top.limitText})
        </span>
        <span className="hidden lg:inline font-mono tabular-nums text-[11px] text-slate-400 shrink-0">
          · {top.timestamp.slice(11)}
        </span>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {!top.acknowledged && (
          <button
            type="button"
            onClick={() => ackAlarm(top.id)}
            className="flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium bg-[#131A24] text-slate-100 border border-[#334155] rounded hover:bg-[#1E293B] transition-colors whitespace-nowrap shrink-0"
          >
            <Check className="w-3 h-3" />
            <span>Acknowledge</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setActiveScreen('alarms')}
          className="flex items-center gap-1 font-mono tabular-nums text-[11px] text-slate-200 hover:text-sky-300 transition-colors whitespace-nowrap shrink-0"
        >
          <span>{activeAlarms.length} active</span>
          <ChevronRight className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
};
