import React from 'react';
import { ScreenId } from '../../types/simulation';
import { useSim } from '../../simulation/store';
import { fmt } from '../../utils/format';
import {
  ControlValveSymbol,
  FlowArrow,
  HeatExchangerSymbol,
  InstrumentBubble,
  PipeLine,
  PumpSymbol,
  STREAM_COLORS,
  TagReadout,
  TankSymbol,
  statusFill,
  statusStroke,
} from './ScadaPrimitives';

interface SectionDiagramProps {
  screen: ScreenId;
}

const StageWrap: React.FC<{ title: string; height?: number; children: React.ReactNode }> = ({
  title,
  height = 300,
  children,
}) => (
  <div className="bg-[#0E141B] border border-[#243042] rounded overflow-hidden">
    <div className="px-4 py-2 border-b border-[#243042] bg-[#111821] flex items-center justify-between text-xs">
      <span className="font-semibold text-slate-200">{title}</span>
      <span className="text-slate-400">Interactive P&amp;ID · Click equipment for faceplate</span>
    </div>
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 880 ${height}`} className="w-full min-w-[700px] h-auto block select-none">
        <defs>
          <pattern id="secGrid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#16202C" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect x={0} y={0} width={880} height={height} fill="#0C1117" />
        <rect x={0} y={0} width={880} height={height} fill="url(#secGrid)" />
        {children}
      </svg>
    </div>
  </div>
);

export const SectionDiagram: React.FC<SectionDiagramProps> = ({ screen }) => {
  const { state, setSelectedEquipmentId, setActiveScreen } = useSim();
  const { pv, equipment, instruments } = state;
  const open = (id: string) => setSelectedEquipmentId(id);
  const isAlm = (tag: string) => (instruments[tag]?.alarmState ?? 'NORMAL') !== 'NORMAL';

  if (screen === 'sulfur-handling') {
    const active = pv.sulfurFlowTph > 0.4;
    return (
      <StageWrap title="Section A · Molten Sulfur Storage, Melting, Filtration & Transfer">
        <PipeLine d="M 116,148 L 190,148" color={STREAM_COLORS.sulfur} active={pv.sulfurFeedSupplyTph > 0.2} speed="slow" />
        <PipeLine d="M 284,148 L 360,148" color={STREAM_COLORS.sulfur} active={active} speed="slow" />
        <PipeLine d="M 442,148 L 516,148 L 516,112 L 548,112" color={STREAM_COLORS.sulfur} active={equipment['P-101A'].status === 'RUNNING'} speed="med" />
        <PipeLine d="M 516,148 L 516,192 L 548,192" color={STREAM_COLORS.sulfur} active={equipment['P-101B'].status === 'RUNNING'} speed="med" />
        <PipeLine d="M 580,112 L 620,112 L 620,148 L 834,148" color={STREAM_COLORS.sulfur} active={active} speed="med" />
        <PipeLine d="M 580,192 L 620,192 L 620,148" color={STREAM_COLORS.sulfur} active={equipment['P-101B'].status === 'RUNNING'} speed="med" />
        <FlowArrow x={828} y={148} color={STREAM_COLORS.sulfur} />
        <text x={832} y={136} textAnchor="end" fontSize="8.5" fill="#FACC15" fontFamily="IBM Plex Mono, monospace">TO R-101 FURNACE</text>

        <TankSymbol x={40} y={82} w={76} h={108} levelPct={74} liquidColor={STREAM_COLORS.sulfur} tag="TK-102" label="Melter Pit" status={equipment['TK-102'].status} onClick={() => open('TK-102')} />
        <TankSymbol x={190} y={70} w={94} h={124} levelPct={pv.sulfurTankLevel} liquidColor={STREAM_COLORS.sulfur} tag="TK-101" label="Storage (2,500 t)" status={equipment['TK-101'].status} onClick={() => open('TK-101')} />

        {/* Leaf Filter FL-101 */}
        <g onClick={() => open('FL-101')} className="cursor-pointer">
          <rect x={360} y={108} width={82} height={80} rx={8} fill="#141C26" stroke="#EAB308" strokeWidth={1.6} />
          {[378, 394, 410, 426].map((lx) => (
            <line key={lx} x1={lx} y1={120} x2={lx} y2={176} stroke="#EAB308" strokeDasharray="3 3" strokeWidth={1.6} />
          ))}
          <text x={401} y={204} textAnchor="middle" fontSize="9" fontWeight="600" fill="#E2E8F0" fontFamily="IBM Plex Mono, monospace">FL-101</text>
          <text x={401} y={215} textAnchor="middle" fontSize="7.5" fill="#94A3B8">Leaf Filter ({fmt(pv.sulfurFilterDp, 1)} kPa)</text>
        </g>

        <PumpSymbol cx={564} cy={112} tag="P-101A" status={equipment['P-101A'].status} onClick={() => open('P-101A')} />
        <PumpSymbol cx={564} cy={192} tag="P-101B" status={equipment['P-101B'].status} onClick={() => open('P-101B')} />
        <ControlValveSymbol cx={692} cy={148} tag="FV-101" position={equipment['FV-101'].position ?? 60} onClick={() => open('FV-101')} />

        <InstrumentBubble cx={237} cy={42} code="LT" num="101" alarm={isAlm('LT-101')} />
        <InstrumentBubble cx={764} cy={104} code="FT" num="101" alarm={isAlm('FT-101')} />
        <TagReadout x={34} y={228} tag="TT-102" value={fmt(pv.sulfurMeltTemp, 1)} unit="°C" accent="#FACC15" width={92} />
        <TagReadout x={190} y={228} tag="TT-100" value={fmt(pv.sulfurTankTemp, 1)} unit="°C" accent="#FACC15" alarm={isAlm('TT-100')} width={92} />
        <TagReadout x={354} y={228} tag="VISCOSITY" value={fmt(pv.sulfurViscosityCp, 1)} unit="cP" accent="#FDE047" width={94} />
        <TagReadout x={646} y={228} tag="FT-101" value={fmt(pv.sulfurFlowTph, 2)} unit="t/h" accent="#FACC15" alarm={isAlm('FT-101')} width={94} />
        <TagReadout x={754} y={228} tag="RATE" value={fmt(pv.sulfurConsTpd, 0)} unit="t/d" accent="#CBD5E1" width={92} />
      </StageWrap>
    );
  }

  if (screen === 'sulfur-furnace') {
    const airOn = pv.airFlowKnm3h > 5;
    const sOn = pv.sulfurFlowTph > 0.4;
    const glow = Math.max(0.1, Math.min(0.88, (pv.furnaceTemp - 300) / 880));
    return (
      <StageWrap title="Section B · Air Filtration, Blower, Preheater & Sulfur Furnace">
        <defs>
          <linearGradient id="secFlame" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FACC15" stopOpacity={glow} />
            <stop offset="50%" stopColor="#F97316" stopOpacity={glow * 0.9} />
            <stop offset="100%" stopColor="#DC2626" stopOpacity={glow * 0.5} />
          </linearGradient>
        </defs>
        <PipeLine d="M 32,164 L 84,164" color={STREAM_COLORS.air} active={airOn} speed="fast" />
        <PipeLine d="M 150,164 L 222,164" color={STREAM_COLORS.air} active={airOn} speed="fast" />
        <PipeLine d="M 282,164 L 386,164" color={STREAM_COLORS.air} active={airOn} speed="fast" />
        <PipeLine d="M 432,164 L 510,164" color={STREAM_COLORS.air} active={airOn} speed="fast" />
        <PipeLine d="M 420,96 L 510,96 L 510,126" color={STREAM_COLORS.sulfur} active={sOn} speed="med" />
        <PipeLine d="M 734,148 L 842,148" color={STREAM_COLORS.hotGas} active={airOn} speed="fast" width={7} />
        <FlowArrow x={834} y={148} color={STREAM_COLORS.hotGas} />
        <text x={840} y={132} textAnchor="end" fontSize="8.5" fill="#FB923C" fontFamily="IBM Plex Mono, monospace">TO WHB E-101</text>

        {/* Air Filter FL-201 */}
        <g onClick={() => open('FL-201')} className="cursor-pointer">
          <rect x={84} y={128} width={66} height={72} rx={4} fill="#141C26" stroke="#94A3B8" strokeWidth={1.6} />
          <line x1={104} y1={136} x2={104} y2={192} stroke="#94A3B8" strokeDasharray="4 3" />
          <line x1={128} y1={136} x2={128} y2={192} stroke="#94A3B8" strokeDasharray="4 3" />
          <text x={117} y={214} textAnchor="middle" fontSize="9" fontWeight="600" fill="#E2E8F0" fontFamily="IBM Plex Mono, monospace">FL-201</text>
          <text x={117} y={225} textAnchor="middle" fontSize="7.5" fill="#94A3B8">Air Filter</text>
        </g>

        {/* Blower BL-101 */}
        <g onClick={() => open('BL-101')} className="cursor-pointer">
          <polygon points="222,138 282,148 282,180 222,190" fill={statusFill(equipment['BL-101'].status)} stroke={statusStroke(equipment['BL-101'].status)} strokeWidth={2} />
          <text x={252} y={168} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#F8FAFC" fontFamily="IBM Plex Mono, monospace">BL-101</text>
          <text x={252} y={206} textAnchor="middle" fontSize="8" fill="#94A3B8">Main Blower</text>
        </g>

        <ControlValveSymbol cx={334} cy={164} tag="FV-201" position={equipment['FV-201'].position ?? 65} onClick={() => open('FV-201')} />
        <HeatExchangerSymbol cx={409} cy={164} r={23} tag="E-100" label="Dryer/Preheater" accent="#94A3B8" onClick={() => open('E-100')} />
        <ControlValveSymbol cx={456} cy={96} tag="FV-101" position={equipment['FV-101'].position ?? 60} onClick={() => open('FV-101')} />

        {/* Horizontal Refractory Furnace R-101 */}
        <g onClick={() => open('R-101')} className="cursor-pointer">
          <rect x={510} y={96} width={224} height={104} rx={24} fill="#141B25" stroke={isAlm('TT-101') ? '#EF4444' : '#F97316'} strokeWidth={2.2} />
          <rect x={524} y={110} width={196} height={76} rx={16} fill="url(#secFlame)" />
          <line x1={630} y1={112} x2={630} y2={184} stroke="#0B0F14" strokeWidth={4} strokeDasharray="6 5" />
          <line x1={665} y1={112} x2={665} y2={184} stroke="#0B0F14" strokeWidth={4} strokeDasharray="6 5" />
          <text x={580} y={145} textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFFFF" fontFamily="IBM Plex Mono, monospace">R-101</text>
          <text x={580} y={161} textAnchor="middle" fontSize="9" fill="#FEF3C7" fontFamily="IBM Plex Mono, monospace">S + O₂ → SO₂</text>
          <text x={622} y={216} textAnchor="middle" fontSize="9" fill="#CBD5E1">Sulfur Combustion Furnace · {fmt(pv.combustionHeatMw, 1)} MWth</text>
        </g>

        <TagReadout x={200} y={40} tag="FT-201" value={fmt(pv.airFlowKnm3h, 1)} unit="kNm³" accent="#CBD5E1" alarm={isAlm('FT-201')} width={98} />
        <TagReadout x={312} y={40} tag="AIR OUT" value={fmt(pv.airPreheaterTemp, 1)} unit="°C" accent="#CBD5E1" width={88} />
        <TagReadout x={526} y={40} tag="TT-101" value={fmt(pv.furnaceTemp, 1)} unit="°C" accent="#FB923C" alarm={isAlm('TT-101')} width={96} />
        <TagReadout x={636} y={40} tag="PT-101" value={fmt(pv.furnacePressureKpa, 1)} unit="kPa" accent="#7DD3FC" alarm={isAlm('PT-101')} width={92} />
        <TagReadout x={744} y={228} tag="AT-101" value={fmt(pv.so2ConcPct, 2)} unit="%SO₂" accent="#FB923C" alarm={isAlm('AT-101')} width={98} />
        <TagReadout x={630} y={228} tag="O₂ OUT" value={fmt(pv.o2FurnaceOutPct, 2)} unit="%" accent="#34D399" width={98} />
      </StageWrap>
    );
  }

  if (screen === 'whb') {
    const gasOn = pv.airFlowKnm3h > 5;
    const stmOn = pv.steamFlowTph > 3;
    const bfwOn = pv.bfwFlowTph > 3;
    return (
      <StageWrap title="Section C · Waste Heat Boiler (WHB), Steam Drum & Natural Circulation Loop">
        {/* Hot gas in -> E-101 -> Converter */}
        <PipeLine d="M 36,198 L 284,198" color={STREAM_COLORS.hotGas} active={gasOn} speed="fast" width={7} />
        <PipeLine d="M 594,198 L 842,198" color={STREAM_COLORS.warmGas} active={gasOn} speed="fast" width={6} />
        <FlowArrow x={274} y={198} color={STREAM_COLORS.hotGas} />
        <FlowArrow x={834} y={198} color={STREAM_COLORS.warmGas} />

        {/* Riser & Downcomer */}
        <PipeLine d="M 370,152 L 370,104" color={STREAM_COLORS.steam} active={stmOn} speed="fast" width={5} />
        <PipeLine d="M 412,152 L 412,104" color={STREAM_COLORS.steam} active={stmOn} speed="fast" width={5} />
        <PipeLine d="M 508,104 L 508,152" color={STREAM_COLORS.water} active={bfwOn} speed="med" width={4.5} />
        {/* BFW into Drum */}
        <PipeLine d="M 42,76 L 330,76" color={STREAM_COLORS.water} active={bfwOn} speed="med" width={4} />
        {/* Saturated steam out of Drum -> Superheater */}
        <PipeLine d="M 556,66 L 842,66" color={STREAM_COLORS.steam} active={stmOn} speed="fast" width={5} />
        <FlowArrow x={834} y={66} color={STREAM_COLORS.steam} />

        <PumpSymbol cx={126} cy={76} tag="P-201A" status={equipment['P-201A'].status} onClick={() => open('P-201A')} />
        <ControlValveSymbol cx={238} cy={76} tag="LV-201" position={equipment['LV-201'].position ?? 58} onClick={() => open('LV-201')} />

        {/* Steam Drum V-201 */}
        <g onClick={() => open('V-201')} className="cursor-pointer">
          <rect x={330} y={40} width={226} height={68} rx={26} fill="#0F1824" stroke={isAlm('LT-201') || isAlm('PT-201') ? '#EF4444' : '#7DD3FC'} strokeWidth={2} />
          <rect x={344} y={102 - (56 * Math.min(100, Math.max(0, pv.steamDrumLevelPct))) / 100} width={198} height={(56 * Math.min(100, Math.max(0, pv.steamDrumLevelPct))) / 100} rx={8} fill="#2563EB" fillOpacity={0.5} />
          <text x={443} y={70} textAnchor="middle" fontSize="11" fontWeight="700" fill="#F8FAFC" fontFamily="IBM Plex Mono, monospace">V-201 STEAM DRUM</text>
          <text x={443} y={86} textAnchor="middle" fontSize="9" fill="#BAE6FD" fontFamily="IBM Plex Mono, monospace">LVL {fmt(pv.steamDrumLevelPct, 1)}% · {fmt(pv.steamDrumPressureBar, 2)} bar(g)</text>
        </g>

        {/* WHB Shell E-101 */}
        <g onClick={() => open('E-101')} className="cursor-pointer">
          <rect x={284} y={152} width={310} height={92} rx={12} fill="#121E2B" stroke="#7DD3FC" strokeWidth={2} />
          {[168, 182, 196, 210, 224].map((y) => (
            <line key={y} x1={298} y1={y} x2={580} y2={y} stroke="#F97316" strokeOpacity={0.6} strokeWidth={2.6} />
          ))}
          <text x={439} y={194} textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFFFF" fontFamily="IBM Plex Mono, monospace">E-101 WASTE HEAT BOILER</text>
          <text x={439} y={212} textAnchor="middle" fontSize="9.5" fill="#BAE6FD" fontFamily="IBM Plex Mono, monospace">DUTY {fmt(pv.whbHeatMw, 1)} MWth · Tsat {fmt(pv.steamDrumTempC, 1)} °C</text>
        </g>

        <HeatExchangerSymbol cx={702} cy={66} r={22} tag="E-102" label="Superheater" accent="#7DD3FC" onClick={() => open('E-102')} />
        <TagReadout x={48} y={230} tag="GAS IN" value={fmt(pv.whbGasInTemp, 0)} unit="°C" accent="#FB923C" width={92} />
        <TagReadout x={642} y={230} tag="TT-201" value={fmt(pv.whbGasOutTemp, 0)} unit="°C" accent="#FDBA74" alarm={isAlm('TT-201')} width={92} />
        <TagReadout x={752} y={118} tag="TT-202" value={fmt(pv.mainSteamTempC, 0)} unit="°C" accent="#7DD3FC" alarm={isAlm('TT-202')} width={92} />
        <TagReadout x={582} y={118} tag="FT-301" value={fmt(pv.steamFlowTph, 1)} unit="t/h" accent="#7DD3FC" alarm={isAlm('FT-301')} width={92} />
        <TagReadout x={48} y={120} tag="FT-302" value={fmt(pv.bfwFlowTph, 1)} unit="t/h" accent="#60A5FA" width={92} />
      </StageWrap>
    );
  }

  if (screen === 'converter') {
    const gasOn = pv.airFlowKnm3h > 5;
    const beds = [
      { label: 'BED 1 (V₂O₅)', tin: pv.bed1InTemp, tout: pv.bed1OutTemp, conv: pv.bed1ConvPct, y: 42, color: '#EA580C' },
      { label: 'BED 2 (V₂O₅)', tin: pv.bed2InTemp, tout: pv.bed2OutTemp, conv: pv.bed2ConvPct, y: 102, color: '#F97316' },
      { label: 'BED 3 (V₂O₅)', tin: pv.bed3InTemp, tout: pv.bed3OutTemp, conv: pv.bed3ConvPct, y: 162, color: '#FB923C' },
      { label: 'BED 4 (Cs-V₂O₅)', tin: pv.bed4InTemp, tout: pv.bed4OutTemp, conv: pv.overallConvPct, y: 222, color: '#F59E0B' },
    ];
    return (
      <StageWrap title="Section D · 4-Bed Catalytic Converter (3+1 DCDA) & Interpass Heat Exchangers">
        <PipeLine d="M 40,62 L 260,62" color={STREAM_COLORS.warmGas} active={gasOn} speed="fast" width={5} />
        <FlowArrow x={252} y={62} color={STREAM_COLORS.warmGas} />
        <text x={42} y={50} fontSize="8.5" fill="#FDBA74" fontFamily="IBM Plex Mono, monospace">FROM WHB ({fmt(pv.bed1InTemp, 0)}°C)</text>

        {/* Bed 1 out -> E-102 -> Bed 2 in */}
        <PipeLine d="M 480,76 L 602,76 L 602,116 L 480,116" color={STREAM_COLORS.hotGas} active={gasOn} speed="med" width={4} />
        {/* Bed 2 out -> E-201 -> Bed 3 in */}
        <PipeLine d="M 260,136 L 146,136 L 146,176 L 260,176" color={STREAM_COLORS.hotGas} active={gasOn} speed="med" width={4} />
        {/* Bed 3 out -> E-202 -> IPAT T-301 */}
        <PipeLine d="M 480,190 L 792,190" color={STREAM_COLORS.hotGas} active={gasOn} speed="med" width={4.5} />
        <FlowArrow x={786} y={190} color={STREAM_COLORS.hotGas} />
        <text x={800} y={185} fontSize="8" fill="#F472B6" fontFamily="IBM Plex Mono, monospace">TO IPAT</text>
        <text x={800} y={196} fontSize="7.5" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">T-301</text>

        {/* Return from IPAT -> Bed 4 in */}
        <PipeLine d="M 792,236 L 480,236" color={STREAM_COLORS.warmGas} active={gasOn} speed="med" width={4} />
        <FlowArrow x={488} y={236} angle={180} color={STREAM_COLORS.warmGas} />
        <text x={800} y={240} fontSize="8" fill="#FDBA74" fontFamily="IBM Plex Mono, monospace">FROM IPAT</text>

        {/* Bed 4 out -> FAT T-302 */}
        <PipeLine d="M 260,256 L 42,256" color={STREAM_COLORS.warmGas} active={gasOn} speed="med" width={4.5} />
        <FlowArrow x={48} y={256} angle={180} color={STREAM_COLORS.warmGas} />
        <text x={42} y={244} fontSize="8" fill="#F472B6" fontFamily="IBM Plex Mono, monospace">TO FAT T-302</text>

        {/* Converter Vessel */}
        <g onClick={() => open('R-201')} className="cursor-pointer">
          <rect x={260} y={22} width={220} height={260} rx={18} fill="#121A24" stroke={isAlm('PDT-301') ? '#EF4444' : '#64748B'} strokeWidth={2} />
          {beds.map((b) => (
            <g key={b.label}>
              <rect x={276} y={b.y} width={188} height={44} rx={3} fill={b.color} fillOpacity={0.2} stroke={b.color} strokeWidth={1.1} />
              <text x={286} y={b.y + 17} fontSize="8.5" fontWeight="700" fill="#FDE68A" fontFamily="IBM Plex Mono, monospace">{b.label}</text>
              <text x={454} y={b.y + 17} textAnchor="end" fontSize="9" fontWeight="700" fill="#34D399" fontFamily="IBM Plex Mono, monospace">{fmt(b.conv, 2)}%</text>
              <text x={286} y={b.y + 34} fontSize="8" fill="#E2E8F0" fontFamily="IBM Plex Mono, monospace">
                In {fmt(b.tin, 0)}°C → Out {fmt(b.tout, 0)}°C (Δ {fmt(b.tout - b.tin, 0)}°C)
              </text>
            </g>
          ))}
        </g>

        <HeatExchangerSymbol cx={602} cy={96} r={20} tag="E-102" label="Superheater" accent="#7DD3FC" onClick={() => open('E-102')} />
        <HeatExchangerSymbol cx={146} cy={156} r={20} tag="E-201" label="Hot Interpass" accent="#FB923C" onClick={() => open('E-201')} />
        <HeatExchangerSymbol cx={664} cy={212} r={20} tag="E-202" label="Cold Interpass" accent="#FDBA74" onClick={() => open('E-202')} />

        <TagReadout x={690} y={34} tag="AT-202" value={fmt(pv.overallConvPct, 2)} unit="%" accent="#34D399" alarm={isAlm('AT-202')} width={110} />
        <TagReadout x={690} y={70} tag="AT-201" value={fmt(pv.so3ConcPct, 2)} unit="%SO₃" accent="#FB923C" width={110} />
        <TagReadout x={690} y={106} tag="PDT-301" value={fmt(pv.converterDpKpa, 1)} unit="kPa" accent="#7DD3FC" alarm={isAlm('PDT-301')} width={110} />
        <TagReadout x={40} y={196} tag="ACTIVITY" value={fmt(pv.catalystActivityPct, 1)} unit="%" accent="#FACC15" width={88} />
      </StageWrap>
    );
  }

  if (screen === 'absorption') {
    const gasOn = pv.airFlowKnm3h > 5;
    const ipatOn = pv.ipatAcidFlowM3h > 40;
    const fatOn = pv.fatAcidFlowM3h > 40;
    return (
      <StageWrap title="Section E · Double Absorption Towers (IPAT & FAT), Acid Coolers & Dilution">
        {/* Gas paths */}
        <PipeLine d="M 36,192 L 154,192" color={STREAM_COLORS.hotGas} active={gasOn} speed="med" width={5} />
        <PipeLine d="M 200,52 L 200,26 L 348,26" color={STREAM_COLORS.warmGas} active={gasOn} speed="med" width={4} />
        <text x={356} y={30} fontSize="8" fill="#FDBA74" fontFamily="IBM Plex Mono, monospace">RETURN TO BED 4</text>

        <PipeLine d="M 472,192 L 560,192" color={STREAM_COLORS.warmGas} active={gasOn} speed="med" width={4.5} />
        <PipeLine d="M 606,52 L 606,26 L 748,26" color={STREAM_COLORS.tailGas} active={gasOn} speed="slow" width={3.5} />
        <text x={756} y={30} fontSize="8" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">STACK ({fmt(pv.stackSo2Ppm, 0)} ppm)</text>

        {/* IPAT Acid loop */}
        <PipeLine d="M 200,224 L 200,256 L 398,256 L 398,74 L 246,74" color={STREAM_COLORS.acid} active={ipatOn} speed="med" width={4} />
        {/* Dilution water line */}
        <PipeLine d="M 38,256 L 190,256" color={STREAM_COLORS.water} active={pv.dilutionWaterTph > 0.2} speed="slow" width={3} />
        {/* FAT Acid loop */}
        <PipeLine d="M 606,224 L 606,256 L 788,256 L 788,74 L 652,74" color={STREAM_COLORS.acid} active={fatOn} speed="med" width={3.5} />
        {/* Bleed to storage */}
        <PipeLine d="M 788,166 L 848,166" color={STREAM_COLORS.acid} active={pv.acidProdTph > 1} speed="slow" width={3.5} />
        <FlowArrow x={842} y={166} color={STREAM_COLORS.acid} />

        {/* IPAT T-301 */}
        <g onClick={() => open('T-301')} className="cursor-pointer">
          <rect x={154} y={52} width={92} height={172} rx={14} fill="#181222" stroke="#DB2777" strokeWidth={2} />
          <rect x={166} y={96} width={68} height={90} fill="#DB2777" fillOpacity={0.14} stroke="#9D174D" strokeDasharray="4 2" />
          <text x={200} y={82} textAnchor="middle" fontSize="10" fontWeight="700" fill="#FBCFE8" fontFamily="IBM Plex Mono, monospace">T-301 IPAT</text>
          <text x={200} y={145} textAnchor="middle" fontSize="8.5" fill="#F8FAFC" fontFamily="IBM Plex Mono, monospace">ΔP {fmt(pv.ipatDpKpa, 1)} kPa</text>
        </g>

        {/* FAT T-302 */}
        <g onClick={() => open('T-302')} className="cursor-pointer">
          <rect x={560} y={52} width={92} height={172} rx={14} fill="#181222" stroke="#DB2777" strokeWidth={2} />
          <rect x={572} y={96} width={68} height={90} fill="#DB2777" fillOpacity={0.14} stroke="#9D174D" strokeDasharray="4 2" />
          <text x={606} y={82} textAnchor="middle" fontSize="10" fontWeight="700" fill="#FBCFE8" fontFamily="IBM Plex Mono, monospace">T-302 FAT</text>
          <text x={606} y={145} textAnchor="middle" fontSize="8.5" fill="#F8FAFC" fontFamily="IBM Plex Mono, monospace">ΔP {fmt(pv.fatDpKpa, 1)} kPa</text>
        </g>

        <ControlValveSymbol cx={106} cy={256} tag="FV-402" position={equipment['FV-402'].position ?? 54} onClick={() => open('FV-402')} />
        <PumpSymbol cx={268} cy={256} tag="P-301A" status={equipment['P-301A'].status} onClick={() => open('P-301A')} />
        <PumpSymbol cx={334} cy={256} tag="P-301B" status={equipment['P-301B'].status} onClick={() => open('P-301B')} />
        <HeatExchangerSymbol cx={398} cy={170} r={20} tag="E-301" label="IPAT Cooler" accent="#F472B6" onClick={() => open('E-301')} />
        <ControlValveSymbol cx={322} cy={74} tag="FV-401" position={equipment['FV-401'].position ?? 64} onClick={() => open('FV-401')} />

        <PumpSymbol cx={686} cy={256} tag="P-302A" status={equipment['P-302A'].status} onClick={() => open('P-302A')} />
        <HeatExchangerSymbol cx={788} cy={126} r={18} tag="E-302" label="FAT Cooler" accent="#F472B6" onClick={() => open('E-302')} />

        <TagReadout x={274} y={120} tag="FT-401" value={fmt(pv.ipatAcidFlowM3h, 0)} unit="m³/h" accent="#F472B6" alarm={isAlm('FT-401')} width={94} />
        <TagReadout x={274} y={156} tag="TT-401" value={fmt(pv.ipatAcidOutTemp, 1)} unit="°C" accent="#FB923C" alarm={isAlm('TT-401')} width={94} />
        <TagReadout x={454} y={72} tag="AT-301" value={fmt(pv.acidConcPct, 2)} unit="wt%" accent="#F472B6" alarm={isAlm('AT-301')} width={92} />
        <TagReadout x={454} y={108} tag="ABS EFF" value={fmt(pv.absorptionEffPct, 2)} unit="%" accent="#34D399" width={92} />
      </StageWrap>
    );
  }

  if (screen === 'acid-storage') {
    const prodOn = pv.acidProdTph > 1;
    const p401On = equipment['P-401A']?.status === 'RUNNING';
    const bayFlows = [
      { id: 'XV-401', bay: 'BAY 1', y: 92, flow: pv.bay1LoadingFlowTph },
      { id: 'XV-402', bay: 'BAY 2', y: 172, flow: pv.bay2LoadingFlowTph },
      { id: 'XV-403', bay: 'BAY 3', y: 252, flow: pv.bay3LoadingFlowTph },
    ];
    const tanks = [
      { id: 'TK-301', x: 38, level: pv.acidTank1LevelPct, label: '3,000 t #1' },
      { id: 'TK-302', x: 126, level: pv.acidTank2LevelPct, label: '3,000 t #2' },
      { id: 'TK-303', x: 214, level: pv.acidTank3LevelPct, label: '3,000 t #3' },
      { id: 'TK-304', x: 302, level: pv.acidTank4LevelPct, label: '3,000 t #4' },
    ];
    const anyBayLoad = pv.acidLoadingFlowTph > 0.5 && p401On;

    return (
      <StageWrap title="Section F · Product H₂SO₄ Storage Farm (4 Tanks) & Tanker Truck Loading Rack (3 Bays)" height={348}>
        {/* Product feed header from Absorption into 4 tanks */}
        <PipeLine d="M 24,42 L 336,42" color={STREAM_COLORS.acid} active={prodOn} speed="med" width={4} />
        {tanks.map((t) => {
          const isOpen = equipment[t.id]?.status === 'RUNNING';
          return (
            <React.Fragment key={`${t.id}-pipes`}>
              <PipeLine d={`M ${t.x + 34},42 L ${t.x + 34},74`} color={STREAM_COLORS.acid} active={prodOn && isOpen} speed="slow" width={2.8} />
              {/* Suction drop offset to left of centered label so text remains unobstructed */}
              <PipeLine d={`M ${t.x + 14},182 L ${t.x + 14},224`} color={STREAM_COLORS.acid} active={anyBayLoad && isOpen} speed="slow" width={2.8} />
            </React.Fragment>
          );
        })}

        {/* Bottom suction manifold -> P-401A -> 3-Bay Vertical Loading Header */}
        <PipeLine d="M 52,224 L 424,224" color={STREAM_COLORS.acid} active={anyBayLoad} speed="med" width={4} />
        <PipeLine d="M 448,224 L 494,224 L 494,92" color={STREAM_COLORS.acid} active={anyBayLoad} speed="med" width={4} />
        <PipeLine d="M 494,224 L 494,252" color={STREAM_COLORS.acid} active={anyBayLoad} speed="med" width={3.6} />

        {/* 3 Loading Bay Branches & Tanker Trucks */}
        {bayFlows.map((b) => {
          const bActive = p401On && b.flow > 0.5;
          return (
            <g key={b.id}>
              <PipeLine d={`M 494,${b.y} L 680,${b.y}`} color={STREAM_COLORS.acid} active={bActive} speed="med" width={3.4} />
              <FlowArrow x={672} y={b.y} color={bActive ? STREAM_COLORS.acid : '#475569'} />
              <ControlValveSymbol
                cx={554}
                cy={b.y}
                tag={b.id}
                position={equipment[b.id]?.position ?? 50}
                onClick={() => open(b.id)}
              />
              {/* Tanker Truck (Camion-Citerne) Silhouette */}
              <g onClick={() => open(b.id)} className="cursor-pointer">
                <title>{`${b.bay} (${b.id}): ${fmt(b.flow, 1)} t/h to tanker truck`}</title>
                {/* Bay frame */}
                <rect x={682} y={b.y - 30} width={178} height={60} rx={4} fill="#101720" stroke={bActive ? '#DB2777' : '#334155'} strokeWidth={1.3} />
                {/* Tanker barrel */}
                <rect x={692} y={b.y - 14} width={78} height={24} rx={10} fill="#182230" stroke={bActive ? '#F472B6' : '#64748B'} strokeWidth={1.4} />
                <rect
                  x={694}
                  y={b.y - 12}
                  width={Math.max(8, Math.min(74, (b.flow / 50) * 74))}
                  height={20}
                  rx={8}
                  fill="#DB2777"
                  fillOpacity={bActive ? 0.45 : 0.12}
                />
                {/* Top dome hatch */}
                <rect x={726} y={b.y - 18} width={12} height={4} rx={1} fill="#64748B" />
                {/* Truck cab */}
                <path
                  d={`M 772,${b.y - 10} L 788,${b.y - 10} L 795,${b.y - 1} L 795,${b.y + 10} L 772,${b.y + 10} Z`}
                  fill="#1E293B"
                  stroke="#94A3B8"
                  strokeWidth={1.2}
                />
                <polygon points={`776,${b.y - 7} 786,${b.y - 7} 791,${b.y - 1} 776,${b.y - 1}`} fill="#38BDF8" fillOpacity={0.45} />
                {/* Chassis & wheels */}
                <line x1={694} y1={b.y + 12} x2={794} y2={b.y + 12} stroke="#475569" strokeWidth={2} />
                {[706, 720, 756, 784].map((wx) => (
                  <circle key={wx} cx={wx} cy={b.y + 16} r={4.2} fill="#0B0F14" stroke="#94A3B8" strokeWidth={1.3} />
                ))}
                {/* Bay live flow readout */}
                <text x={852} y={b.y - 8} textAnchor="end" fontSize="8" fontWeight="700" fill="#CBD5E1" fontFamily="IBM Plex Mono, monospace">
                  {b.bay}
                </text>
                <text x={852} y={b.y + 7} textAnchor="end" fontSize="9.5" fontWeight="700" fill={bActive ? '#F472B6' : '#64748B'} fontFamily="IBM Plex Mono, monospace">
                  {fmt(b.flow, 1)}
                </text>
                <text x={852} y={b.y + 19} textAnchor="end" fontSize="7.2" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">
                  t/h TRUCK
                </text>
              </g>
            </g>
          );
        })}

        <text x={32} y={32} fontSize="8.5" fill="#F472B6" fontFamily="IBM Plex Mono, monospace">
          PRODUCT 98.5% H₂SO₄ ({fmt(pv.acidProdTph, 1)} t/h)
        </text>

        {/* 4 Storage Tanks (TK-301..TK-304) */}
        {tanks.map((t) => (
          <TankSymbol
            key={t.id}
            x={t.x}
            y={74}
            w={68}
            h={108}
            levelPct={t.level}
            liquidColor={STREAM_COLORS.acid}
            tag={t.id}
            label={t.label}
            status={equipment[t.id]?.status ?? 'RUNNING'}
            onClick={() => open(t.id)}
          />
        ))}

        {/* Transfer Pump P-401A */}
        <PumpSymbol cx={434} cy={224} tag="P-401A" status={equipment['P-401A'].status} onClick={() => open('P-401A')} />

        {/* Telemetry Readout Bar (Bottom Left) */}
        <TagReadout x={38} y={266} tag="LT-301 AVG" value={fmt(pv.acidTankLevelPct, 1)} unit="%" accent="#F472B6" alarm={isAlm('LT-301')} width={114} />
        <TagReadout x={164} y={266} tag="AT-301" value={fmt(pv.acidConcPct, 2)} unit="wt%" accent="#F472B6" alarm={isAlm('AT-301')} width={114} />
        <TagReadout x={290} y={266} tag="PROD RATE" value={fmt(pv.acidProdTpd, 0)} unit="t/d" accent="#34D399" width={114} />
        <TagReadout x={38} y={304} tag="3-BAY LOAD" value={fmt(pv.acidLoadingFlowTph, 1)} unit="t/h" accent="#7DD3FC" width={114} />
        <TagReadout x={164} y={304} tag="TODAY PROD" value={fmt(pv.dailyAcidProdTonnes, 1)} unit="t" accent="#CBD5E1" width={114} />
        <TagReadout x={290} y={304} tag="TANK TEMP" value={fmt(pv.acidTankTempC, 1)} unit="°C" accent="#FDBA74" width={114} />
      </StageWrap>
    );
  }

  if (screen === 'steam-generation') {
    const bfwOn = pv.bfwFlowTph > 3;
    const stmOn = pv.steamFlowTph > 3;
    return (
      <StageWrap title="Thermal Power Plant · Deaerator, BFW Pumps, Economizer, Drum & Superheater">
        <PipeLine d="M 36,184 L 94,184" color={STREAM_COLORS.water} active={bfwOn} speed="med" width={4} />
        <PipeLine d="M 186,184 L 246,184 L 246,144 L 278,144" color={STREAM_COLORS.water} active={equipment['P-201A'].status === 'RUNNING'} speed="med" width={3.5} />
        <PipeLine d="M 246,184 L 246,226 L 278,226" color={STREAM_COLORS.water} active={equipment['P-201B'].status === 'RUNNING'} speed="med" width={3.5} />
        <PipeLine d="M 310,144 L 348,144 L 348,184 L 460,184 L 460,118 L 500,118" color={STREAM_COLORS.water} active={bfwOn} speed="med" width={4} />
        <PipeLine d="M 310,226 L 348,226 L 348,184" color={STREAM_COLORS.water} active={equipment['P-201B'].status === 'RUNNING'} speed="med" width={3.5} />

        {/* Drum -> Superheater -> Main Steam Header */}
        <PipeLine d="M 650,96 L 842,96" color={STREAM_COLORS.steam} active={stmOn} speed="fast" width={5.5} />
        <FlowArrow x={834} y={96} color={STREAM_COLORS.steam} />
        {/* Header bypass PV-301 */}
        <PipeLine d="M 792,96 L 792,232" color={STREAM_COLORS.steam} active={pv.steamBypassPct > 1} speed="med" width={3} />
        <text x={792} y={248} textAnchor="middle" fontSize="7.5" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">DUMP {fmt(pv.steamBypassPct, 0)}%</text>

        {/* Deaerator */}
        <g onClick={() => open('V-501')} className="cursor-pointer">
          <rect x={94} y={156} width={92} height={54} rx={14} fill="#101B29" stroke="#3B82F6" strokeWidth={1.8} />
          <rect x={124} y={130} width={32} height={28} rx={6} fill="#101B29" stroke="#3B82F6" strokeWidth={1.5} />
          <text x={140} y={182} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#DBEAFE" fontFamily="IBM Plex Mono, monospace">V-501</text>
          <text x={140} y={196} textAnchor="middle" fontSize="8" fill="#93C5FD" fontFamily="IBM Plex Mono, monospace">{fmt(pv.deaeratorTempC, 1)}°C</text>
        </g>

        <PumpSymbol cx={294} cy={144} tag="P-201A" status={equipment['P-201A'].status} onClick={() => open('P-201A')} />
        <PumpSymbol cx={294} cy={226} tag="P-201B" status={equipment['P-201B'].status} onClick={() => open('P-201B')} />
        <ControlValveSymbol cx={392} cy={184} tag="LV-201" position={equipment['LV-201'].position ?? 58} onClick={() => open('LV-201')} />
        <HeatExchangerSymbol cx={460} cy={184} r={20} tag="E-103" label={`Eco ${fmt(pv.economizerHeatMw, 1)} MW`} accent="#60A5FA" onClick={() => open('E-103')} />

        <g onClick={() => open('V-201')} className="cursor-pointer">
          <rect x={500} y={66} width={150} height={64} rx={22} fill="#0F1824" stroke={isAlm('PT-201') || isAlm('LT-201') ? '#EF4444' : '#7DD3FC'} strokeWidth={2} />
          <rect x={512} y={124 - (52 * pv.steamDrumLevelPct) / 100} width={126} height={(52 * pv.steamDrumLevelPct) / 100} rx={8} fill="#2563EB" fillOpacity={0.5} />
          <text x={575} y={95} textAnchor="middle" fontSize="10" fontWeight="700" fill="#F8FAFC" fontFamily="IBM Plex Mono, monospace">V-201 DRUM</text>
          <text x={575} y={110} textAnchor="middle" fontSize="8.5" fill="#BAE6FD" fontFamily="IBM Plex Mono, monospace">{fmt(pv.steamDrumLevelPct, 1)}%</text>
        </g>

        <HeatExchangerSymbol cx={714} cy={96} r={22} tag="E-102" label={`SH ${fmt(pv.superheaterHeatMw, 1)} MW`} accent="#7DD3FC" onClick={() => open('E-102')} />
        <ControlValveSymbol cx={792} cy={172} tag="PV-301" position={equipment['PV-301'].position ?? 50} onClick={() => open('PV-301')} vertical />

        <TagReadout x={502} y={168} tag="PT-201" value={fmt(pv.steamDrumPressureBar, 2)} unit="bar" accent="#7DD3FC" alarm={isAlm('PT-201')} width={104} />
        <TagReadout x={616} y={168} tag="PT-301" value={fmt(pv.mainSteamPressureBar, 2)} unit="bar" accent="#7DD3FC" alarm={isAlm('PT-301')} width={104} />
        <TagReadout x={502} y={208} tag="TT-202" value={fmt(pv.mainSteamTempC, 1)} unit="°C" accent="#BAE6FD" alarm={isAlm('TT-202')} width={104} />
        <TagReadout x={616} y={208} tag="FT-301" value={fmt(pv.steamFlowTph, 1)} unit="t/h" accent="#7DD3FC" alarm={isAlm('FT-301')} width={104} />
      </StageWrap>
    );
  }

  if (screen === 'turbine-generator') {
    const stmOn = pv.steamFlowTph > 3;
    const turbOn = equipment['ST-101'].status === 'RUNNING' && stmOn;
    const cwOn = pv.cwFlowM3h > 200;
    const pwrOn = pv.generatorPowerMw > 0.2;
    return (
      <StageWrap title="Thermal Power Plant · Condensing Steam Turbine, Generator & Vacuum Condenser">
        <PipeLine d="M 38,108 L 280,108" color={STREAM_COLORS.steam} active={stmOn} speed="fast" width={6} />
        <FlowArrow x={270} y={108} color={STREAM_COLORS.steam} />
        <text x={40} y={94} fontSize="8.5" fill="#7DD3FC" fontFamily="IBM Plex Mono, monospace">
          HP STEAM · {fmt(pv.mainSteamPressureBar, 1)} bar / {fmt(pv.mainSteamTempC, 0)} °C
        </text>

        <PipeLine d="M 366,158 L 366,204" color={STREAM_COLORS.steam} active={turbOn} speed="fast" width={8} />
        <PipeLine d="M 284,236 L 44,236" color={STREAM_COLORS.water} active={turbOn} speed="med" width={4} />
        <FlowArrow x={52} y={236} angle={180} color={STREAM_COLORS.water} />
        <text x={48} y={224} fontSize="8" fill="#60A5FA" fontFamily="IBM Plex Mono, monospace">CONDENSATE TO V-501</text>

        {/* CW Pumps -> Condenser */}
        <PipeLine d="M 672,216 L 446,216" color={STREAM_COLORS.water} active={equipment['CW-101A'].status === 'RUNNING'} speed="fast" width={4} />
        <PipeLine d="M 672,258 L 538,258 L 538,216" color={STREAM_COLORS.water} active={equipment['CW-101B'].status === 'RUNNING'} speed="fast" width={4} />
        <FlowArrow x={456} y={216} angle={180} color={STREAM_COLORS.water} />

        {/* Generator power line */}
        <PipeLine d="M 624,114 L 840,114" color={STREAM_COLORS.electric} active={pwrOn} speed="fast" width={5} />
        <FlowArrow x={832} y={114} color={STREAM_COLORS.electric} />

        <ControlValveSymbol cx={194} cy={108} tag="TV-101" position={equipment['TV-101'].position ?? 71} onClick={() => open('TV-101')} />

        {/* Turbine ST-101 */}
        <g onClick={() => open('ST-101')} className="cursor-pointer">
          <polygon points="280,80 452,54 452,174 280,148" fill={statusFill(equipment['ST-101'].status)} stroke={isAlm('VT-501') ? '#EF4444' : statusStroke(equipment['ST-101'].status)} strokeWidth={2.2} />
          <line x1={322} y1={74} x2={322} y2={154} stroke="#475569" strokeDasharray="3 3" />
          <line x1={374} y1={66} x2={374} y2={162} stroke="#475569" strokeDasharray="3 3" />
          <line x1={418} y1={60} x2={418} y2={168} stroke="#475569" strokeDasharray="3 3" />
          <text x={366} y={108} textAnchor="middle" fontSize="12" fontWeight="700" fill="#F8FAFC" fontFamily="IBM Plex Mono, monospace">ST-101</text>
          <text x={366} y={125} textAnchor="middle" fontSize="9.5" fill="#CBD5E1" fontFamily="IBM Plex Mono, monospace">{fmt(pv.turbineSpeedRpm, 1)} RPM</text>
          <text x={366} y={140} textAnchor="middle" fontSize="8" fill="#7DD3FC" fontFamily="IBM Plex Mono, monospace">η = {fmt(pv.turbineEffPct, 1)}%</text>
        </g>

        {/* Shaft */}
        <rect x={452} y={108} width={86} height={12} fill="#64748B" />
        <InstrumentBubble cx={494} cy={76} code="VT" num="501" alarm={isAlm('VT-501')} />

        {/* Generator GEN-101 */}
        <g onClick={() => open('GEN-101')} className="cursor-pointer">
          <circle cx={582} cy={114} r={42} fill={statusFill(equipment['GEN-101'].status)} stroke={statusStroke(equipment['GEN-101'].status)} strokeWidth={2.4} />
          <text x={582} y={108} textAnchor="middle" fontSize="14" fontWeight="700" fill="#F8FAFC" fontFamily="IBM Plex Mono, monospace">GEN-101</text>
          <text x={582} y={126} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#6EE7B7" fontFamily="IBM Plex Mono, monospace">{fmt(pv.generatorPowerMw, 2)} MW</text>
          <text x={582} y={140} textAnchor="middle" fontSize="8" fill="#A7F3D0" fontFamily="IBM Plex Mono, monospace">{fmt(pv.generatorFreqHz, 2)} Hz · {fmt(pv.generatorVoltageKv, 1)} kV</text>
        </g>

        {/* Condenser CN-101 */}
        <g onClick={() => open('CN-101')} className="cursor-pointer">
          <rect x={284} y={204} width={162} height={68} rx={12} fill="#101B29" stroke={isAlm('PT-501') ? '#EF4444' : '#3B82F6'} strokeWidth={2} />
          <polyline points="304,238 334,222 366,254 398,222 426,238" fill="none" stroke="#60A5FA" strokeWidth={2} />
          <text x={365} y={221} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#DBEAFE" fontFamily="IBM Plex Mono, monospace">CN-101 CONDENSER</text>
          <text x={365} y={263} textAnchor="middle" fontSize="8.5" fill="#93C5FD" fontFamily="IBM Plex Mono, monospace">{fmt(pv.condenserPressureBar, 3)} bar(a) · {fmt(pv.condenserHeatMw, 1)} MWth</text>
        </g>

        <PumpSymbol cx={686} cy={216} tag="CW-101A" status={equipment['CW-101A'].status} onClick={() => open('CW-101A')} />
        <PumpSymbol cx={686} cy={258} tag="CW-101B" status={equipment['CW-101B'].status} onClick={() => open('CW-101B')} />

        <TagReadout x={742} y={40} tag="WT-501" value={fmt(pv.generatorPowerMw, 2)} unit="MW" accent="#34D399" width={104} />
        <TagReadout x={742} y={148} tag="VT-501" value={fmt(pv.turbineVibrationMmS, 2)} unit="mm/s" accent="#FACC15" alarm={isAlm('VT-501')} width={104} />
        <TagReadout x={742} y={204} tag="CW FLOW" value={fmt(pv.cwFlowM3h, 0)} unit="m³/h" accent="#60A5FA" width={104} />
        <TagReadout x={742} y={240} tag="CW IN/OUT" value={`${fmt(pv.cwInletTempC, 0)}/${fmt(pv.cwOutletTempC, 0)}`} unit="°C" accent="#93C5FD" width={104} />
        {!cwOn && (
          <text x={494} y={248} fontSize="8.5" fill="#EF4444" fontWeight="700" fontFamily="IBM Plex Mono, monospace">NO CW FLOW</text>
        )}
      </StageWrap>
    );
  }

  if (screen === 'water-treatment') {
    const rawOn = pv.rawWaterFlowM3h > 2;
    const roOn = pv.roPermeateFlowM3h > 0.5;
    const dmOn = pv.dmSupplyTph > 0.2;
    const cwOn = pv.cwFlowM3h > 100;
    return (
      <StageWrap title="Water Treatment Plant · Clarifier, Reverse Osmosis, Mixed-Bed Polisher & Cooling Tower" height={340}>
        {/* Upper DM Water Train Piping */}
        <PipeLine d="M 24,86 L 82,86" color={STREAM_COLORS.water} active={rawOn} speed="med" width={4} />
        <FlowArrow x={76} y={86} color={STREAM_COLORS.water} />
        <text x={24} y={74} fontSize="8" fill="#60A5FA" fontFamily="IBM Plex Mono, monospace">RAW WATER IN</text>

        <PipeLine d="M 162,92 L 322,92" color={STREAM_COLORS.water} active={roOn} speed="med" width={3.6} />
        <PipeLine d="M 418,92 L 472,92" color="#38BDF8" active={roOn} speed="med" width={3.6} />
        <PipeLine d="M 526,92 L 580,92" color="#38BDF8" active={roOn} speed="med" width={3.6} />
        {/* RO Brine Reject */}
        <PipeLine d="M 370,122 L 370,172" color="#64748B" active={roOn} speed="slow" width={2.8} />
        <FlowArrow x={370} y={168} angle={90} color="#64748B" />
        <text x={370} y={184} textAnchor="middle" fontSize="7.5" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">
          BRINE {fmt(pv.roRejectFlowM3h, 1)} m³/h
        </text>

        {/* DM Tank -> Pumps P-602A / P-602B -> Split to Deaerator & Absorption */}
        <PipeLine d="M 664,92 L 700,92 L 700,66 L 732,66" color="#38BDF8" active={equipment['P-602A'].status === 'RUNNING' && dmOn} speed="med" width={3} />
        <PipeLine d="M 700,92 L 700,128 L 732,128" color="#38BDF8" active={equipment['P-602B'].status === 'RUNNING' && dmOn} speed="med" width={3} />
        <PipeLine d="M 762,66 L 788,66 L 788,92 L 854,92" color="#38BDF8" active={dmOn} speed="med" width={3.5} />
        <PipeLine d="M 762,128 L 788,128 L 788,92" color="#38BDF8" active={equipment['P-602B'].status === 'RUNNING' && dmOn} speed="med" width={3} />
        {/* Split outputs */}
        <PipeLine d="M 812,92 L 812,54 L 860,54" color="#38BDF8" active={pv.blowdownFlowTph > 0.1 && dmOn} speed="med" width={3} />
        <FlowArrow x={854} y={54} color="#38BDF8" />
        <text x={858} y={42} textAnchor="end" fontSize="7.5" fill="#7DD3FC" fontFamily="IBM Plex Mono, monospace">
          TO DEAERATOR V-501 ({fmt(pv.blowdownFlowTph, 1)} t/h)
        </text>
        <PipeLine d="M 812,92 L 812,138 L 860,138" color="#38BDF8" active={pv.dilutionWaterTph > 0.2 && dmOn} speed="med" width={3} />
        <FlowArrow x={854} y={138} color="#38BDF8" />
        <text x={858} y={153} textAnchor="end" fontSize="7.5" fill="#F472B6" fontFamily="IBM Plex Mono, monospace">
          TO ACID DILUTION FV-402 ({fmt(pv.dilutionWaterTph, 1)} t/h)
        </text>

        {/* Clarifier -> Cooling Tower Makeup */}
        <PipeLine d="M 122,138 L 122,258 L 244,258" color={STREAM_COLORS.water} active={pv.cwMakeupM3h > 1} speed="slow" width={3} />
        <FlowArrow x={238} y={258} color={STREAM_COLORS.water} />
        <text x={184} y={250} textAnchor="middle" fontSize="7.2" fill="#93C5FD" fontFamily="IBM Plex Mono, monospace">
          MAKEUP {fmt(pv.cwMakeupM3h, 1)} m³/h
        </text>

        {/* Cooling Tower Loop (Bottom) */}
        <PipeLine d="M 380,296 L 604,296" color={STREAM_COLORS.water} active={cwOn} speed="fast" width={4} />
        <FlowArrow x={598} y={296} color={STREAM_COLORS.water} />
        <text x={556} y={311} fontSize="7.5" fill="#60A5FA" fontFamily="IBM Plex Mono, monospace">
          COLD CW TO CN-101 &amp; E-301 ({fmt(pv.cwInletTempC, 1)} °C)
        </text>
        <PipeLine d="M 604,218 L 368,218" color="#FB923C" active={cwOn} speed="fast" width={3.8} />
        <FlowArrow x={376} y={218} angle={180} color="#FB923C" />
        <text x={556} y={210} fontSize="7.5" fill="#FDBA74" fontFamily="IBM Plex Mono, monospace">
          WARM CW RETURN ({fmt(pv.cwOutletTempC, 1)} °C)
        </text>
        {/* Blowdown */}
        <PipeLine d="M 244,306 L 160,306" color="#64748B" active={pv.cwBlowdownM3h > 0.5} speed="slow" width={2.5} />
        <text x={154} y={309} textAnchor="end" fontSize="7.2" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">
          BLOWDOWN {fmt(pv.cwBlowdownM3h, 1)} m³/h
        </text>

        {/* Equipment Symbols */}
        <TankSymbol x={82} y={36} w={80} h={102} levelPct={pv.clarifierLevelPct} liquidColor="#3B82F6" tag="TK-601" label="Clarifier/Filter" status={equipment['TK-601'].status} onClick={() => open('TK-601')} />
        <PumpSymbol cx={236} cy={92} tag="P-601A" status={equipment['P-601A'].status} onClick={() => open('P-601A')} />

        {/* RO-601 */}
        <g onClick={() => open('RO-601')} className="cursor-pointer">
          <rect x={322} y={62} width={96} height={60} rx={6} fill="#101B29" stroke={isAlm('AT-601') || equipment['RO-601'].health < 80 ? '#EF4444' : '#38BDF8'} strokeWidth={1.8} />
          <line x1={332} y1={80} x2={408} y2={80} stroke="#38BDF8" strokeDasharray="4 2" strokeWidth={1.4} />
          <line x1={332} y1={104} x2={408} y2={104} stroke="#38BDF8" strokeDasharray="4 2" strokeWidth={1.4} />
          <text x={370} y={96} textAnchor="middle" fontSize="10" fontWeight="700" fill="#F8FAFC" fontFamily="IBM Plex Mono, monospace">RO-601</text>
          <text x={370} y={54} textAnchor="middle" fontSize="8" fill="#94A3B8">2-Pass RO Skid</text>
        </g>

        {/* MB-601 */}
        <g onClick={() => open('MB-601')} className="cursor-pointer">
          <rect x={472} y={60} width={54} height={64} rx={8} fill="#101B29" stroke="#38BDF8" strokeWidth={1.6} />
          <text x={499} y={88} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#E0F2FE" fontFamily="IBM Plex Mono, monospace">MB-601</text>
          <text x={499} y={102} textAnchor="middle" fontSize="7.5" fill="#7DD3FC" fontFamily="IBM Plex Mono, monospace">Ion Exch.</text>
        </g>

        <TankSymbol x={580} y={36} w={84} h={102} levelPct={pv.dmTankLevelPct} liquidColor="#38BDF8" tag="TK-602" label="DM Tank (1,200m³)" status={equipment['TK-602'].status} onClick={() => open('TK-602')} />
        <PumpSymbol cx={746} cy={66} r={11} tag="P-602A" status={equipment['P-602A'].status} onClick={() => open('P-602A')} />
        <PumpSymbol cx={746} cy={128} r={11} tag="P-602B" status={equipment['P-602B'].status} onClick={() => open('P-602B')} />

        {/* Cooling Tower CT-501 */}
        <g onClick={() => open('CT-501')} className="cursor-pointer">
          <polygon points="244,316 266,214 358,214 380,316" fill={statusFill(equipment['CT-501'].status)} stroke={isAlm('TT-602') ? '#EF4444' : statusStroke(equipment['CT-501'].status)} strokeWidth={2} />
          <rect x={288} y={200} width={48} height={14} rx={2} fill="#1E293B" stroke={statusStroke(equipment['CT-501'].status)} strokeWidth={1.5} />
          <line x1={262} y1={246} x2={362} y2={246} stroke="#38BDF8" strokeDasharray="4 3" strokeWidth={1.4} />
          <line x1={254} y1={276} x2={370} y2={276} stroke="#38BDF8" strokeDasharray="4 3" strokeWidth={1.4} />
          <text x={312} y={235} textAnchor="middle" fontSize="10" fontWeight="700" fill="#F8FAFC" fontFamily="IBM Plex Mono, monospace">CT-501</text>
          <text x={312} y={266} textAnchor="middle" fontSize="8.5" fill="#BAE6FD" fontFamily="IBM Plex Mono, monospace">{equipment['CT-501'].status === 'RUNNING' ? 'FANS ON' : 'FANS OFF'}</text>
          <text x={312} y={302} textAnchor="middle" fontSize="9" fontWeight="700" fill="#7DD3FC" fontFamily="IBM Plex Mono, monospace">Basin {fmt(pv.coolingTowerBasinTempC, 1)} °C</text>
        </g>

        <PumpSymbol cx={470} cy={296} r={12} tag="CW-101A" status={equipment['CW-101A'].status} onClick={() => open('CW-101A')} />

        {/* Readout Cards */}
        <TagReadout x={20} y={128} tag="FT-601" value={fmt(pv.rawWaterFlowM3h, 1)} unit="m³/h" accent="#60A5FA" alarm={isAlm('FT-601')} width={94} />
        <TagReadout x={188} y={136} tag="PT-602" value={fmt(pv.roFeedPressureBar, 1)} unit="bar" accent="#38BDF8" alarm={isAlm('PT-602')} width={92} />
        <TagReadout x={450} y={142} tag="AT-601" value={fmt(pv.dmWaterConductivityUsCm, 2)} unit="µS" accent="#34D399" alarm={isAlm('AT-601')} width={98} />
        <TagReadout x={644} y={244} tag="FT-502" value={fmt(pv.cwFlowM3h, 0)} unit="m³/h" accent="#60A5FA" width={104} />
        <TagReadout x={758} y={244} tag="TT-602" value={fmt(pv.coolingTowerBasinTempC, 1)} unit="°C" accent="#38BDF8" alarm={isAlm('TT-602')} width={104} />
      </StageWrap>
    );
  }

  // Electrical Distribution Single-Line Diagram (SLD)
  const genClosed = equipment['CB-102'].status === 'RUNNING';
  const gridClosed = equipment['CB-101'].status === 'RUNNING';
  const cb104Closed = (equipment['CB-104']?.status ?? 'RUNNING') === 'RUNNING';
  const cb105Closed = (equipment['CB-105']?.status ?? 'RUNNING') === 'RUNNING';
  const cb106Closed = (equipment['CB-106']?.status ?? 'RUNNING') === 'RUNNING';
  const edgOn = equipment['EDG-101']?.status === 'RUNNING';

  const genLive = pv.generatorPowerMw > 0.2;
  const exportLive = genLive && gridClosed;
  const auxBusLive = pv.auxBusVoltageKv > 1;
  const lineAmps66 = (kw: number) => (auxBusLive && kw > 0 ? Math.round(kw / (Math.sqrt(3) * pv.auxBusVoltageKv * 0.88)) : 0);

  return (
    <StageWrap title="Electrical Distribution · 11 kV Generator, 132 kV Export & 6.6 kV Plant Auxiliary Switchgear" height={340}>
      {/* 11 kV Generator Bus */}
      <line x1={250} y1={96} x2={526} y2={96} stroke={genLive ? '#10B981' : '#475569'} strokeWidth={5.5} />
      <text x={388} y={82} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#6EE7B7" fontFamily="IBM Plex Mono, monospace">
        11.0 kV MAIN GENERATOR BUS · {fmt(pv.generatorVoltageKv, 2)} kV · {fmt(pv.generatorFreqHz, 2)} Hz
      </text>

      {/* Gen -> CB-102 -> 11 kV bus */}
      <PipeLine d="M 134,96 L 250,96" color={STREAM_COLORS.electric} active={genLive} speed="fast" width={4.5} />
      {/* 11 kV bus -> TR-101 -> CB-101 -> SS-200 Substation */}
      <PipeLine d="M 526,96 L 732,96" color={STREAM_COLORS.electric} active={exportLive} speed="fast" width={4.5} />
      <FlowArrow x={726} y={96} color={STREAM_COLORS.electric} />

      {/* Clickable SS-200 Substation Export Terminal */}
      <g onClick={() => setActiveScreen('substation')} className="cursor-pointer">
        <rect x={732} y={40} width={132} height={116} rx={4} fill="#0E1B24" stroke={exportLive ? '#10B981' : '#F59E0B'} strokeWidth={1.8} />
        <text x={798} y={59} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#6EE7B7" fontFamily="IBM Plex Mono, monospace">132 kV TO SS-200</text>
        <text x={798} y={73} textAnchor="middle" fontSize="8" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">{fmt(pv.gridVoltageKv, 1)} kV Bus</text>
        <text x={798} y={94} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#34D399" fontFamily="IBM Plex Mono, monospace">
          {pv.netExportMw >= 0 ? 'EXPORT ' : 'IMPORT '}{fmt(Math.abs(pv.netExportMw), 2)} MW
        </text>
        <text x={798} y={112} textAnchor="middle" fontSize="8" fill="#38BDF8" fontFamily="IBM Plex Mono, monospace">
          SS-200 Load: {fmt(pv.substationLoadMw, 2)} MW
        </text>
        <text x={798} y={126} textAnchor="middle" fontSize="7.5" fill="#CBD5E1" fontFamily="IBM Plex Mono, monospace">
          Mode: {equipment['CB-200']?.status === 'RUNNING' ? 'Grid-Tied' : 'Islanded'}
        </text>
        <text x={798} y={144} textAnchor="middle" fontSize="7.5" fill="#60A5FA" fontFamily="IBM Plex Mono, monospace">
          Open SS-200 Substation →
        </text>
      </g>

      {/* 11 kV bus -> TR-102 -> 6.6 kV Aux Switchgear Bus */}
      <PipeLine d="M 388,96 L 388,204" color="#38BDF8" active={genLive || gridClosed} speed="med" width={4} />
      <line x1={180} y1={204} x2={686} y2={204} stroke={auxBusLive ? '#38BDF8' : '#475569'} strokeWidth={4.5} />
      <text x={430} y={193} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#7DD3FC" fontFamily="IBM Plex Mono, monospace">
        6.6 kV / 400 V PLANT AUXILIARY SWITCHGEAR · {fmt(pv.auxBusVoltageKv, 2)} kV · {fmt(pv.auxPowerMw, 2)} MW TOTAL
      </text>

      {/* Emergency Diesel Generator EDG-101 tied to left of 6.6 kV Aux Bus */}
      <PipeLine d="M 104,204 L 180,204" color="#F59E0B" active={edgOn} speed="med" width={3.5} />
      <g onClick={() => open('EDG-101')} className="cursor-pointer">
        <rect
          x={26}
          y={178}
          width={80}
          height={52}
          rx={5}
          fill={edgOn ? '#2A1F0B' : '#131A24'}
          stroke={edgOn ? '#F59E0B' : '#475569'}
          strokeWidth={1.8}
        />
        <text x={66} y={197} textAnchor="middle" fontSize="9" fontWeight="700" fill="#FDE68A" fontFamily="IBM Plex Mono, monospace">EDG-101</text>
        <text x={66} y={210} textAnchor="middle" fontSize="7.5" fill="#CBD5E1" fontFamily="IBM Plex Mono, monospace">2.5 MW Diesel</text>
        <text x={66} y={222} textAnchor="middle" fontSize="7.5" fill={edgOn ? '#FBBF24' : '#64748B'} fontFamily="IBM Plex Mono, monospace">
          {edgOn ? `${pv.edgPowerKw} kW` : 'STANDBY'}
        </text>
      </g>

      {/* Live Interactive 6.6 kV / 400 V MCC Feeders */}
      {[
        { x: 250, id: 'CB-104', title: 'Acid Plant MCC', sub: 'BL-101 · P-101 · P-301', kw: pv.auxAcidPlantKw, closed: cb104Closed },
        { x: 430, id: 'CB-105', title: 'Power & Cooling MCC', sub: 'P-201 · CW-101 · CT-501', kw: pv.auxPowerIslandKw, closed: cb105Closed },
        { x: 610, id: 'CB-106', title: 'WTP & Utilities MCC', sub: 'RO-601 · P-601/602 · SCADA', kw: pv.auxWtpAndUtilsKw, closed: cb106Closed },
      ].map((f) => {
        const live = auxBusLive && f.closed;
        return (
          <g key={f.id}>
            <PipeLine d={`M ${f.x},204 L ${f.x},272`} color="#38BDF8" active={live && f.kw > 0} speed="med" width={3.2} />
            <FlowArrow x={f.x} y={266} angle={90} color={live ? '#38BDF8' : '#475569'} />
            <g onClick={() => open(f.id)} className="cursor-pointer">
              <rect
                x={f.x - 12}
                y={222}
                width={24}
                height={24}
                fill={f.closed ? '#064E3B' : '#3A1219'}
                stroke={statusStroke(equipment[f.id]?.status ?? 'RUNNING')}
                strokeWidth={1.8}
              />
              <text x={f.x + 17} y={233} fontSize="8" fontWeight="700" fill="#E2E8F0" fontFamily="IBM Plex Mono, monospace">{f.id}</text>
              <text x={f.x + 17} y={244} fontSize="7" fill={f.closed ? '#34D399' : '#F87171'} fontFamily="IBM Plex Mono, monospace">
                {f.closed ? 'CLOSED' : 'OPEN'}
              </text>
            </g>
            <rect
              x={f.x - 74}
              y={272}
              width={148}
              height={54}
              rx={4}
              fill={live ? '#121E2B' : '#12161E'}
              stroke={live ? '#38BDF8' : '#334155'}
              strokeWidth={1.4}
            />
            <text x={f.x} y={288} textAnchor="middle" fontSize="8.8" fontWeight="700" fill="#F8FAFC">{f.title}</text>
            <text x={f.x} y={300} textAnchor="middle" fontSize="7" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">{f.sub}</text>
            <text x={f.x} y={317} textAnchor="middle" fontSize="9.5" fontWeight="700" fill={live ? '#7DD3FC' : '#64748B'} fontFamily="IBM Plex Mono, monospace">
              {f.kw} kW · {lineAmps66(f.kw)} A
            </text>
          </g>
        );
      })}

      {/* Generator GEN-101 */}
      <g onClick={() => open('GEN-101')} className="cursor-pointer">
        <circle cx={96} cy={96} r={38} fill={statusFill(equipment['GEN-101'].status)} stroke={statusStroke(equipment['GEN-101'].status)} strokeWidth={2.4} />
        <text x={96} y={90} textAnchor="middle" fontSize="11" fontWeight="700" fill="#F8FAFC" fontFamily="IBM Plex Mono, monospace">GEN-101</text>
        <text x={96} y={106} textAnchor="middle" fontSize="9.5" fill="#6EE7B7" fontFamily="IBM Plex Mono, monospace">{fmt(pv.generatorPowerMw, 2)} MW</text>
        <text x={96} y={120} textAnchor="middle" fontSize="7.5" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">pf {fmt(pv.powerFactor, 2)}</text>
      </g>

      {/* CB-102 */}
      <g onClick={() => open('CB-102')} className="cursor-pointer">
        <rect x={184} y={82} width={28} height={28} fill={genClosed ? '#064E3B' : '#3A1219'} stroke={statusStroke(equipment['CB-102'].status)} strokeWidth={2} />
        <text x={198} y={126} textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#E2E8F0" fontFamily="IBM Plex Mono, monospace">CB-102</text>
        <text x={198} y={137} textAnchor="middle" fontSize="7.5" fill={genClosed ? '#34D399' : '#F87171'} fontFamily="IBM Plex Mono, monospace">{genClosed ? 'CLOSED' : 'OPEN'}</text>
      </g>

      {/* TR-101 */}
      <g onClick={() => open('TR-101')} className="cursor-pointer">
        <circle cx={580} cy={96} r={19} fill="#0F1722" stroke="#10B981" strokeWidth={2} />
        <circle cx={604} cy={96} r={19} fill="none" stroke="#10B981" strokeWidth={2} />
        <text x={592} y={130} textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#E2E8F0" fontFamily="IBM Plex Mono, monospace">TR-101 (40 MVA)</text>
        <text x={592} y={141} textAnchor="middle" fontSize="7.5" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">11/132 kV · {fmt(pv.tr101LoadPct, 0)}%</text>
      </g>

      {/* CB-101 */}
      <g onClick={() => open('CB-101')} className="cursor-pointer">
        <rect x={658} y={82} width={28} height={28} fill={gridClosed ? '#064E3B' : '#3A1219'} stroke={statusStroke(equipment['CB-101'].status)} strokeWidth={2} />
        <text x={672} y={126} textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#E2E8F0" fontFamily="IBM Plex Mono, monospace">CB-101</text>
        <text x={672} y={137} textAnchor="middle" fontSize="7.5" fill={gridClosed ? '#34D399' : '#F87171'} fontFamily="IBM Plex Mono, monospace">{gridClosed ? 'CLOSED' : 'OPEN'}</text>
      </g>

      {/* TR-102 */}
      <g onClick={() => open('TR-102')} className="cursor-pointer">
        <circle cx={388} cy={138} r={13} fill="#0F1722" stroke="#38BDF8" strokeWidth={1.8} />
        <circle cx={388} cy={156} r={13} fill="none" stroke="#38BDF8" strokeWidth={1.8} />
        <text x={410} y={148} fontSize="8" fontWeight="600" fill="#7DD3FC" fontFamily="IBM Plex Mono, monospace">TR-102 (8 MVA)</text>
        <text x={410} y={159} fontSize="7.2" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">11/6.6 kV · {fmt(pv.tr102LoadPct, 0)}%</text>
      </g>
    </StageWrap>
  );
};
