import React, { useState } from 'react';
import { Menu, Pause, Play, RotateCcw, ShieldAlert, Square } from 'lucide-react';
import { useSim } from '../../simulation/store';
import { SCREEN_META } from './Sidebar';
import { fmtSimClock } from '../../utils/format';
import { OperatingMode, SequenceMode } from '../../types/simulation';

interface TopBarProps {
  onOpenMobileMenu: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onOpenMobileMenu }) => {
  const {
    state,
    activeScreen,
    toggleRunPause,
    stopSimulation,
    resetSimulation,
    setSimSpeed,
    setOperatingMode,
    setSequenceMode,
    triggerESD,
    resetESD,
  } = useSim();

  const [confirmEsd, setConfirmEsd] = useState(false);
  const meta = SCREEN_META[activeScreen];

  const isEsd = state.sequenceMode === 'ESD';

  return (
    <header className="h-12 bg-[#0F151D] border-b border-[#243042] px-3 lg:px-4 flex items-center justify-between gap-4 shrink-0 overflow-x-auto">
      {/* Zone 1: Screen Title + Elapsed Sim Clock */}
      <div className="flex items-center gap-3 min-w-0 shrink-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-1.5 text-slate-300 hover:text-white border border-[#243042] rounded"
        >
          <Menu className="w-4 h-4" />
        </button>
        <div className="flex items-baseline gap-2.5 whitespace-nowrap">
          <h1 className="text-sm font-semibold text-slate-100">{meta.title}</h1>
          <span className="hidden xl:inline text-slate-600" aria-hidden="true">·</span>
          <span className="hidden xl:inline text-xs font-mono tabular-nums text-slate-400">
            T+{fmtSimClock(state.simTimeSec)}
          </span>
          <span className="hidden 2xl:inline text-slate-600" aria-hidden="true">·</span>
          <span
            className={`hidden 2xl:inline text-xs font-mono ${
              isEsd
                ? 'text-rose-400 font-semibold'
                : state.runState === 'RUNNING'
                ? 'text-emerald-400'
                : state.runState === 'PAUSED'
                ? 'text-amber-400'
                : 'text-slate-400'
            }`}
          >
            {isEsd ? 'ESD TRIP' : state.runState}
          </span>
        </div>
      </div>

      {/* Zone 2: Simulation Transport, Speed, Mode & Sequence Controls */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Run / Pause / Stop / Reset */}
        <div className="flex items-center bg-[#131A24] border border-[#243042] rounded p-0.5 gap-0.5">
          <button
            type="button"
            onClick={toggleRunPause}
            title={state.runState === 'RUNNING' ? 'Pause simulation' : 'Start simulation'}
            className={`flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              state.runState === 'RUNNING'
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'text-slate-300 hover:bg-[#1E293B]'
            }`}
          >
            {state.runState === 'RUNNING' ? (
              <>
                <Pause className="w-3 h-3" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3 h-3" />
                <span>Start</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={stopSimulation}
            title="Stop simulation"
            className={`p-1 rounded transition-colors shrink-0 ${
              state.runState === 'STOPPED'
                ? 'bg-slate-700 text-white'
                : 'text-slate-400 hover:text-slate-100 hover:bg-[#1E293B]'
            }`}
          >
            <Square className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={resetSimulation}
            title="Reset steady-state conditions"
            className="p-1 rounded text-slate-400 hover:text-slate-100 hover:bg-[#1E293B] transition-colors shrink-0"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>

        {/* Speed Selector */}
        <div className="hidden sm:flex items-center bg-[#131A24] border border-[#243042] rounded p-0.5 gap-0.5">
          {[1, 2, 5, 10].map((spd) => (
            <button
              key={spd}
              type="button"
              onClick={() => setSimSpeed(spd)}
              className={`px-1.5 py-1 text-[11px] font-mono tabular-nums rounded transition-colors whitespace-nowrap shrink-0 ${
                state.simSpeed === spd
                  ? 'bg-sky-500/25 text-sky-300 font-semibold'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {spd}x
            </button>
          ))}
        </div>

        {/* Operating Mode */}
        <div className="hidden md:flex items-center bg-[#131A24] border border-[#243042] rounded p-0.5 gap-0.5">
          {(['AUTO', 'MANUAL', 'TRAINING'] as OperatingMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setOperatingMode(mode)}
              className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                state.operatingMode === mode
                  ? mode === 'TRAINING'
                    ? 'bg-amber-500/25 text-amber-300'
                    : 'bg-sky-500/25 text-sky-300'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {mode === 'AUTO' ? 'Auto' : mode === 'MANUAL' ? 'Manual' : 'Training'}
            </button>
          ))}
        </div>

        {/* Sequence Selector */}
        <select
          aria-label="Plant operating sequence"
          value={state.sequenceMode}
          onChange={(e) => {
            const val = e.target.value as SequenceMode;
            if (val === 'ESD') {
              triggerESD();
            } else {
              setSequenceMode(val);
            }
          }}
          className="hidden sm:block h-7 px-2 text-[11px] font-medium bg-[#131A24] text-slate-200 border border-[#243042] rounded focus:outline-none focus:border-sky-500 whitespace-nowrap shrink-0"
        >
          <option value="NORMAL">Normal Ops</option>
          <option value="STARTUP">Startup Seq</option>
          <option value="SHUTDOWN">Shutdown Seq</option>
          <option value="ESD" disabled>
            ESD Active
          </option>
        </select>
      </div>

      {/* Zone 3: Emergency Shutdown (Primary Safety Action) */}
      <div className="flex items-center gap-2 shrink-0">
        {isEsd ? (
          <button
            type="button"
            onClick={() => {
              setConfirmEsd(false);
              resetESD();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold bg-amber-500/20 text-amber-200 border border-amber-500/60 rounded hover:bg-amber-500/30 transition-colors whitespace-nowrap shrink-0"
          >
            Reset ESD
          </button>
        ) : confirmEsd ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                triggerESD();
                setConfirmEsd(false);
              }}
              className="px-2.5 py-1.5 text-[11px] font-semibold bg-rose-600 text-white rounded hover:bg-rose-500 transition-colors whitespace-nowrap shrink-0"
            >
              Confirm Trip
            </button>
            <button
              type="button"
              onClick={() => setConfirmEsd(false)}
              className="px-2 py-1.5 text-[11px] text-slate-300 border border-[#334155] rounded hover:bg-[#192230] whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmEsd(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold bg-rose-600/20 text-rose-300 border border-rose-500/50 rounded hover:bg-rose-600 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>ESD Trip</span>
          </button>
        )}
      </div>
    </header>
  );
};
