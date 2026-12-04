import React from 'react';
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
import { Power, Zap } from 'lucide-react';
import { useSim } from '../../simulation/store';
import { fmt } from '../../utils/format';
import {
  FlowArrow,
  PipeLine,
  STREAM_COLORS,
  TagReadout,
  statusStroke,
} from '../svg/ScadaPrimitives';

export const SubstationScreen: React.FC = () => {
  const {
    state,
    setEquipmentStatus,
    setSelectedEquipmentId,
    setDisturbance,
  } = useSim();

  const { pv, equipment, instruments, history } = state;
  const open = (id: string) => setSelectedEquipmentId(id);
  const isAlm = (tag: string) => (instruments[tag]?.alarmState ?? 'NORMAL') !== 'NORMAL';

  const cb200Closed = equipment['CB-200']?.status === 'RUNNING';
  const cb201Closed = equipment['CB-201']?.status === 'RUNNING';
  const cb202Closed = equipment['CB-202']?.status === 'RUNNING';
  const cb203Closed = equipment['CB-203']?.status === 'RUNNING';
  const cb204Closed = equipment['CB-204']?.status === 'RUNNING';
  const capOn = equipment['CAP-201']?.status === 'RUNNING';
  const cb101Closed = equipment['CB-101']?.status === 'RUNNING';
  const cb102Closed = equipment['CB-102']?.status === 'RUNNING';

  const plantExportAvailMw =
    equipment['ST-101']?.status === 'RUNNING' && cb102Closed && cb101Closed
      ? Math.max(0, pv.generatorPowerMw - pv.auxPowerMw)
      : 0;
  const bus132Live = plantExportAvailMw > 0.2 || cb200Closed;
  const bus33Live = bus132Live && pv.substationBus33Kv > 5;
  const bus11Live = bus132Live && pv.substationBus11Kv > 2;

  const toggleBreaker = (id: string) => {
    const eq = equipment[id];
    if (!eq || eq.status === 'FAULTED') return;
    setEquipmentStatus(id, eq.status === 'RUNNING' ? 'STOPPED' : 'RUNNING');
  };

  const feeders = [
    {
      id: 'CB-201',
      name: 'Phosphate & DAP Complex',
      bus: '33 kV',
      actualMw: pv.substationPhosphateMw,
      targetMw: pv.substationTargetPhosphateMw,
      maxMw: 18,
      onChange: (v: number) => setDisturbance({ substationTargetPhosphateMw: v }),
      desc: 'Acidulation mixers, granulation & phosphoric acid pumps',
    },
    {
      id: 'CB-202',
      name: 'Electrolysis & Desalination',
      bus: '33 kV',
      actualMw: pv.substationElectrolysisMw,
      targetMw: pv.substationTargetElectrolysisMw,
      maxMw: 14,
      onChange: (v: number) => setDisturbance({ substationTargetElectrolysisMw: v }),
      desc: 'RO demineralized water & industrial electrolyzers',
    },
    {
      id: 'CB-203',
      name: 'Port Cranes & Municipal Grid',
      bus: '11 kV',
      actualMw: pv.substationTownGridMw,
      targetMw: pv.substationTargetTownGridMw,
      maxMw: 10,
      onChange: (v: number) => setDisturbance({ substationTargetTownGridMw: v }),
      desc: 'Acid export berth cranes & local town substation',
    },
    {
      id: 'CB-204',
      name: 'BESS & Emergency Load Bank',
      bus: '11 kV',
      actualMw: pv.substationLoadBankMw,
      targetMw: pv.substationTargetLoadBankMw,
      maxMw: 8,
      onChange: (v: number) => setDisturbance({ substationTargetLoadBankMw: v }),
      desc: 'Battery energy storage charging & frequency dump bank',
    },
  ];

  const recent = history.slice(-50);

  return (
    <div className="space-y-4">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <div className="px-3 py-2.5 bg-[#131A24] border border-[#243042] rounded">
          <div className="text-[11px] text-slate-400 truncate">Total Consumer Load (WT-601)</div>
          <div className="mt-1 flex items-baseline gap-1 font-mono tabular-nums">
            <span className="text-lg font-semibold text-emerald-300">{fmt(pv.substationLoadMw, 2)}</span>
            <span className="text-[10px] text-slate-500">MW</span>
          </div>
        </div>
        <div className="px-3 py-2.5 bg-[#131A24] border border-[#243042] rounded">
          <div className="text-[11px] text-slate-400 truncate">Available From Plant</div>
          <div className="mt-1 flex items-baseline gap-1 font-mono tabular-nums">
            <span className="text-lg font-semibold text-sky-300">{fmt(plantExportAvailMw, 2)}</span>
            <span className="text-[10px] text-slate-500">MW</span>
          </div>
        </div>
        <div className="px-3 py-2.5 bg-[#131A24] border border-[#243042] rounded">
          <div className="text-[11px] text-slate-400 truncate">
            {!cb200Closed ? 'Islanded Mode' : pv.externalGridExchangeMw >= 0 ? 'Grid Surplus Export' : 'Grid Deficit Import'}
          </div>
          <div className="mt-1 flex items-baseline gap-1 font-mono tabular-nums">
            <span
              className={`text-lg font-semibold ${
                !cb200Closed
                  ? 'text-amber-300'
                  : pv.externalGridExchangeMw >= 0
                  ? 'text-emerald-300'
                  : 'text-orange-300'
              }`}
            >
              {!cb200Closed ? 'ISLAND' : `${pv.externalGridExchangeMw >= 0 ? '+' : ''}${fmt(pv.externalGridExchangeMw, 2)}`}
            </span>
            {cb200Closed && <span className="text-[10px] text-slate-500">MW</span>}
          </div>
        </div>
        <div className="px-3 py-2.5 bg-[#131A24] border border-[#243042] rounded">
          <div className="text-[11px] text-slate-400 truncate">33 kV Bus (ET-601 / IT-601)</div>
          <div className="mt-1 flex items-baseline gap-1.5 font-mono tabular-nums">
            <span className={`text-lg font-semibold ${isAlm('ET-601') ? 'text-rose-400' : 'text-slate-100'}`}>
              {fmt(pv.substationBus33Kv, 2)}
            </span>
            <span className="text-[10px] text-slate-500">kV · {fmt(pv.substationCurrent33KvA, 0)} A</span>
          </div>
        </div>
        <div className="px-3 py-2.5 bg-[#131A24] border border-[#243042] rounded">
          <div className="text-[11px] text-slate-400 truncate">TR-201 Load / Oil (TT-601)</div>
          <div className="mt-1 flex items-baseline gap-1.5 font-mono tabular-nums">
            <span className={`text-lg font-semibold ${isAlm('TT-601') ? 'text-rose-400' : 'text-amber-300'}`}>
              {fmt(pv.substationTr201OilTempC, 1)}
            </span>
            <span className="text-[10px] text-slate-500">°C · {fmt(pv.substationTr201LoadPct, 0)}% MVA</span>
          </div>
        </div>
        <div className="px-3 py-2.5 bg-[#131A24] border border-[#243042] rounded">
          <div className="text-[11px] text-slate-400 truncate">Power Factor / Delivered</div>
          <div className="mt-1 flex items-baseline gap-1.5 font-mono tabular-nums">
            <span className="text-lg font-semibold text-slate-100">{fmt(pv.substationPowerFactor, 2)}</span>
            <span className="text-[10px] text-slate-500">cosφ · {fmt(pv.substationDailyMwh, 1)} MWh</span>
          </div>
        </div>
      </div>

      {/* Interactive Substation Single-Line & Consumer Utilization Diagram */}
      <div className="bg-[#0E141B] border border-[#243042] rounded overflow-hidden">
        <div className="px-4 py-2 border-b border-[#243042] bg-[#111821] flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-slate-200">
            SS-200 Power Utilization Substation · 132 kV / 33 kV / 11 kV Single-Line Diagram
          </span>
          <span className="text-slate-400">Click breakers, transformers, or capacitor bank for controls</span>
        </div>
        <div className="w-full overflow-x-auto">
          <svg viewBox="0 0 960 350" className="w-full min-w-[760px] h-auto block select-none">
            <defs>
              <pattern id="subGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#16202C" strokeWidth="0.6" />
              </pattern>
            </defs>
            <rect x={0} y={0} width={960} height={350} fill="#0C1117" />
            <rect x={0} y={0} width={960} height={350} fill="url(#subGrid)" />

            {/* Incoming 132 kV from Plant TR-101 / CB-101 */}
            <PipeLine d="M 36,62 L 240,62" color={STREAM_COLORS.electric} active={plantExportAvailMw > 0.2} speed="fast" width={4.5} />
            <FlowArrow x={228} y={62} color={STREAM_COLORS.electric} />
            <text x={36} y={48} fontSize="8.5" fontWeight="700" fill="#34D399" fontFamily="IBM Plex Mono, monospace">
              FROM GEN-101 / TR-101 ({fmt(plantExportAvailMw, 2)} MW)
            </text>

            {/* 132 kV Main Substation Busbar */}
            <line x1={240} y1={62} x2={760} y2={62} stroke={bus132Live ? '#10B981' : '#475569'} strokeWidth={6} />
            <text x={480} y={48} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#6EE7B7" fontFamily="IBM Plex Mono, monospace">
              132 kV SUBSTATION RECEIVING BUS · {fmt(pv.gridVoltageKv, 1)} kV · {fmt(pv.generatorFreqHz, 2)} Hz
            </text>

            {/* External National Utility Grid Intertie CB-200 */}
            <PipeLine
              d="M 760,62 L 920,62"
              color={pv.externalGridExchangeMw >= 0 ? '#10B981' : '#F59E0B'}
              active={cb200Closed && Math.abs(pv.externalGridExchangeMw) > 0.05}
              speed="med"
              width={4}
            />
            <g onClick={() => open('CB-200')} className="cursor-pointer">
              <title>CB-200 132 kV Utility Grid Intertie — Click to switch Grid-Tied / Islanded</title>
              <rect
                x={798}
                y={48}
                width={28}
                height={28}
                fill={cb200Closed ? '#064E3B' : '#3A1219'}
                stroke={statusStroke(equipment['CB-200'].status)}
                strokeWidth={2}
              />
              <text x={812} y={90} textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#E2E8F0" fontFamily="IBM Plex Mono, monospace">
                CB-200
              </text>
              <text x={812} y={101} textAnchor="middle" fontSize="7.5" fill={cb200Closed ? '#34D399' : '#FBBF24'} fontFamily="IBM Plex Mono, monospace">
                {cb200Closed ? 'GRID TIED' : 'ISLANDED'}
              </text>
            </g>
            <text x={926} y={54} textAnchor="end" fontSize="8.5" fontWeight="700" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">
              UTILITY GRID
            </text>
            <text
              x={926}
              y={84}
              textAnchor="end"
              fontSize="9"
              fontWeight="700"
              fill={!cb200Closed ? '#FBBF24' : pv.externalGridExchangeMw >= 0 ? '#34D399' : '#FB923C'}
              fontFamily="IBM Plex Mono, monospace"
            >
              {!cb200Closed
                ? '0.00 MW'
                : `${pv.externalGridExchangeMw >= 0 ? 'EXP +' : 'IMP '}${fmt(pv.externalGridExchangeMw, 2)} MW`}
            </text>

            {/* Left Branch: TR-201 (132/33 kV) -> 33 kV Bus */}
            <PipeLine d="M 310,62 L 310,162" color={STREAM_COLORS.electric} active={bus33Live} speed="fast" width={4} />
            <g onClick={() => open('TR-201')} className="cursor-pointer">
              <title>TR-201 Main Substation Transformer (30 MVA, 132/33 kV) — Click for faceplate</title>
              <circle cx={310} cy={100} r={16} fill="#0F1722" stroke={isAlm('TT-601') ? '#EF4444' : '#10B981'} strokeWidth={2} />
              <circle cx={310} cy={120} r={16} fill="none" stroke={isAlm('TT-601') ? '#EF4444' : '#10B981'} strokeWidth={2} />
              <text x={334} y={106} fontSize="8.5" fontWeight="700" fill="#E2E8F0" fontFamily="IBM Plex Mono, monospace">
                TR-201 (30 MVA)
              </text>
              <text x={334} y={118} fontSize="7.5" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">
                132/33 kV · {fmt(pv.substationTr201LoadPct, 0)}% · {fmt(pv.substationTr201OilTempC, 0)}°C
              </text>
            </g>

            {/* 33 kV Busbar */}
            <line x1={80} y1={162} x2={450} y2={162} stroke={bus33Live ? '#38BDF8' : '#475569'} strokeWidth={5} />
            <text x={265} y={152} textAnchor="middle" fontSize="9" fontWeight="700" fill="#7DD3FC" fontFamily="IBM Plex Mono, monospace">
              33 kV INDUSTRIAL BUS · {fmt(pv.substationBus33Kv, 2)} kV · {fmt(pv.substationCurrent33KvA, 0)} A
            </text>

            {/* Capacitor Bank CAP-201 on 33 kV Bus */}
            <line x1={420} y1={162} x2={420} y2={200} stroke={capOn && bus33Live ? '#38BDF8' : '#475569'} strokeWidth={2} />
            <g onClick={() => open('CAP-201')} className="cursor-pointer">
              <title>CAP-201 33 kV Capacitor Bank (6 MVAr) — Click to switch</title>
              <rect x={392} y={200} width={56} height={36} rx={3} fill={capOn ? '#0F2333' : '#161E29'} stroke={statusStroke(equipment['CAP-201'].status)} strokeWidth={1.6} />
              <line x1={410} y1={212} x2={430} y2={212} stroke="#7DD3FC" strokeWidth={2} />
              <line x1={410} y1={220} x2={430} y2={220} stroke="#7DD3FC" strokeWidth={2} />
              <text x={420} y={249} textAnchor="middle" fontSize="8" fontWeight="600" fill="#CBD5E1" fontFamily="IBM Plex Mono, monospace">
                CAP-201
              </text>
              <text x={420} y={259} textAnchor="middle" fontSize="7.5" fill={capOn ? '#34D399' : '#94A3B8'} fontFamily="IBM Plex Mono, monospace">
                cosφ {fmt(pv.substationPowerFactor, 2)}
              </text>
            </g>

            {/* Right Branch: TR-202 (132/11 kV) -> 11 kV Bus */}
            <PipeLine d="M 650,62 L 650,162" color={STREAM_COLORS.electric} active={bus11Live} speed="fast" width={4} />
            <g onClick={() => open('TR-202')} className="cursor-pointer">
              <title>TR-202 Distribution Transformer (20 MVA, 132/11 kV) — Click for faceplate</title>
              <circle cx={650} cy={100} r={16} fill="#0F1722" stroke="#10B981" strokeWidth={2} />
              <circle cx={650} cy={120} r={16} fill="none" stroke="#10B981" strokeWidth={2} />
              <text x={674} y={106} fontSize="8.5" fontWeight="700" fill="#E2E8F0" fontFamily="IBM Plex Mono, monospace">
                TR-202 (20 MVA)
              </text>
              <text x={674} y={118} fontSize="7.5" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">
                132/11 kV · {fmt(pv.substationTr202LoadPct, 0)}% MVA
              </text>
            </g>

            {/* 11 kV Busbar */}
            <line x1={510} y1={162} x2={870} y2={162} stroke={bus11Live ? '#A78BFA' : '#475569'} strokeWidth={5} />
            <text x={690} y={152} textAnchor="middle" fontSize="9" fontWeight="700" fill="#C4B5FD" fontFamily="IBM Plex Mono, monospace">
              11 kV DISTRIBUTION BUS · {fmt(pv.substationBus11Kv, 2)} kV
            </text>

            {/* Consumer Feeder Bays */}
            {[
              { x: 130, id: 'CB-201', title: 'Phosphate Plant', sub: '33 kV Feeder 1', mw: pv.substationPhosphateMw, on: cb201Closed && bus33Live, busColor: '#38BDF8' },
              { x: 290, id: 'CB-202', title: 'Electrolysis & RO', sub: '33 kV Feeder 2', mw: pv.substationElectrolysisMw, on: cb202Closed && bus33Live, busColor: '#38BDF8' },
              { x: 590, id: 'CB-203', title: 'Port & Town Grid', sub: '11 kV Feeder 3', mw: pv.substationTownGridMw, on: cb203Closed && bus11Live, busColor: '#A78BFA' },
              { x: 760, id: 'CB-204', title: 'BESS & Load Bank', sub: '11 kV Feeder 4', mw: pv.substationLoadBankMw, on: cb204Closed && bus11Live, busColor: '#A78BFA' },
            ].map((f) => {
              const eq = equipment[f.id];
              const closed = eq?.status === 'RUNNING';
              return (
                <g key={f.id}>
                  <PipeLine d={`M ${f.x},162 L ${f.x},260`} color={f.busColor} active={f.on && f.mw > 0.05} speed="med" width={3.5} />
                  <FlowArrow x={f.x} y={252} angle={90} color={f.on ? f.busColor : '#475569'} />
                  {/* Feeder Breaker */}
                  <g onClick={() => open(f.id)} className="cursor-pointer">
                    <title>{`${f.id} ${f.title} — Click for faceplate`}</title>
                    <rect
                      x={f.x - 13}
                      y={192}
                      width={26}
                      height={26}
                      fill={closed ? '#064E3B' : '#3A1219'}
                      stroke={statusStroke(eq?.status ?? 'STOPPED')}
                      strokeWidth={1.8}
                    />
                    <text x={f.x + 18} y={204} fontSize="8" fontWeight="700" fill="#E2E8F0" fontFamily="IBM Plex Mono, monospace">
                      {f.id}
                    </text>
                    <text x={f.x + 18} y={215} fontSize="7" fill={closed ? '#34D399' : '#F87171'} fontFamily="IBM Plex Mono, monospace">
                      {closed ? 'CLOSED' : 'OPEN'}
                    </text>
                  </g>
                  {/* Consumer Station Box */}
                  <rect
                    x={f.x - 62}
                    y={260}
                    width={124}
                    height={68}
                    rx={4}
                    fill={f.on ? '#131F2C' : '#12161E'}
                    stroke={f.on ? f.busColor : '#334155'}
                    strokeWidth={1.5}
                  />
                  <text x={f.x} y={278} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#F8FAFC">
                    {f.title}
                  </text>
                  <text x={f.x} y={291} textAnchor="middle" fontSize="7.5" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">
                    {f.sub}
                  </text>
                  <text x={f.x} y={313} textAnchor="middle" fontSize="12" fontWeight="700" fill={f.on ? '#34D399' : '#64748B'} fontFamily="IBM Plex Mono, monospace">
                    {fmt(f.mw, 2)} MW
                  </text>
                </g>
              );
            })}

            <TagReadout x={24} y={92} tag="WT-601" value={fmt(pv.substationLoadMw, 2)} unit="MW" accent="#34D399" width={104} />
          </svg>
        </div>
      </div>

      {/* Bottom Split: Feeder Dispatch Controls + Live Power Balance Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Consumer Feeder Dispatch Panel */}
        <div className="xl:col-span-7 bg-[#131A24] border border-[#243042] rounded overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#243042] bg-[#0F151D] flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-200">Substation Consumer Feeders &amp; Grid Mode</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleBreaker('CB-200')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap ${
                  cb200Closed
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25'
                    : 'bg-amber-500/20 text-amber-200 border-amber-500/50 hover:bg-amber-500/30'
                }`}
              >
                <Zap className="w-3 h-3" />
                <span>{cb200Closed ? 'CB-200: Grid-Tied' : 'CB-200: Islanded Microgrid'}</span>
              </button>
              <button
                type="button"
                onClick={() => toggleBreaker('CAP-201')}
                className={`px-2.5 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap ${
                  capOn
                    ? 'bg-sky-500/15 text-sky-300 border-sky-500/40'
                    : 'bg-[#192230] text-slate-400 border-[#334155]'
                }`}
              >
                CAP-201: {capOn ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          <div className="divide-y divide-[#1E293B]">
            {feeders.map((f) => {
              const eq = equipment[f.id];
              const closed = eq?.status === 'RUNNING';
              return (
                <div key={f.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => open(f.id)}
                        className="font-mono font-semibold text-sky-300 hover:underline"
                      >
                        {f.id}
                      </button>
                      <span className="font-semibold text-slate-100">{f.name}</span>
                      <span className="text-[11px] font-mono text-slate-500">{f.bus}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">{f.desc}</p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="w-36 space-y-1">
                      <div className="flex justify-between text-[11px] font-mono tabular-nums">
                        <span className="text-slate-400">Demand</span>
                        <span className={closed ? 'text-emerald-300 font-semibold' : 'text-slate-500'}>
                          {fmt(f.actualMw, 1)} / {fmt(f.targetMw, 1)} MW
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={f.maxMw}
                        step={0.2}
                        value={f.targetMw}
                        onChange={(e) => f.onChange(Number(e.target.value))}
                        className="w-full scada-slider"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleBreaker(f.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded border whitespace-nowrap ${
                        closed
                          ? 'bg-[#192230] text-slate-200 border-[#334155] hover:bg-[#243042]'
                          : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25'
                      }`}
                    >
                      <Power className="w-3 h-3" />
                      <span>{closed ? 'Open' : 'Close'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Generation vs Substation Demand Chart */}
        <div className="xl:col-span-5 bg-[#131A24] border border-[#243042] rounded p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-200">
              Power Generation vs Substation Consumption (MW)
            </span>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={recent} margin={{ top: 6, right: 10, left: -16, bottom: 0 }}>
                <CartesianGrid stroke="#1E293B" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#64748B', fontSize: 9 }} minTickGap={24} />
                <YAxis tick={{ fill: '#94A3B8', fontSize: 10 }} domain={[0, 'auto']} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B0F14',
                    border: '1px solid #334155',
                    fontSize: '11px',
                    fontFamily: 'IBM Plex Mono, monospace',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', fontFamily: 'IBM Plex Mono, monospace' }} />
                <Line
                  type="monotone"
                  dataKey="powerMw"
                  name="Gen Gross (MW)"
                  stroke="#10B981"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="substationLoadMw"
                  name="Substation Load (MW)"
                  stroke="#38BDF8"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="p-3 bg-[#0E141B] border border-[#243042] rounded text-xs text-slate-300 leading-relaxed">
            Try opening <span className="font-mono text-amber-300">CB-200</span> to run in{' '}
            <span className="font-semibold text-slate-100">Islanded Microgrid Mode</span>, then increase consumer feeder loads above available plant export to observe grid frequency sag and undervoltage protection alarms.
          </div>
        </div>
      </div>
    </div>
  );
};
