import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { useSim } from '../../simulation/store';
import { fmt } from '../../utils/format';

export const TrainingFaultBar: React.FC = () => {
  const { state, toggleFault, clearAllFaults, setDisturbance } = useSim();
  if (state.operatingMode !== 'TRAINING') return null;

  const activeCount = state.faults.filter((f) => f.active).length;

  return (
    <div className="bg-[#141A22] border-b border-amber-500/35 px-4 py-2.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="font-semibold text-amber-200">Operator Training Mode — Fault & Disturbance Injector</span>
          <span className="text-slate-500" aria-hidden="true">·</span>
          <span className="text-slate-400 font-mono tabular-nums">{activeCount} active faults</span>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-[11px] text-slate-300">
            <span className="text-slate-400 whitespace-nowrap">CW Inlet Bias:</span>
            <input
              type="range"
              min={-4}
              max={12}
              step={1}
              value={state.pv.ambientCwTempBiasC}
              onChange={(e) => setDisturbance({ ambientCwTempBiasC: Number(e.target.value) })}
              className="w-24 scada-slider"
            />
            <span className="font-mono tabular-nums w-12 text-amber-300">
              {state.pv.ambientCwTempBiasC >= 0 ? '+' : ''}
              {fmt(state.pv.ambientCwTempBiasC, 0)} °C
            </span>
          </label>
          {activeCount > 0 && (
            <button
              type="button"
              onClick={clearAllFaults}
              className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-[#192230] text-slate-200 border border-[#334155] rounded hover:bg-[#243042] whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Clear All Faults</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-1.5">
        {state.faults.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => toggleFault(f.id)}
            title={f.description}
            className={`px-2.5 py-1.5 rounded text-left text-[11px] border transition-colors flex items-center justify-between gap-2 ${
              f.active
                ? 'bg-rose-950/60 border-rose-500/60 text-rose-200 font-medium'
                : 'bg-[#0E141B] border-[#243042] text-slate-300 hover:border-amber-500/40 hover:text-white'
            }`}
          >
            <span className="truncate">{f.name}</span>
            <span
              className={`font-mono text-[10px] shrink-0 ${
                f.active ? 'text-rose-400' : 'text-slate-500'
              }`}
            >
              {f.active ? 'ACTIVE' : 'OFF'}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
