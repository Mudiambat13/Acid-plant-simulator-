import React from 'react';
import { useSim } from '../../simulation/store';
import { fmt } from '../../utils/format';
import {
  ControlValveSymbol,
  FlowArrow,
  HeatExchangerSymbol,
  PipeLine,
  PumpSymbol,
  STREAM_COLORS,
  TagReadout,
  TankSymbol,
  statusFill,
  statusStroke,
} from './ScadaPrimitives';

export const PlantOverviewPFD: React.FC = () => {
  const { state, setSelectedEquipmentId, setActiveScreen } = useSim();
  const { pv, equipment, instruments } = state;

  const isAlarm = (tag: string) => {
    const inst = instruments[tag];
    return inst ? inst.alarmState !== 'NORMAL' : false;
  };

  const sulfurActive = pv.sulfurFlowTph > 0.5;
  const airActive = pv.airFlowKnm3h > 5;
  const gasActive = airActive;
  const steamActive = pv.steamFlowTph > 3;
  const bfwActive = pv.bfwFlowTph > 3;
  const acidActive = pv.ipatAcidFlowM3h > 50;
  const prodActive = pv.acidProdTph > 2;
  const turbActive = equipment['ST-101'].status === 'RUNNING' && pv.steamFlowTph > 5;
  const cwActive = pv.cwFlowM3h > 200;
  const powerActive = pv.generatorPowerMw > 0.2;
  const exportActive = powerActive && equipment['CB-101'].status === 'RUNNING';
  const dmActive = pv.dmSupplyTph > 0.5;
  const roActive = pv.roPermeateFlowM3h > 1;
  const auxLive = pv.auxBusVoltageKv > 1;

  const open = (id: string) => setSelectedEquipmentId(id);
  const furnaceGlowOpacity = Math.max(0.08, Math.min(0.88, (pv.furnaceTemp - 300) / 900));

  return (
    <div className="bg-[#0E141B] border border-[#243042] rounded overflow-hidden">
      {/* Diagram Header + Stream Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 border-b border-[#243042] bg-[#111821]">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-semibold text-slate-200">
            Integrated Plant Process Flow Diagram (DCDA · Water Treatment · Rankine · Substation)
          </span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="text-slate-400">Click any unit to inspect or navigate to its section</span>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
          {[
            ['Sulfur', STREAM_COLORS.sulfur],
            ['Air', STREAM_COLORS.air],
            ['SO₂/SO₃ Gas', STREAM_COLORS.hotGas],
            ['HP Steam', STREAM_COLORS.steam],
            ['DM / Cooling Water', STREAM_COLORS.water],
            ['H₂SO₄', STREAM_COLORS.acid],
            ['Electric', STREAM_COLORS.electric],
          ].map(([label, color]) => (
            <span key={label} className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="inline-block w-3 h-0.5" style={{ backgroundColor: color }} />
              <span>{label}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Responsive SVG Mimic Canvas */}
      <div className="w-full overflow-x-auto">
        <svg
          viewBox="0 0 1280 564"
          className="w-full min-w-[1040px] h-auto block select-none"
          role="img"
          aria-label="Integrated Sulfuric Acid DCDA, Water Treatment, Rankine Thermal Power, and Substation Process Flow Diagram"
        >
          <defs>
            <pattern id="scadaGrid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#16202C" strokeWidth="0.6" />
            </pattern>
            <linearGradient id="furnaceFlame" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity={furnaceGlowOpacity} />
              <stop offset="55%" stopColor="#EA580C" stopOpacity={furnaceGlowOpacity * 0.9} />
              <stop offset="100%" stopColor="#DC2626" stopOpacity={furnaceGlowOpacity * 0.45} />
            </linearGradient>
          </defs>

          {/* Engineering Background Grid */}
          <rect x={0} y={0} width={1280} height={564} fill="#0C1117" />
          <rect x={0} y={0} width={1280} height={564} fill="url(#scadaGrid)" />

          {/* Section Boundary Frames */}
          <rect x={12} y={10} width={1256} height={242} rx={3} fill="none" stroke="#1E293B" strokeDasharray="4 4" />
          <text x={22} y={24} fontSize="9" fill="#64748B" fontFamily="IBM Plex Mono, monospace">
            SULFURIC ACID PLANT · DOUBLE CONTACT DOUBLE ABSORPTION (DCDA · 2,000 TPD)
          </text>

          <rect x={12} y={270} width={316} height={284} rx={3} fill="none" stroke="#1E293B" strokeDasharray="4 4" />
          <text
            x={22}
            y={284}
            fontSize="9"
            fill="#60A5FA"
            fontFamily="IBM Plex Mono, monospace"
            className="cursor-pointer"
            onClick={() => setActiveScreen('water-treatment')}
          >
            WATER TREATMENT &amp; COOLING TOWER (WTP) →
          </text>

          <rect x={336} y={270} width={598} height={284} rx={3} fill="none" stroke="#1E293B" strokeDasharray="4 4" />
          <text x={346} y={284} fontSize="9" fill="#64748B" fontFamily="IBM Plex Mono, monospace">
            THERMAL POWER PLANT · CONDENSING RANKINE STEAM CYCLE (42 BAR / 430 °C)
          </text>

          <rect x={942} y={270} width={326} height={284} rx={3} fill="none" stroke="#1E293B" strokeDasharray="4 4" />
          <text
            x={952}
            y={284}
            fontSize="9"
            fill="#34D399"
            fontFamily="IBM Plex Mono, monospace"
            className="cursor-pointer"
            onClick={() => setActiveScreen('electrical')}
          >
            ELECTRICAL DISTRIBUTION &amp; SUBSTATION →
          </text>

          {/* ================================================================= */}
          {/* PIPING — UPPER DCDA SULFURIC ACID PLANT                           */}
          {/* ================================================================= */}
          {/* Melter TK-102 -> TK-101 -> Filter FL-101 -> P-101A -> FV-101 -> Furnace R-101 */}
          <PipeLine d="M 62,102 L 82,102" color={STREAM_COLORS.sulfur} active={pv.sulfurFeedSupplyTph > 0.2} speed="slow" width={3.2} />
          <PipeLine d="M 134,102 L 154,102" color={STREAM_COLORS.sulfur} active={sulfurActive} speed="slow" width={3.2} />
          <PipeLine d="M 186,102 L 288,102" color={STREAM_COLORS.sulfur} active={sulfurActive} speed="med" width={3.5} />
          <FlowArrow x={282} y={102} color={STREAM_COLORS.sulfur} />

          {/* Air Intake -> FL-201 -> BL-101 -> FV-201 -> E-100 -> Furnace R-101 */}
          <PipeLine d="M 24,202 L 42,202" color={STREAM_COLORS.air} active={airActive} speed="fast" width={3.2} />
          <PipeLine d="M 74,202 L 194,202" color={STREAM_COLORS.air} active={airActive} speed="fast" width={3.5} />
          <PipeLine d="M 226,202 L 266,202 L 266,136 L 288,136" color={STREAM_COLORS.air} active={airActive} speed="fast" width={3.5} />
          <FlowArrow x={282} y={136} color={STREAM_COLORS.air} />

          {/* Furnace R-101 -> WHB E-101 */}
          <PipeLine d="M 404,118 L 448,118" color={STREAM_COLORS.hotGas} active={gasActive} speed="fast" width={5.5} />
          <FlowArrow x={442} y={118} color={STREAM_COLORS.hotGas} />

          {/* WHB E-101 -> Catalytic Converter R-201 Bed 1 */}
          <PipeLine d="M 552,118 L 620,118 L 620,66 L 642,66" color={STREAM_COLORS.warmGas} active={gasActive} speed="fast" width={4.5} />
          <FlowArrow x={635} y={66} color={STREAM_COLORS.warmGas} />

          {/* Bed 2 -> Hot Interpass E-201 -> Bed 3 */}
          <PipeLine d="M 744,102 L 786,102 L 786,126 L 744,126" color={STREAM_COLORS.hotGas} active={gasActive} speed="med" width={3.2} />

          {/* Bed 3 -> Cold Interpass E-202 -> IPAT T-301 bottom */}
          <PipeLine d="M 744,146 L 800,146 L 800,174 L 874,174" color={STREAM_COLORS.hotGas} active={gasActive} speed="med" width={4} />
          <FlowArrow x={868} y={174} color={STREAM_COLORS.hotGas} />

          {/* IPAT T-301 top -> Return through E-202 -> Bed 4 */}
          <PipeLine d="M 898,64 L 898,42 L 820,42 L 820,192 L 744,192" color={STREAM_COLORS.warmGas} active={gasActive} speed="med" width={3.2} />
          <FlowArrow x={752} y={192} angle={180} color={STREAM_COLORS.warmGas} />

          {/* Bed 4 -> FAT T-302 bottom */}
          <PipeLine d="M 744,214 L 972,214 L 972,174 L 998,174" color={STREAM_COLORS.warmGas} active={gasActive} speed="med" width={3.8} />
          <FlowArrow x={992} y={174} color={STREAM_COLORS.warmGas} />

          {/* FAT T-302 top -> Stack */}
          <PipeLine d="M 1022,64 L 1022,34 L 1068,34" color={STREAM_COLORS.tailGas} active={gasActive} speed="slow" width={3} />
          <FlowArrow x={1064} y={34} color={STREAM_COLORS.tailGas} />
          <text x={1074} y={37} fontSize="8" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">
            STACK {fmt(pv.stackSo2Ppm, 0)} ppm SO₂
          </text>

          {/* IPAT Acid circulation loop T-301 -> P-301A -> E-301 -> T-301 */}
          <PipeLine d="M 898,196 L 898,236 L 948,236 L 948,84 L 922,84" color={STREAM_COLORS.acid} active={acidActive} speed="med" width={3} />
          {/* FAT Acid circulation + Product bleed -> 4 Tanks (TK-301..304) -> P-401A -> 3 Truck Loading Bays */}
          <PipeLine d="M 1022,196 L 1022,236 L 1076,236 L 1076,84 L 1046,84" color={STREAM_COLORS.acid} active={acidActive} speed="med" width={2.8} />
          <PipeLine d="M 1076,120 L 1104,120" color={STREAM_COLORS.acid} active={prodActive} speed="slow" width={3.2} />
          <PipeLine d="M 1104,78 L 1110,78" color={STREAM_COLORS.acid} active={prodActive} speed="slow" width={2.6} />
          <PipeLine d="M 1104,158 L 1110,158" color={STREAM_COLORS.acid} active={prodActive} speed="slow" width={2.6} />
          <PipeLine d="M 1188,208 L 1222,208 L 1222,102" color={STREAM_COLORS.acid} active={pv.acidLoadingFlowTph > 1} speed="slow" width={2.8} />
          <PipeLine d="M 1222,102 L 1236,102" color={STREAM_COLORS.acid} active={pv.bay1LoadingFlowTph > 0.5} speed="slow" width={2.4} />
          <PipeLine d="M 1222,150 L 1236,150" color={STREAM_COLORS.acid} active={pv.bay2LoadingFlowTph > 0.5} speed="slow" width={2.4} />
          <PipeLine d="M 1222,198 L 1236,198" color={STREAM_COLORS.acid} active={pv.bay3LoadingFlowTph > 0.5} speed="slow" width={2.4} />

          {/* ================================================================= */}
          {/* INTER-PLANT WATER PIPE RACK (WTP -> ACID DILUTION & DEAERATOR)    */}
          {/* ================================================================= */}
          {/* DM Water from P-602A splitting: right to V-501 Deaerator AND up along y=260 rack to IPAT dilution */}
          <PipeLine d="M 322,340 L 354,340" color="#38BDF8" active={dmActive} speed="med" width={3.2} />
          <FlowArrow x={349} y={340} color="#38BDF8" />
          <PipeLine d="M 310,324 L 310,260 L 898,260 L 898,236" color="#38BDF8" active={pv.dilutionWaterTph > 0.2} speed="slow" width={2.6} />
          <text x={598} y={257} textAnchor="middle" fontSize="7.5" fill="#38BDF8" fontFamily="IBM Plex Mono, monospace">
            DM ACID DILUTION WATER (FV-402: {fmt(pv.dilutionWaterTph, 1)} t/h)
          </text>

          {/* ================================================================= */}
          {/* PIPING — WTP & COOLING TOWER LOOP                                 */}
          {/* ================================================================= */}
          {/* Raw water -> TK-601 -> P-601A -> RO-601 -> MB-601 -> TK-602 -> P-602A */}
          <PipeLine d="M 18,332 L 32,332" color={STREAM_COLORS.water} active={pv.rawWaterFlowM3h > 5} speed="med" width={3} />
          <PipeLine d="M 78,338 L 128,338" color={STREAM_COLORS.water} active={roActive} speed="med" width={2.8} />
          <PipeLine d="M 176,338 L 242,338" color="#38BDF8" active={roActive} speed="med" width={2.8} />
          <PipeLine d="M 290,340 L 308,340" color="#38BDF8" active={dmActive} speed="med" width={3} />
          {/* Clarifier makeup to Cooling Tower CT-501 */}
          <PipeLine d="M 55,368 L 55,442" color={STREAM_COLORS.water} active={pv.cwMakeupM3h > 2} speed="slow" width={2.5} />

          {/* Cooling Water Closed Loop: CT-501 -> CW-101A -> CN-101 Condenser -> Warm Return -> CT-501 */}
          <PipeLine d="M 134,474 L 222,474 L 696,474" color={STREAM_COLORS.water} active={cwActive} speed="fast" width={3.8} />
          <FlowArrow x={690} y={474} color={STREAM_COLORS.water} />
          <PipeLine d="M 696,506 L 134,506" color="#60A5FA" active={cwActive} speed="fast" width={3.4} />
          <FlowArrow x={142} y={506} angle={180} color="#60A5FA" />
          <text x={252} y={519} fontSize="7.2" fill="#93C5FD" fontFamily="IBM Plex Mono, monospace">
            WARM CW RETURN ({fmt(pv.cwOutletTempC, 1)} °C)
          </text>

          {/* ================================================================= */}
          {/* PIPING — STEAM & RANKINE CYCLE                                    */}
          {/* ================================================================= */}
          {/* WHB E-101 Steam Riser -> V-201 Drum & Downcomer */}
          <PipeLine d="M 484,156 L 484,296" color={STREAM_COLORS.steam} active={steamActive} speed="fast" width={4.2} />
          <FlowArrow x={484} y={288} angle={90} color={STREAM_COLORS.steam} />
          <PipeLine d="M 518,296 L 518,156" color={STREAM_COLORS.water} active={bfwActive} speed="med" width={3.4} />
          <FlowArrow x={518} y={164} angle={-90} color={STREAM_COLORS.water} />

          {/* Deaerator V-501 -> P-201A -> E-103 Economizer -> V-201 Drum */}
          <PipeLine d="M 418,366 L 544,366 L 544,322 L 538,322" color={STREAM_COLORS.water} active={bfwActive} speed="med" width={3.4} />
          {/* Condensate Return CN-101 -> V-501 */}
          <PipeLine d="M 696,456 L 386,456 L 386,388" color={STREAM_COLORS.water} active={bfwActive || turbActive} speed="med" width={3.2} />
          <FlowArrow x={386} y={394} angle={-90} color={STREAM_COLORS.water} />

          {/* V-201 Drum -> E-102 Superheater -> TV-101 -> ST-101 Turbine */}
          <PipeLine d="M 546,316 L 704,316" color={STREAM_COLORS.steam} active={steamActive} speed="fast" width={4.5} />
          <FlowArrow x={696} y={316} color={STREAM_COLORS.steam} />

          {/* Turbine Exhaust -> CN-101 Condenser */}
          <PipeLine d="M 744,352 L 744,440" color={STREAM_COLORS.steam} active={turbActive} speed="med" width={5.5} />
          <FlowArrow x={744} y={434} angle={90} color={STREAM_COLORS.steam} />

          {/* ================================================================= */}
          {/* PIPING — ELECTRICAL GENERATION, AUX BUS & SUBSTATION              */}
          {/* ================================================================= */}
          {/* GEN-101 -> CB-102 -> 11 kV Bus -> TR-101 -> CB-101 -> SS-200 */}
          <PipeLine d="M 880,316 L 1122,316" color={STREAM_COLORS.electric} active={powerActive && equipment['CB-102'].status === 'RUNNING'} speed="fast" width={4} />
          <FlowArrow x={1116} y={316} color={STREAM_COLORS.electric} />
          {/* 11 kV Bus -> TR-102 -> 6.6 kV Aux Bus */}
          <PipeLine d="M 990,316 L 990,446" color="#38BDF8" active={auxLive} speed="med" width={3.2} />
          <line x1={956} y1={446} x2={1108} y2={446} stroke={auxLive ? '#38BDF8' : '#475569'} strokeWidth={3.5} />

          {/* ================================================================= */}
          {/* EQUIPMENT SYMBOLS — ACID PLANT                                    */}
          {/* ================================================================= */}
          <TankSymbol x={20} y={62} w={42} h={64} levelPct={74} liquidColor={STREAM_COLORS.sulfur} tag="TK-102" label="Melter" status={equipment['TK-102'].status} onClick={() => open('TK-102')} />
          <TankSymbol x={82} y={54} w={52} h={74} levelPct={pv.sulfurTankLevel} liquidColor={STREAM_COLORS.sulfur} tag="TK-101" label="Sulfur" status={equipment['TK-101'].status} onClick={() => open('TK-101')} />

          {/* Filter FL-101 */}
          <g onClick={() => open('FL-101')} className="cursor-pointer">
            <rect x={154} y={84} width={32} height={36} rx={4} fill="#141C26" stroke="#EAB308" strokeWidth={1.4} />
            <line x1={164} y1={90} x2={164} y2={114} stroke="#EAB308" strokeDasharray="2 2" />
            <line x1={176} y1={90} x2={176} y2={114} stroke="#EAB308" strokeDasharray="2 2" />
            <text x={170} y={132} textAnchor="middle" fontSize="7.5" fontWeight="600" fill="#CBD5E1" fontFamily="IBM Plex Mono, monospace">FL-101</text>
          </g>

          <PumpSymbol cx={208} cy={102} r={11} tag="P-101A" status={equipment['P-101A'].status} onClick={() => open('P-101A')} />
          <ControlValveSymbol cx={248} cy={102} tag="FV-101" position={equipment['FV-101'].position ?? 60} onClick={() => open('FV-101')} />

          {/* Air Filter FL-201 */}
          <g onClick={() => open('FL-201')} className="cursor-pointer">
            <rect x={42} y={184} width={32} height={36} rx={3} fill="#141C26" stroke="#94A3B8" strokeWidth={1.4} />
            <line x1={52} y1={190} x2={52} y2={214} stroke="#94A3B8" strokeDasharray="3 2" />
            <line x1={64} y1={190} x2={64} y2={214} stroke="#94A3B8" strokeDasharray="3 2" />
            <text x={58} y={232} textAnchor="middle" fontSize="7.5" fill="#CBD5E1" fontFamily="IBM Plex Mono, monospace">FL-201</text>
          </g>

          {/* Blower BL-101 */}
          <g onClick={() => open('BL-101')} className="cursor-pointer">
            <polygon points="94,185 130,192 130,212 94,219" fill={statusFill(equipment['BL-101'].status)} stroke={statusStroke(equipment['BL-101'].status)} strokeWidth={1.7} />
            <text x={112} y={205} textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#E2E8F0" fontFamily="IBM Plex Mono, monospace">BL</text>
            <text x={112} y={232} textAnchor="middle" fontSize="8" fontWeight="600" fill="#CBD5E1" fontFamily="IBM Plex Mono, monospace">BL-101</text>
          </g>

          <ControlValveSymbol cx={162} cy={202} tag="FV-201" position={equipment['FV-201'].position ?? 65} onClick={() => open('FV-201')} />
          <HeatExchangerSymbol cx={212} cy={202} r={14} tag="E-100" label="Dry/Preht" accent="#94A3B8" onClick={() => open('E-100')} />

          {/* Sulfur Furnace R-101 */}
          <g onClick={() => open('R-101')} className="cursor-pointer">
            <rect x={288} y={84} width={116} height={68} rx={15} fill="#151C26" stroke={isAlarm('TT-101') ? '#EF4444' : '#F97316'} strokeWidth={1.8} />
            <rect x={298} y={94} width={96} height={48} rx={9} fill="url(#furnaceFlame)" />
            <line x1={358} y1={95} x2={358} y2={141} stroke="#0B0F14" strokeWidth={2.5} strokeDasharray="4 4" />
            <text x={346} y={115} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#F8FAFC" fontFamily="IBM Plex Mono, monospace">R-101</text>
            <text x={346} y={128} textAnchor="middle" fontSize="7.8" fill="#FED7AA" fontFamily="IBM Plex Mono, monospace">S + O₂ → SO₂</text>
            <text x={346} y={165} textAnchor="middle" fontSize="8" fill="#94A3B8">Sulfur Furnace</text>
          </g>

          {/* WHB E-101 */}
          <g onClick={() => open('E-101')} className="cursor-pointer">
            <rect x={448} y={84} width={104} height={72} rx={8} fill="#121D28" stroke="#7DD3FC" strokeWidth={1.7} />
            {[100, 112, 124, 136].map((ty) => (
              <line key={ty} x1={458} y1={ty} x2={542} y2={ty} stroke="#F97316" strokeOpacity={0.55} strokeWidth={2} />
            ))}
            <text x={500} y={116} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#F8FAFC" fontFamily="IBM Plex Mono, monospace">E-101</text>
            <text x={500} y={130} textAnchor="middle" fontSize="8" fill="#BAE6FD" fontFamily="IBM Plex Mono, monospace">{fmt(pv.whbHeatMw, 1)} MWth</text>
            <text x={500} y={77} textAnchor="middle" fontSize="8" fill="#94A3B8">Waste Heat Boiler</text>
          </g>

          {/* Converter R-201 */}
          <g onClick={() => open('R-201')} className="cursor-pointer">
            <rect x={642} y={48} width={102} height={176} rx={11} fill="#131B25" stroke={isAlarm('PDT-301') || isAlarm('TT-301') ? '#EF4444' : '#64748B'} strokeWidth={1.8} />
            {[
              { label: 'B1', temp: pv.bed1OutTemp, y: 60, color: '#EA580C' },
              { label: 'B2', temp: pv.bed2OutTemp, y: 98, color: '#F97316' },
              { label: 'B3', temp: pv.bed3OutTemp, y: 136, color: '#FB923C' },
              { label: 'B4', temp: pv.bed4OutTemp, y: 184, color: '#F59E0B' },
            ].map((b) => (
              <g key={b.label}>
                <rect x={652} y={b.y} width={82} height={26} rx={2} fill={b.color} fillOpacity={0.22} stroke={b.color} strokeWidth={0.9} />
                <text x={659} y={b.y + 16} fontSize="8" fontWeight="600" fill="#FDE68A" fontFamily="IBM Plex Mono, monospace">{b.label}</text>
                <text x={727} y={b.y + 16} textAnchor="end" fontSize="8.2" fontWeight="600" fill="#F8FAFC" fontFamily="IBM Plex Mono, monospace">{fmt(b.temp, 0)}°C</text>
              </g>
            ))}
            <text x={693} y={238} textAnchor="middle" fontSize="8" fontWeight="600" fill="#E2E8F0" fontFamily="IBM Plex Mono, monospace">R-201 Converter</text>
          </g>

          {/* Interpass Heat Exchangers E-201 & E-202 */}
          <HeatExchangerSymbol cx={786} cy={112} r={13} tag="E-201" accent="#FB923C" onClick={() => open('E-201')} />
          <HeatExchangerSymbol cx={818} cy={166} r={13} tag="E-202" accent="#FDBA74" onClick={() => open('E-202')} />

          {/* IPAT T-301 & Loop */}
          <g onClick={() => open('T-301')} className="cursor-pointer">
            <rect x={874} y={64} width={48} height={132} rx={10} fill="#171421" stroke="#DB2777" strokeWidth={1.6} />
            <rect x={879} y={96} width={38} height={66} fill="#DB2777" fillOpacity={0.12} stroke="#9D174D" strokeDasharray="3 2" />
            <text x={898} y={84} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#FBCFE8" fontFamily="IBM Plex Mono, monospace">T-301</text>
            <text x={898} y={134} textAnchor="middle" fontSize="7.5" fill="#F8FAFC" fontFamily="IBM Plex Mono, monospace">IPAT</text>
          </g>
          <PumpSymbol cx={922} cy={236} r={9} tag="P-301A" status={equipment['P-301A'].status} onClick={() => open('P-301A')} />
          <HeatExchangerSymbol cx={948} cy={148} r={12} tag="E-301" accent="#F472B6" onClick={() => open('E-301')} />

          {/* FAT T-302 & Loop */}
          <g onClick={() => open('T-302')} className="cursor-pointer">
            <rect x={998} y={64} width={48} height={132} rx={10} fill="#171421" stroke="#DB2777" strokeWidth={1.6} />
            <rect x={1003} y={96} width={38} height={66} fill="#DB2777" fillOpacity={0.12} stroke="#9D174D" strokeDasharray="3 2" />
            <text x={1022} y={84} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#FBCFE8" fontFamily="IBM Plex Mono, monospace">T-302</text>
            <text x={1022} y={134} textAnchor="middle" fontSize="7.5" fill="#F8FAFC" fontFamily="IBM Plex Mono, monospace">FAT</text>
          </g>
          <PumpSymbol cx={1048} cy={236} r={9} tag="P-302A" status={equipment['P-302A'].status} onClick={() => open('P-302A')} />
          <HeatExchangerSymbol cx={1076} cy={156} r={12} tag="E-302" accent="#F472B6" onClick={() => open('E-302')} />

          {/* Product Storage Farm (4 Tanks: TK-301..304) & 3 Truck Loading Bays */}
          {[
            { id: 'TK-301', x: 1110, y: 54, lvl: pv.acidTank1LevelPct },
            { id: 'TK-302', x: 1152, y: 54, lvl: pv.acidTank2LevelPct },
            { id: 'TK-303', x: 1110, y: 132, lvl: pv.acidTank3LevelPct },
            { id: 'TK-304', x: 1152, y: 132, lvl: pv.acidTank4LevelPct },
          ].map((tk) => {
            const clamped = Math.max(0, Math.min(100, tk.lvl));
            const fh = (36 * clamped) / 100;
            const st = equipment[tk.id]?.status ?? 'RUNNING';
            return (
              <g key={tk.id} onClick={() => open(tk.id)} className="cursor-pointer">
                <title>{`${tk.id} (${fmt(clamped, 1)}%) — Click for faceplate`}</title>
                <rect x={tk.x} y={tk.y} width={34} height={44} rx={4} fill="#101720" stroke={st === 'RUNNING' ? '#475569' : '#F59E0B'} strokeWidth={1.3} />
                <rect x={tk.x + 2} y={tk.y + 42 - fh} width={30} height={fh} fill={STREAM_COLORS.acid} fillOpacity={0.55} />
                <text x={tk.x + 17} y={tk.y + 26} textAnchor="middle" fontSize="8" fontWeight="700" fill="#F8FAFC" fontFamily="IBM Plex Mono, monospace">
                  {clamped.toFixed(0)}%
                </text>
                <text x={tk.x + 17} y={tk.y + 54} textAnchor="middle" fontSize="6.8" fill="#CBD5E1" fontFamily="IBM Plex Mono, monospace">
                  {tk.id}
                </text>
              </g>
            );
          })}
          <PumpSymbol cx={1202} cy={208} r={8.5} tag="P-401A" status={equipment['P-401A'].status} onClick={() => open('P-401A')} />
          {[
            { id: 'XV-401', label: 'B1', y: 102, flow: pv.bay1LoadingFlowTph },
            { id: 'XV-402', label: 'B2', y: 150, flow: pv.bay2LoadingFlowTph },
            { id: 'XV-403', label: 'B3', y: 198, flow: pv.bay3LoadingFlowTph },
          ].map((b) => {
            const on = equipment['P-401A']?.status === 'RUNNING' && b.flow > 0.5;
            return (
              <g key={b.id} onClick={() => open(b.id)} className="cursor-pointer">
                <title>{`${b.label} Truck Bay (${b.id}): ${fmt(b.flow, 1)} t/h`}</title>
                <rect x={1236} y={b.y - 14} width={26} height={28} rx={3} fill="#131B26" stroke={on ? '#DB2777' : '#475569'} strokeWidth={1.2} />
                <text x={1249} y={b.y - 2} textAnchor="middle" fontSize="6.8" fontWeight="700" fill="#E2E8F0" fontFamily="IBM Plex Mono, monospace">{b.label}</text>
                <text x={1249} y={b.y + 8} textAnchor="middle" fontSize="6.5" fill={on ? '#F472B6' : '#64748B'} fontFamily="IBM Plex Mono, monospace">{fmt(b.flow, 0)}t</text>
              </g>
            );
          })}

          {/* ================================================================= */}
          {/* EQUIPMENT SYMBOLS — WATER TREATMENT & COOLING TOWER               */}
          {/* ================================================================= */}
          <TankSymbol x={32} y={298} w={46} h={64} levelPct={pv.clarifierLevelPct} liquidColor="#3B82F6" tag="TK-601" label="Clarifier" status={equipment['TK-601'].status} onClick={() => open('TK-601')} />
          <PumpSymbol cx={104} cy={338} r={9} tag="P-601A" status={equipment['P-601A'].status} onClick={() => open('P-601A')} />

          {/* RO Skid RO-601 */}
          <g onClick={() => open('RO-601')} className="cursor-pointer">
            <rect x={128} y={316} width={48} height={42} rx={4} fill="#101B29" stroke={isAlarm('AT-601') ? '#EF4444' : '#38BDF8'} strokeWidth={1.6} />
            <line x1={134} y1={328} x2={170} y2={328} stroke="#38BDF8" strokeDasharray="3 2" strokeWidth={1.2} />
            <line x1={134} y1={346} x2={170} y2={346} stroke="#38BDF8" strokeDasharray="3 2" strokeWidth={1.2} />
            <text x={152} y={341} textAnchor="middle" fontSize="8" fontWeight="700" fill="#E0F2FE" fontFamily="IBM Plex Mono, monospace">RO-601</text>
            <text x={152} y={370} textAnchor="middle" fontSize="7" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">{fmt(pv.roPermeateFlowM3h, 1)} m³/h</text>
          </g>

          {/* Mixed Bed Polisher MB-601 */}
          <g onClick={() => open('MB-601')} className="cursor-pointer">
            <rect x={194} y={316} width={28} height={42} rx={6} fill="#101B29" stroke="#38BDF8" strokeWidth={1.5} />
            <text x={208} y={341} textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#BAE6FD" fontFamily="IBM Plex Mono, monospace">MB</text>
            <text x={208} y={370} textAnchor="middle" fontSize="7" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">{fmt(pv.dmWaterConductivityUsCm, 2)}µS</text>
          </g>

          <TankSymbol x={242} y={298} w={48} h={64} levelPct={pv.dmTankLevelPct} liquidColor="#38BDF8" tag="TK-602" label="DM Tank" status={equipment['TK-602'].status} onClick={() => open('TK-602')} />
          <PumpSymbol cx={310} cy={340} r={9} tag="P-602A" status={equipment['P-602A'].status} onClick={() => open('P-602A')} />

          {/* Cooling Tower CT-501 */}
          <g onClick={() => open('CT-501')} className="cursor-pointer">
            <polygon
              points="40,516 56,436 118,436 134,516"
              fill={statusFill(equipment['CT-501'].status)}
              stroke={isAlarm('TT-602') ? '#EF4444' : statusStroke(equipment['CT-501'].status)}
              strokeWidth={1.8}
            />
            <rect x={72} y={426} width={30} height={10} rx={2} fill="#1E293B" stroke={statusStroke(equipment['CT-501'].status)} />
            <line x1={52} y1={462} x2={122} y2={462} stroke="#38BDF8" strokeDasharray="3 2" strokeWidth={1.2} />
            <line x1={46} y1={486} x2={128} y2={486} stroke="#38BDF8" strokeDasharray="3 2" strokeWidth={1.2} />
            <text x={87} y={452} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#E0F2FE" fontFamily="IBM Plex Mono, monospace">CT-501</text>
            <text x={87} y={505} textAnchor="middle" fontSize="7.5" fill="#7DD3FC" fontFamily="IBM Plex Mono, monospace">{fmt(pv.coolingTowerBasinTempC, 1)} °C</text>
            <text x={87} y={530} textAnchor="middle" fontSize="7.5" fill="#94A3B8">Cooling Tower</text>
          </g>

          <PumpSymbol cx={200} cy={474} r={11} tag="CW-101A" status={equipment['CW-101A'].status} onClick={() => open('CW-101A')} />

          {/* ================================================================= */}
          {/* EQUIPMENT SYMBOLS — THERMAL POWER PLANT (RANKINE CYCLE)           */}
          {/* ================================================================= */}
          {/* Deaerator V-501 */}
          <g onClick={() => open('V-501')} className="cursor-pointer">
            <rect x={354} y={346} width={64} height={40} rx={10} fill="#111C28" stroke="#3B82F6" strokeWidth={1.6} />
            <rect x={374} y={326} width={24} height={22} rx={5} fill="#111C28" stroke="#3B82F6" strokeWidth={1.3} />
            <text x={386} y={366} textAnchor="middle" fontSize="8" fontWeight="700" fill="#DBEAFE" fontFamily="IBM Plex Mono, monospace">V-501</text>
            <text x={386} y={378} textAnchor="middle" fontSize="7" fill="#93C5FD" fontFamily="IBM Plex Mono, monospace">{fmt(pv.deaeratorTempC, 0)}°C</text>
            <text x={386} y={399} textAnchor="middle" fontSize="7.5" fill="#94A3B8">Deaerator</text>
          </g>

          <PumpSymbol cx={454} cy={366} r={11} tag="P-201A" status={equipment['P-201A'].status} onClick={() => open('P-201A')} />
          <HeatExchangerSymbol cx={512} cy={366} r={14} tag="E-103" label="Eco" accent="#60A5FA" onClick={() => open('E-103')} />

          {/* Steam Drum V-201 */}
          <g onClick={() => open('V-201')} className="cursor-pointer">
            <rect x={452} y={294} width={96} height={44} rx={16} fill="#0E1722" stroke={isAlarm('LT-201') || isAlarm('PT-201') ? '#EF4444' : '#7DD3FC'} strokeWidth={1.7} />
            {(() => {
              const lvl = Math.max(0, Math.min(100, pv.steamDrumLevelPct));
              const h = (36 * lvl) / 100;
              return <rect x={459} y={334 - h} width={82} height={h} rx={5} fill="#2563EB" fillOpacity={0.5} />;
            })()}
            <text x={500} y={314} textAnchor="middle" fontSize="8.8" fontWeight="700" fill="#F8FAFC" fontFamily="IBM Plex Mono, monospace">V-201 Drum</text>
            <text x={500} y={326} textAnchor="middle" fontSize="7.8" fill="#BAE6FD" fontFamily="IBM Plex Mono, monospace">LVL {fmt(pv.steamDrumLevelPct, 0)}%</text>
          </g>

          <HeatExchangerSymbol cx={596} cy={316} r={15} tag="E-102" label="Superhtr" accent="#7DD3FC" onClick={() => open('E-102')} />
          <ControlValveSymbol cx={656} cy={316} tag="TV-101" position={equipment['TV-101'].position ?? 71} onClick={() => open('TV-101')} />

          {/* Turbine ST-101 */}
          <g onClick={() => open('ST-101')} className="cursor-pointer">
            <polygon points="704,298 784,282 784,354 704,338" fill={statusFill(equipment['ST-101'].status)} stroke={isAlarm('VT-501') ? '#EF4444' : statusStroke(equipment['ST-101'].status)} strokeWidth={1.9} />
            <line x1={784} y1={316} x2={826} y2={316} stroke="#CBD5E1" strokeWidth={4.5} />
            <text x={744} y={314} textAnchor="middle" fontSize="9" fontWeight="700" fill="#F8FAFC" fontFamily="IBM Plex Mono, monospace">ST-101</text>
            <text x={744} y={327} textAnchor="middle" fontSize="7.5" fill="#CBD5E1" fontFamily="IBM Plex Mono, monospace">{fmt(pv.turbineSpeedRpm, 0)} RPM</text>
          </g>

          {/* Generator GEN-101 */}
          <g onClick={() => open('GEN-101')} className="cursor-pointer">
            <circle cx={852} cy={316} r={26} fill={statusFill(equipment['GEN-101'].status)} stroke={statusStroke(equipment['GEN-101'].status)} strokeWidth={2} />
            <text x={852} y={312} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#F8FAFC" fontFamily="IBM Plex Mono, monospace">GEN</text>
            <text x={852} y={326} textAnchor="middle" fontSize="8" fill="#6EE7B7" fontFamily="IBM Plex Mono, monospace">{fmt(pv.generatorPowerMw, 1)} MW</text>
            <text x={852} y={354} textAnchor="middle" fontSize="7.8" fontWeight="600" fill="#CBD5E1" fontFamily="IBM Plex Mono, monospace">GEN-101</text>
          </g>

          {/* Condenser CN-101 */}
          <g onClick={() => open('CN-101')} className="cursor-pointer">
            <rect x={696} y={440} width={96} height={74} rx={10} fill="#101B29" stroke={isAlarm('PT-501') ? '#EF4444' : '#3B82F6'} strokeWidth={1.7} />
            <polyline points="708,476 726,464 744,488 762,464 780,476" fill="none" stroke="#60A5FA" strokeWidth={1.6} />
            <text x={744} y={456} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#DBEAFE" fontFamily="IBM Plex Mono, monospace">CN-101 Cond.</text>
            <text x={744} y={504} textAnchor="middle" fontSize="7.5" fill="#93C5FD" fontFamily="IBM Plex Mono, monospace">{fmt(pv.condenserPressureBar, 3)} bar(a)</text>
          </g>

          {/* ================================================================= */}
          {/* EQUIPMENT SYMBOLS — ELECTRICAL DISTRIBUTION & SUBSTATION SS-200   */}
          {/* ================================================================= */}
          {/* CB-102 */}
          <g onClick={() => open('CB-102')} className="cursor-pointer">
            <rect x={954} y={307} width={18} height={18} fill={equipment['CB-102'].status === 'RUNNING' ? '#064E3B' : '#3A1219'} stroke={statusStroke(equipment['CB-102'].status)} strokeWidth={1.6} />
            <text x={963} y={336} textAnchor="middle" fontSize="7.2" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">CB-102</text>
          </g>

          {/* TR-101 */}
          <g onClick={() => open('TR-101')} className="cursor-pointer">
            <circle cx={1020} cy={316} r={12} fill="#0F1722" stroke="#10B981" strokeWidth={1.6} />
            <circle cx={1035} cy={316} r={12} fill="none" stroke="#10B981" strokeWidth={1.6} />
            <text x={1027} y={340} textAnchor="middle" fontSize="7.5" fontWeight="600" fill="#CBD5E1" fontFamily="IBM Plex Mono, monospace">TR-101</text>
            <text x={1027} y={350} textAnchor="middle" fontSize="6.8" fill="#64748B" fontFamily="IBM Plex Mono, monospace">{fmt(pv.tr101LoadPct, 0)}% MVA</text>
          </g>

          {/* CB-101 */}
          <g onClick={() => open('CB-101')} className="cursor-pointer">
            <rect x={1076} y={307} width={18} height={18} fill={equipment['CB-101'].status === 'RUNNING' ? '#064E3B' : '#3A1219'} stroke={statusStroke(equipment['CB-101'].status)} strokeWidth={1.6} />
            <text x={1085} y={336} textAnchor="middle" fontSize="7.2" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">CB-101</text>
          </g>

          {/* TR-102 Aux Transformer */}
          <g onClick={() => open('TR-102')} className="cursor-pointer">
            <circle cx={990} cy={380} r={11} fill="#0F1722" stroke="#38BDF8" strokeWidth={1.6} />
            <circle cx={990} cy={394} r={11} fill="none" stroke="#38BDF8" strokeWidth={1.6} />
            <text x={1006} y={390} fontSize="7.2" fontWeight="600" fill="#7DD3FC" fontFamily="IBM Plex Mono, monospace">TR-102</text>
          </g>

          {/* 6.6 kV Plant Aux Feeder Badges */}
          <g onClick={() => setActiveScreen('electrical')} className="cursor-pointer">
            <rect x={956} y={456} width={152} height={78} rx={4} fill="#0F1722" stroke="#2D3B4E" strokeWidth={1.2} />
            <text x={964} y={471} fontSize="7.5" fontWeight="700" fill="#7DD3FC" fontFamily="IBM Plex Mono, monospace">
              6.6 kV AUX BUS ({fmt(pv.auxPowerMw, 2)} MW)
            </text>
            <text x={964} y={486} fontSize="7" fill="#CBD5E1" fontFamily="IBM Plex Mono, monospace">
              Acid MCC (CB-104): {pv.auxAcidPlantKw} kW
            </text>
            <text x={964} y={499} fontSize="7" fill="#CBD5E1" fontFamily="IBM Plex Mono, monospace">
              Power/CW (CB-105): {pv.auxPowerIslandKw} kW
            </text>
            <text x={964} y={512} fontSize="7" fill="#CBD5E1" fontFamily="IBM Plex Mono, monospace">
              WTP/Util (CB-106): {pv.auxWtpAndUtilsKw} kW
            </text>
            <text x={964} y={526} fontSize="6.8" fill="#60A5FA" fontFamily="IBM Plex Mono, monospace">
              Click to open SLD Switchgear →
            </text>
          </g>

          {/* Receiving Consumer Substation SS-200 Card */}
          <g onClick={() => setActiveScreen('substation')} className="cursor-pointer">
            <rect
              x={1122}
              y={292}
              width={136}
              height={138}
              rx={4}
              fill="#0E1B24"
              stroke={exportActive && pv.substationBus33Kv > 28 ? '#10B981' : '#F59E0B'}
              strokeWidth={1.6}
            />
            <text x={1132} y={309} fontSize="8.5" fontWeight="700" fill="#6EE7B7" fontFamily="IBM Plex Mono, monospace">
              SS-200 SUBSTATION
            </text>
            <text x={1132} y={323} fontSize="7.2" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">
              132/33/11 kV · {equipment['CB-200']?.status === 'RUNNING' ? 'GRID TIED' : 'ISLAND'}
            </text>
            <line x1={1130} y1={330} x2={1250} y2={330} stroke="#1E293B" />
            <text x={1132} y={345} fontSize="7.2" fill="#CBD5E1" fontFamily="IBM Plex Mono, monospace">
              Phosphate: {fmt(pv.substationPhosphateMw, 1)} MW
            </text>
            <text x={1132} y={359} fontSize="7.2" fill="#CBD5E1" fontFamily="IBM Plex Mono, monospace">
              Electrolysis: {fmt(pv.substationElectrolysisMw, 1)} MW
            </text>
            <text x={1132} y={373} fontSize="7.2" fill="#CBD5E1" fontFamily="IBM Plex Mono, monospace">
              Town / BESS: {fmt(pv.substationTownGridMw + pv.substationLoadBankMw, 1)} MW
            </text>
            <text x={1132} y={392} fontSize="8" fontWeight="700" fill="#38BDF8" fontFamily="IBM Plex Mono, monospace">
              Total: {fmt(pv.substationLoadMw, 2)} MW
            </text>
            <text x={1132} y={406} fontSize="7" fill={pv.externalGridExchangeMw >= 0 ? '#34D399' : '#FB923C'} fontFamily="IBM Plex Mono, monospace">
              Grid: {pv.externalGridExchangeMw >= 0 ? '+' : ''}{fmt(pv.externalGridExchangeMw, 2)} MW
            </text>
            <text x={1132} y={421} fontSize="6.8" fill="#60A5FA" fontFamily="IBM Plex Mono, monospace">
              Open Substation Control →
            </text>
          </g>

          {/* ================================================================= */}
          {/* LIVE ISA INSTRUMENTATION TAG READOUTS (ZERO-OVERLAP PLACEMENT)    */}
          {/* ================================================================= */}
          <TagReadout x={174} y={42} tag="FT-101" value={fmt(pv.sulfurFlowTph, 1)} unit="t/h" accent="#FACC15" alarm={isAlarm('FT-101')} width={78} />
          <TagReadout x={16} y={146} tag="FT-201" value={fmt(pv.airFlowKnm3h, 0)} unit="kNm³" accent="#CBD5E1" alarm={isAlarm('FT-201')} width={78} />
          <TagReadout x={304} y={40} tag="TT-101" value={fmt(pv.furnaceTemp, 0)} unit="°C" accent="#FB923C" alarm={isAlarm('TT-101')} width={80} />
          <TagReadout x={304} y={182} tag="AT-101" value={fmt(pv.so2ConcPct, 2)} unit="%SO₂" accent="#FDBA74" alarm={isAlarm('AT-101')} width={82} />
          <TagReadout x={556} y={54} tag="TT-201" value={fmt(pv.whbGasOutTemp, 0)} unit="°C" accent="#FDBA74" alarm={isAlarm('TT-201')} width={76} />
          <TagReadout x={556} y={184} tag="AT-202" value={fmt(pv.overallConvPct, 2)} unit="%" accent="#34D399" alarm={isAlarm('AT-202')} width={76} />
          <TagReadout x={968} y={224} tag="AT-301" value={fmt(pv.acidConcPct, 2)} unit="wt%" accent="#F472B6" alarm={isAlarm('AT-301')} width={76} />
          <TagReadout x={1118} y={196} tag="PROD" value={fmt(pv.acidProdTpd, 0)} unit="t/d" accent="#F472B6" width={78} />

          {/* WTP & Power Readouts */}
          <TagReadout x={144} y={396} tag="FT-601" value={fmt(pv.rawWaterFlowM3h, 0)} unit="m³/h" accent="#60A5FA" alarm={isAlarm('FT-601')} width={82} />
          <TagReadout x={236} y={396} tag="LT-601" value={fmt(pv.dmTankLevelPct, 0)} unit="%" accent="#38BDF8" alarm={isAlarm('LT-601')} width={78} />
          <TagReadout x={350} y={298} tag="PT-201" value={fmt(pv.steamDrumPressureBar, 1)} unit="bar" accent="#7DD3FC" alarm={isAlarm('PT-201')} width={82} />
          <TagReadout x={554} y={346} tag="FT-301" value={fmt(pv.steamFlowTph, 1)} unit="t/h" accent="#7DD3FC" alarm={isAlarm('FT-301')} width={82} />
          <TagReadout x={554} y={382} tag="TT-202" value={fmt(pv.mainSteamTempC, 0)} unit="°C" accent="#BAE6FD" alarm={isAlarm('TT-202')} width={82} />
          <TagReadout x={812} y={372} tag="WT-501" value={fmt(pv.generatorPowerMw, 2)} unit="MW" accent="#34D399" width={88} />
          <TagReadout x={812} y={408} tag="FREQ" value={fmt(pv.generatorFreqHz, 2)} unit="Hz" accent="#34D399" width={88} />
          <TagReadout x={1126} y={446} tag="NET EXP" value={fmt(pv.netExportMw, 2)} unit="MW" accent="#10B981" width={128} />
          <TagReadout x={1126} y={482} tag="RANKINE" value={fmt(pv.rankineEffPct, 1)} unit="%" accent="#38BDF8" width={128} />
        </svg>
      </div>
    </div>
  );
};
