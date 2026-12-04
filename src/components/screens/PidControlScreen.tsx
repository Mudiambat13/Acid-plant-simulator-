import React from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  YAxis,
} from 'recharts';
import { useSim } from '../../simulation/store';
import { fmt } from '../../utils/format';

export const PidControlScreen: React.FC = () => {
  const { state, updatePid, setOperatingMode } = useSim();
  const pidList = Object.values(state.pids);

  return (
    <div className="space-y-4">
      {/* Control Banner */}
      <div className="bg-[#131A24] border border-[#243042] rounded px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="text-slate-300">
          <span className="font-semibold text-slate-100">ISA Discrete PID Loops</span>
          <span className="text-slate-600 mx-2">·</span>
          <span>All controllers actively drive physical plant control valves in real time with anti-windup clamping and bumpless transfer.</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOperatingMode('AUTO')}
            className="px-2.5 py-1 text-[11px] font-medium bg-sky-500/15 text-sky-300 border border-sky-500/40 rounded hover:bg-sky-500/25 whitespace-nowrap"
          >
            Set All AUTO
          </button>
          <button
            type="button"
            onClick={() => setOperatingMode('MANUAL')}
            className="px-2.5 py-1 text-[11px] font-medium bg-amber-500/15 text-amber-300 border border-amber-500/40 rounded hover:bg-amber-500/25 whitespace-nowrap"
          >
            Set All MANUAL
          </button>
        </div>
      </div>

      {/* 7 PID Faceplates Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-4">
        {pidList.map((p) => {
          const dec = p.pvUnit === 'wt%' ? 2 : p.pvUnit === 'bar(g)' ? 2 : p.pvUnit === 'm³/h' || p.pvUnit === 'RPM' ? 0 : 1;
          const step = p.pvUnit === 'wt%' ? 0.05 : p.pvUnit === 'bar(g)' ? 0.2 : p.maxSp - p.minSp > 500 ? 5 : 1;
          const err = p.setpoint - p.pv;
          const isAuto = p.mode === 'AUTO';

          return (
            <div
              key={p.id}
              className="bg-[#131A24] border border-[#243042] rounded flex flex-col overflow-hidden"
            >
              {/* Faceplate Header */}
              <div className="px-4 py-2.5 bg-[#0F151D] border-b border-[#243042] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs font-mono">
                    <span className="text-sky-300 font-semibold">{p.id}</span>
                    <span className="text-slate-600">/</span>
                    <span className="text-slate-400">{p.pvTag} → {p.cvTag}</span>
                  </div>
                  <div className="text-xs font-semibold text-slate-100 truncate mt-0.5">
                    {p.name}
                  </div>
                </div>
                <div className="flex items-center bg-[#131A24] border border-[#243042] rounded p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => updatePid(p.id, { mode: 'AUTO' })}
                    className={`px-2 py-1 text-[10px] font-mono font-semibold rounded ${
                      isAuto ? 'bg-sky-500/25 text-sky-300' : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    AUTO
                  </button>
                  <button
                    type="button"
                    onClick={() => updatePid(p.id, { mode: 'MANUAL' })}
                    className={`px-2 py-1 text-[10px] font-mono font-semibold rounded ${
                      !isAuto ? 'bg-amber-500/25 text-amber-300' : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    MAN
                  </button>
                </div>
              </div>

              {/* Digital Readouts: PV / SP / OP / ERR */}
              <div className="grid grid-cols-4 divide-x divide-[#243042] border-b border-[#243042] bg-[#0C1117] font-mono tabular-nums">
                <div className="px-3 py-2">
                  <div className="text-[10px] text-slate-500">PV ({p.pvUnit})</div>
                  <div className="text-sm font-semibold text-slate-100">{fmt(p.pv, dec)}</div>
                </div>
                <div className="px-3 py-2">
                  <div className="text-[10px] text-slate-500">SP ({p.pvUnit})</div>
                  <div className="text-sm font-semibold text-sky-300">{fmt(p.setpoint, dec)}</div>
                </div>
                <div className="px-3 py-2">
                  <div className="text-[10px] text-slate-500">OP (%)</div>
                  <div className="text-sm font-semibold text-emerald-300">{fmt(p.output, 1)}</div>
                </div>
                <div className="px-3 py-2">
                  <div className="text-[10px] text-slate-500">ERROR</div>
                  <div
                    className={`text-sm font-semibold ${
                      Math.abs(err) > (p.maxSp - p.minSp) * 0.05 ? 'text-amber-300' : 'text-slate-300'
                    }`}
                  >
                    {err >= 0 ? '+' : ''}
                    {fmt(err, dec)}
                  </div>
                </div>
              </div>

              {/* Mini Trend SP vs PV */}
              <div className="px-3 pt-2.5 pb-1 h-28 bg-[#0E141B] border-b border-[#243042]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={p.history} margin={{ top: 4, right: 6, left: -24, bottom: 2 }}>
                    <CartesianGrid stroke="#1A2433" strokeDasharray="2 2" vertical={false} />
                    <YAxis tick={{ fill: '#64748B', fontSize: 9 }} domain={['auto', 'auto']} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0B0F14',
                        border: '1px solid #334155',
                        fontSize: '10px',
                        fontFamily: 'IBM Plex Mono, monospace',
                      }}
                    />
                    <Line type="stepAfter" dataKey="sp" name="SP" stroke="#38BDF8" strokeDasharray="4 2" strokeWidth={1.3} dot={false} isAnimationActive={false} />
                    <Line type="monotone" dataKey="pv" name="PV" stroke="#F8FAFC" strokeWidth={1.8} dot={false} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Setpoint & Manual Output Sliders */}
              <div className="p-3.5 space-y-3 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Setpoint (SP)</span>
                    <input
                      type="number"
                      step={step}
                      min={p.minSp}
                      max={p.maxSp}
                      value={Number(p.setpoint.toFixed(dec))}
                      onChange={(e) => updatePid(p.id, { setpoint: Number(e.target.value) })}
                      className="w-20 px-1.5 py-0.5 text-right font-mono tabular-nums bg-[#0B0F14] border border-[#243042] rounded text-sky-300 focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <input
                    type="range"
                    min={p.minSp}
                    max={p.maxSp}
                    step={step}
                    value={p.setpoint}
                    onChange={(e) => updatePid(p.id, { setpoint: Number(e.target.value) })}
                    className="w-full scada-slider"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">
                      Valve Output ({p.cvTag} · {isAuto ? 'Auto' : 'Manual'})
                    </span>
                    <span className="font-mono tabular-nums text-emerald-300">
                      {fmt(p.output, 1)} %
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={0.5}
                    disabled={isAuto}
                    value={p.output}
                    onChange={(e) => updatePid(p.id, { output: Number(e.target.value) })}
                    className={`w-full scada-slider ${isAuto ? 'opacity-45 cursor-not-allowed' : ''}`}
                  />
                </div>

                {/* PID Tuning Parameters: Kp, Ti, Td */}
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#243042]">
                  <label className="space-y-1">
                    <span className="block text-[10px] text-slate-400">Gain Kp</span>
                    <input
                      type="number"
                      step={0.1}
                      min={0.05}
                      max={20}
                      value={Number(p.kp.toFixed(2))}
                      onChange={(e) => updatePid(p.id, { kp: Number(e.target.value) })}
                      className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-[#0B0F14] border border-[#243042] rounded text-slate-100 focus:outline-none focus:border-sky-500"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="block text-[10px] text-slate-400">Integral Ti (s)</span>
                    <input
                      type="number"
                      step={1}
                      min={0.5}
                      max={300}
                      value={Number(p.ti.toFixed(1))}
                      onChange={(e) => updatePid(p.id, { ti: Number(e.target.value) })}
                      className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-[#0B0F14] border border-[#243042] rounded text-slate-100 focus:outline-none focus:border-sky-500"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="block text-[10px] text-slate-400">Deriv Td (s)</span>
                    <input
                      type="number"
                      step={0.1}
                      min={0}
                      max={60}
                      value={Number(p.td.toFixed(1))}
                      onChange={(e) => updatePid(p.id, { td: Number(e.target.value) })}
                      className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-[#0B0F14] border border-[#243042] rounded text-slate-100 focus:outline-none focus:border-sky-500"
                    />
                  </label>
                </div>

                {/* Internal P / I / D term contributions */}
                <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-500 pt-1">
                  <span>P: {fmt(p.pTerm, 1)}%</span>
                  <span>I: {fmt(p.iTerm, 1)}%</span>
                  <span>D: {fmt(p.dTerm, 1)}%</span>
                  <span>{p.reverseActing ? 'Reverse' : 'Direct'}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
