import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Power, RotateCcw, Sliders } from 'lucide-react';
import { HistoryPoint, ScreenId } from '../../types/simulation';
import { useSim } from '../../simulation/store';
import { SectionDiagram } from '../svg/SectionDiagrams';
import { fmt } from '../../utils/format';

interface SectionConfig {
  equipmentIds: string[];
  pidIds: string[];
  trendTitle: string;
  trendKeys: Array<{ key: keyof HistoryPoint; label: string; color: string }>;
  equationNote?: string;
}

const SECTION_CONFIGS: Partial<Record<ScreenId, SectionConfig>> = {
  'sulfur-handling': {
    equipmentIds: ['TK-101', 'TK-102', 'FL-101', 'P-101A', 'P-101B', 'FV-101'],
    pidIds: ['TIC-101'],
    trendTitle: 'Sulfur Feed Flow (t/h)',
    trendKeys: [{ key: 'sulfurFlow', label: 'FT-101 Sulfur (t/h)', color: '#EAB308' }],
    equationNote: 'Molten sulfur must stay between 122–155 °C. Below 119 °C sulfur freezes; above 159 °C polymerization increases viscosity sharply and restricts flow.',
  },
  'sulfur-furnace': {
    equipmentIds: ['FL-201', 'BL-101', 'FV-201', 'E-100', 'R-101', 'FV-101'],
    pidIds: ['TIC-101', 'FIC-201'],
    trendTitle: 'Furnace Temperature (°C) & Air Flow (kNm³/h)',
    trendKeys: [
      { key: 'furnaceTemp', label: 'TT-101 Temp (°C)', color: '#F97316' },
      { key: 'airFlow', label: 'FT-201 Air (kNm³/h)', color: '#94A3B8' },
    ],
    equationNote: 'Reaction: S(l) + O₂(g) → SO₂(g), ΔH° = −296.83 kJ/mol (−9,258 kJ/kg S). Lowering air flow while holding sulfur increases SO₂ % and flame temperature.',
  },
  whb: {
    equipmentIds: ['E-101', 'V-201', 'E-102', 'P-201A', 'P-201B', 'LV-201'],
    pidIds: ['LIC-201', 'PIC-301'],
    trendTitle: 'WHB Outlet Temp (°C) & Steam Flow (t/h)',
    trendKeys: [
      { key: 'whbOutTemp', label: 'TT-201 Gas Out (°C)', color: '#FB923C' },
      { key: 'steamFlow', label: 'FT-301 Steam (t/h)', color: '#7DD3FC' },
    ],
    equationNote: 'Natural-circulation fire-tube boiler cools hot burner gas from ~1,055 °C to ~420 °C (V₂O₅ catalyst Bed 1 light-off window).',
  },
  converter: {
    equipmentIds: ['R-201', 'E-201', 'E-202', 'E-102'],
    pidIds: ['TIC-101', 'FIC-201'],
    trendTitle: 'Bed 1 & Bed 4 Outlet Temperatures (°C)',
    trendKeys: [
      { key: 'bed1Temp', label: 'TT-301 Bed 1 (°C)', color: '#EA580C' },
      { key: 'bed4Temp', label: 'TT-304 Bed 4 (°C)', color: '#F59E0B' },
    ],
    equationNote: 'Reaction: 2SO₂ + O₂ ⇌ 2SO₃, ΔH° = −98.9 kJ/mol SO₂. Intermediate SO₃ absorption after Bed 3 shifts Le Chatelier equilibrium to achieve ~99.7% conversion.',
  },
  absorption: {
    equipmentIds: ['T-301', 'T-302', 'P-301A', 'P-301B', 'P-302A', 'E-301', 'E-302', 'FV-401', 'FV-402'],
    pidIds: ['FIC-401', 'AIC-301'],
    trendTitle: 'IPAT Acid Flow (m³/h) & Concentration (wt%)',
    trendKeys: [{ key: 'acidFlow', label: 'FT-401 Acid (m³/h)', color: '#EC4899' }],
    equationNote: 'Reaction: SO₃ + H₂O → H₂SO₄, ΔH° = −132.5 kJ/mol. Circulating 98.5 wt% azeotropic acid prevents mist formation and maximizes capture.',
  },
  'acid-storage': {
    equipmentIds: ['TK-301', 'TK-302', 'TK-303', 'TK-304', 'P-401A', 'XV-401', 'XV-402', 'XV-403'],
    pidIds: ['AIC-301'],
    trendTitle: 'H₂SO₄ Production Rate (t/day)',
    trendKeys: [{ key: 'acidProdTpd', label: 'Production (t/day)', color: '#EC4899' }],
    equationNote: 'Four 3,000 t carbon steel API 650 tanks (12,000 t total) store 98.5 wt% H₂SO₄ with dry-air desiccant vents, feeding 3 tanker-truck loading bays (XV-401 / XV-402 / XV-403).',
  },
  'steam-generation': {
    equipmentIds: ['V-501', 'P-201A', 'P-201B', 'LV-201', 'E-103', 'V-201', 'E-102', 'PV-301'],
    pidIds: ['LIC-201', 'PIC-301'],
    trendTitle: 'Steam Drum Level (%) & Main Steam Pressure (bar)',
    trendKeys: [
      { key: 'drumLevel', label: 'LT-201 Level (%)', color: '#3B82F6' },
      { key: 'steamPressure', label: 'PT-301 Pressure (bar)', color: '#7DD3FC' },
    ],
    equationNote: 'Mass balance: dM/dt = ṁ_BFW − ṁ_steam − ṁ_blowdown. Heat recovery sums WHB + Superheater + Economizer duties.',
  },
  'turbine-generator': {
    equipmentIds: ['TV-101', 'ST-101', 'GEN-101', 'CN-101', 'CW-101A', 'CW-101B'],
    pidIds: ['SIC-501', 'PIC-301'],
    trendTitle: 'Generator Power (MW) & Condenser Pressure',
    trendKeys: [{ key: 'powerMw', label: 'WT-501 Power (MW)', color: '#10B981' }],
    equationNote: 'Rankine cycle power: P_elec = ṁ_steam · Δh_s(P₁, T₁, P_cond) · η_turb · η_gen. Lower condenser pressure increases Δh_s and MW output.',
  },
  electrical: {
    equipmentIds: ['GEN-101', 'CB-102', 'TR-101', 'CB-101', 'TR-102', 'CB-104', 'CB-105', 'CB-106', 'EDG-101'],
    pidIds: ['SIC-501'],
    trendTitle: 'Generator Output (MW) & Substation Demand (MW)',
    trendKeys: [
      { key: 'powerMw', label: 'Gen Power (MW)', color: '#10B981' },
      { key: 'substationLoadMw', label: 'SS-200 Load (MW)', color: '#38BDF8' },
    ],
    equationNote: '11 kV generator feeds 6.6 kV plant MCCs (CB-104 Acid, CB-105 Power/CW, CB-106 WTP) via TR-102 (8 MVA), backed up by EDG-101 (2.5 MW), and exports via TR-101 (40 MVA) to SS-200.',
  },
  'water-treatment': {
    equipmentIds: ['TK-601', 'P-601A', 'RO-601', 'MB-601', 'TK-602', 'P-602A', 'P-602B', 'CT-501'],
    pidIds: ['AIC-301', 'LIC-201'],
    trendTitle: 'RO Permeate Flow (m³/h) & DM Conductivity (µS/cm)',
    trendKeys: [{ key: 'roPermeateFlowM3h', label: 'RO Permeate (m³/h)', color: '#38BDF8' }],
    equationNote: 'Clarified water feeds Cooling Tower CT-501 makeup and 2-pass RO + Mixed-Bed Polisher (< 0.2 µS/cm DM) supplying Deaerator V-501 boiler makeup and T-301/T-302 acid dilution.',
  },
};

export const ProcessSectionScreen: React.FC<{ screen: ScreenId }> = ({ screen }) => {
  const {
    state,
    setEquipmentStatus,
    setValvePosition,
    resetEquipmentFault,
    setSelectedEquipmentId,
    updatePid,
    setDisturbance,
    setActiveScreen,
  } = useSim();

  const { pv, equipment, pids, history } = state;
  const cfg = SECTION_CONFIGS[screen];
  if (!cfg) return null;

  const recent = history.slice(-50);

  // Build section-specific KPI metrics
  const kpis: Array<{ label: string; value: string; unit: string; accent?: string }> = [];
  if (screen === 'sulfur-handling') {
    kpis.push(
      { label: 'Storage Level (LT-101)', value: fmt(pv.sulfurTankLevel, 1), unit: '%', accent: 'text-amber-300' },
      { label: 'Tank Temp (TT-100)', value: fmt(pv.sulfurTankTemp, 1), unit: '°C', accent: pv.sulfurTankTemp < 124 || pv.sulfurTankTemp > 153 ? 'text-rose-400' : 'text-amber-300' },
      { label: 'Melter Temp (TT-102)', value: fmt(pv.sulfurMeltTemp, 1), unit: '°C' },
      { label: 'Feed Flow (FT-101)', value: fmt(pv.sulfurFlowTph, 2), unit: 't/h', accent: 'text-sky-300' },
      { label: 'Filter ΔP (FL-101)', value: fmt(pv.sulfurFilterDp, 1), unit: 'kPa' },
      { label: 'Liquid Viscosity', value: fmt(pv.sulfurViscosityCp, 1), unit: 'cP' }
    );
  } else if (screen === 'sulfur-furnace') {
    kpis.push(
      { label: 'Outlet Temp (TT-101)', value: fmt(pv.furnaceTemp, 1), unit: '°C', accent: pv.furnaceTemp >= 1110 ? 'text-rose-400' : 'text-orange-300' },
      { label: 'Air Flow (FT-201)', value: fmt(pv.airFlowKnm3h, 1), unit: 'kNm³/h' },
      { label: 'Sulfur Feed (FT-101)', value: fmt(pv.sulfurFlowTph, 2), unit: 't/h', accent: 'text-amber-300' },
      { label: 'SO₂ Conc (AT-101)', value: fmt(pv.so2ConcPct, 2), unit: '% vol', accent: 'text-orange-300' },
      { label: 'O₂ Outlet', value: fmt(pv.o2FurnaceOutPct, 2), unit: '% vol', accent: 'text-emerald-300' },
      { label: 'Pressure (PT-101)', value: fmt(pv.furnacePressureKpa, 1), unit: 'kPa(g)' }
    );
  } else if (screen === 'whb') {
    kpis.push(
      { label: 'Gas Inlet Temp', value: fmt(pv.whbGasInTemp, 1), unit: '°C', accent: 'text-orange-300' },
      { label: 'Gas Outlet (TT-201)', value: fmt(pv.whbGasOutTemp, 1), unit: '°C' },
      { label: 'WHB Duty', value: fmt(pv.whbHeatMw, 1), unit: 'MWth', accent: 'text-sky-300' },
      { label: 'Drum Pressure (PT-201)', value: fmt(pv.steamDrumPressureBar, 2), unit: 'bar(g)' },
      { label: 'Drum Level (LT-201)', value: fmt(pv.steamDrumLevelPct, 1), unit: '%' },
      { label: 'Steam Flow (FT-301)', value: fmt(pv.steamFlowTph, 1), unit: 't/h', accent: 'text-sky-300' }
    );
  } else if (screen === 'converter') {
    kpis.push(
      { label: 'Overall Conv (AT-202)', value: fmt(pv.overallConvPct, 2), unit: '%', accent: 'text-emerald-300' },
      { label: 'SO₃ Conc (AT-201)', value: fmt(pv.so3ConcPct, 2), unit: '% vol', accent: 'text-orange-300' },
      { label: 'Stack SO₂', value: fmt(pv.stackSo2Ppm, 0), unit: 'ppmv' },
      { label: 'Gas Flow', value: fmt(pv.converterGasFlowKnm3h, 1), unit: 'kNm³/h' },
      { label: 'Pressure Drop', value: fmt(pv.converterDpKpa, 1), unit: 'kPa', accent: pv.converterDpKpa >= 26 ? 'text-amber-300' : 'text-slate-100' },
      { label: 'Catalyst Activity', value: fmt(pv.catalystActivityPct, 1), unit: '%', accent: 'text-amber-300' }
    );
  } else if (screen === 'absorption') {
    kpis.push(
      { label: 'Acid Conc (AT-301)', value: fmt(pv.acidConcPct, 2), unit: 'wt%', accent: 'text-pink-300' },
      { label: 'IPAT Flow (FT-401)', value: fmt(pv.ipatAcidFlowM3h, 0), unit: 'm³/h' },
      { label: 'FAT Flow', value: fmt(pv.fatAcidFlowM3h, 0), unit: 'm³/h' },
      { label: 'IPAT Out (TT-401)', value: fmt(pv.ipatAcidOutTemp, 1), unit: '°C', accent: 'text-orange-300' },
      { label: 'Dilution Water', value: fmt(pv.dilutionWaterTph, 2), unit: 't/h', accent: 'text-sky-300' },
      { label: 'Absorption Eff.', value: fmt(pv.absorptionEffPct, 2), unit: '%', accent: 'text-emerald-300' }
    );
  } else if (screen === 'acid-storage') {
    kpis.push(
      { label: 'Production Rate', value: fmt(pv.acidProdTpd, 1), unit: 't/day', accent: 'text-pink-300' },
      { label: 'Hourly Output', value: fmt(pv.acidProdTph, 2), unit: 't/h' },
      { label: 'Acid Conc (AT-301)', value: fmt(pv.acidConcPct, 2), unit: 'wt%' },
      { label: '4-Tank Avg (LT-301)', value: fmt(pv.acidTankLevelPct, 1), unit: '%' },
      { label: 'Truck Loading (3 Bays)', value: fmt(pv.acidLoadingFlowTph, 1), unit: 't/h', accent: 'text-sky-300' },
      { label: 'Daily Production', value: fmt(pv.dailyAcidProdTonnes, 1), unit: 'tonnes', accent: 'text-emerald-300' }
    );
  } else if (screen === 'steam-generation') {
    kpis.push(
      { label: 'Main Press (PT-301)', value: fmt(pv.mainSteamPressureBar, 2), unit: 'bar(g)', accent: 'text-sky-300' },
      { label: 'Main Temp (TT-202)', value: fmt(pv.mainSteamTempC, 1), unit: '°C', accent: 'text-sky-300' },
      { label: 'Steam Flow (FT-301)', value: fmt(pv.steamFlowTph, 1), unit: 't/h' },
      { label: 'BFW Flow (FT-302)', value: fmt(pv.bfwFlowTph, 1), unit: 't/h' },
      { label: 'Drum Level (LT-201)', value: fmt(pv.steamDrumLevelPct, 1), unit: '%' },
      { label: 'Total Recovery', value: fmt(pv.steamHeatRecoveryMw, 1), unit: 'MWth', accent: 'text-emerald-300' }
    );
  } else if (screen === 'turbine-generator') {
    kpis.push(
      { label: 'Gross Power (WT-501)', value: fmt(pv.generatorPowerMw, 2), unit: 'MW', accent: 'text-emerald-300' },
      { label: 'Rotor Speed (ST-501)', value: fmt(pv.turbineSpeedRpm, 1), unit: 'RPM' },
      { label: 'Frequency', value: fmt(pv.generatorFreqHz, 2), unit: 'Hz' },
      { label: 'Turbine Eff.', value: fmt(pv.turbineEffPct, 1), unit: '%', accent: 'text-sky-300' },
      { label: 'Condenser P (PT-501)', value: fmt(pv.condenserPressureBar, 3), unit: 'bar(a)' },
      { label: 'Vibration (VT-501)', value: fmt(pv.turbineVibrationMmS, 2), unit: 'mm/s', accent: pv.turbineVibrationMmS >= 4.5 ? 'text-rose-400' : 'text-slate-100' }
    );
  } else if (screen === 'electrical') {
    kpis.push(
      { label: 'Gross Generation', value: fmt(pv.generatorPowerMw, 2), unit: 'MW', accent: 'text-emerald-300' },
      { label: 'Plant Aux Load', value: fmt(pv.auxPowerMw, 2), unit: 'MW', accent: 'text-sky-300' },
      { label: 'Net Grid Export', value: fmt(pv.netExportMw, 2), unit: 'MW', accent: 'text-emerald-300' },
      { label: 'Aux Bus / TR-102', value: fmt(pv.auxBusVoltageKv, 2), unit: `kV (${fmt(pv.tr102LoadPct, 0)}%)` },
      { label: '132 kV Bus / TR-101', value: fmt(pv.gridVoltageKv, 1), unit: `kV (${fmt(pv.tr101LoadPct, 0)}%)` },
      { label: 'EDG-101 Output', value: fmt(pv.edgPowerKw, 0), unit: 'kW', accent: pv.edgPowerKw > 0 ? 'text-amber-300' : 'text-slate-400' }
    );
  } else if (screen === 'water-treatment') {
    kpis.push(
      { label: 'Raw Intake (FT-601)', value: fmt(pv.rawWaterFlowM3h, 1), unit: 'm³/h', accent: 'text-sky-300' },
      { label: 'RO Permeate Flow', value: fmt(pv.roPermeateFlowM3h, 1), unit: 'm³/h', accent: 'text-emerald-300' },
      { label: 'RO Feed P (PT-602)', value: fmt(pv.roFeedPressureBar, 1), unit: 'bar(g)' },
      { label: 'DM Cond. (AT-601)', value: fmt(pv.dmWaterConductivityUsCm, 2), unit: 'µS/cm', accent: pv.dmWaterConductivityUsCm >= 0.45 ? 'text-rose-400' : 'text-emerald-300' },
      { label: 'DM Tank (LT-601)', value: fmt(pv.dmTankLevelPct, 1), unit: '%', accent: pv.dmTankLevelPct <= 25 ? 'text-amber-300' : 'text-sky-300' },
      { label: 'CT Basin (TT-602)', value: fmt(pv.coolingTowerBasinTempC, 1), unit: '°C', accent: pv.coolingTowerBasinTempC >= 30.5 ? 'text-rose-400' : 'text-sky-300' }
    );
  }

  const converterBedData = [
    { name: 'Bed 1', inlet: Number(pv.bed1InTemp.toFixed(0)), outlet: Number(pv.bed1OutTemp.toFixed(0)), conv: Number(pv.bed1ConvPct.toFixed(1)) },
    { name: 'Bed 2', inlet: Number(pv.bed2InTemp.toFixed(0)), outlet: Number(pv.bed2OutTemp.toFixed(0)), conv: Number(pv.bed2ConvPct.toFixed(1)) },
    { name: 'Bed 3', inlet: Number(pv.bed3InTemp.toFixed(0)), outlet: Number(pv.bed3OutTemp.toFixed(0)), conv: Number(pv.bed3ConvPct.toFixed(1)) },
    { name: 'Bed 4', inlet: Number(pv.bed4InTemp.toFixed(0)), outlet: Number(pv.bed4OutTemp.toFixed(0)), conv: Number(pv.overallConvPct.toFixed(2)) },
  ];

  return (
    <div className="space-y-4">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {kpis.map((k) => (
          <div key={k.label} className="px-3 py-2.5 bg-[#131A24] border border-[#243042] rounded">
            <div className="text-[11px] text-slate-400 truncate">{k.label}</div>
            <div className="mt-1 flex items-baseline gap-1 font-mono tabular-nums">
              <span className={`text-lg font-semibold ${k.accent ?? 'text-slate-100'}`}>{k.value}</span>
              <span className="text-[10px] text-slate-500">{k.unit}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Dedicated Interactive SVG Diagram */}
      <SectionDiagram screen={screen} />

      {/* Section Equation / Operating Note */}
      {cfg.equationNote && (
        <div className="px-4 py-2 bg-[#111821] border border-[#243042] rounded text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
          <span>{cfg.equationNote}</span>
          {screen === 'electrical' && (
            <button
              type="button"
              onClick={() => setActiveScreen('substation')}
              className="text-[11px] font-medium text-sky-300 hover:text-sky-200 hover:underline whitespace-nowrap"
            >
              Open SS-200 Consumer Substation ({fmt(pv.substationLoadMw, 2)} MW) →
            </button>
          )}
        </div>
      )}

      {/* Bottom Split: Equipment Control Table + Right Controls / Trend */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Equipment Control Table */}
        <div className="xl:col-span-7 bg-[#131A24] border border-[#243042] rounded overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#243042] flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-200">Section Equipment &amp; Direct Controls</span>
            <span className="text-slate-500">{cfg.equipmentIds.length} units</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[#243042] text-[11px] text-slate-400 bg-[#0F151D]">
                  <th className="px-3 py-2 font-medium">Tag</th>
                  <th className="px-3 py-2 font-medium">Equipment</th>
                  <th className="px-3 py-2 font-medium">State</th>
                  <th className="px-3 py-2 font-medium text-right">Health</th>
                  <th className="px-3 py-2 font-medium text-right">Action / Position</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E293B]">
                {cfg.equipmentIds.map((id) => {
                  const eq = equipment[id];
                  if (!eq) return null;
                  const stateTone =
                    eq.status === 'RUNNING'
                      ? 'text-emerald-400'
                      : eq.status === 'FAULTED' || eq.status === 'TRIPPED'
                      ? 'text-rose-400'
                      : eq.status === 'STANDBY'
                      ? 'text-sky-300'
                      : 'text-slate-400';
                  return (
                    <tr key={id} className="hover:bg-[#18212E]">
                      <td className="px-3 py-2 font-mono font-semibold text-sky-300">
                        <button
                          type="button"
                          onClick={() => setSelectedEquipmentId(id)}
                          className="hover:underline"
                        >
                          {eq.tag}
                        </button>
                      </td>
                      <td className="px-3 py-2 text-slate-200">{eq.name}</td>
                      <td className={`px-3 py-2 font-mono font-semibold text-[11px] ${stateTone}`}>
                        {eq.status}
                      </td>
                      <td className="px-3 py-2 font-mono tabular-nums text-right text-slate-300">
                        {fmt(eq.health, 0)}%
                      </td>
                      <td className="px-3 py-2 text-right">
                        {eq.status === 'FAULTED' ? (
                          <button
                            type="button"
                            onClick={() => resetEquipmentFault(eq.id)}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] bg-rose-950/60 text-rose-200 border border-rose-500/40 rounded hover:bg-rose-900/60"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Reset</span>
                          </button>
                        ) : eq.kind === 'valve' && eq.position !== undefined ? (
                          <div className="inline-flex items-center gap-2">
                            <input
                              type="range"
                              min={0}
                              max={100}
                              step={1}
                              value={eq.position}
                              onChange={(e) => setValvePosition(eq.id, Number(e.target.value))}
                              className="w-20 scada-slider"
                            />
                            <span className="font-mono tabular-nums text-[11px] text-sky-300 w-9 text-right">
                              {fmt(eq.position, 0)}%
                            </span>
                          </div>
                        ) : eq.controllable ? (
                          <button
                            type="button"
                            onClick={() =>
                              setEquipmentStatus(eq.id, eq.status === 'RUNNING' ? 'STOPPED' : 'RUNNING')
                            }
                            className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded border transition-colors ${
                              eq.status === 'RUNNING'
                                ? 'bg-[#192230] text-slate-200 border-[#334155] hover:bg-[#243042]'
                                : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25'
                            }`}
                          >
                            <Power className="w-3 h-3" />
                            <span>
                              {eq.kind === 'breaker'
                                ? eq.status === 'RUNNING'
                                  ? 'Open'
                                  : 'Close'
                                : eq.status === 'RUNNING'
                                ? 'Stop'
                                : 'Start'}
                            </span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setSelectedEquipmentId(id)}
                            className="text-[11px] text-slate-400 hover:text-sky-300"
                          >
                            Inspect
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Section-specific Process Parameter Controls */}
          {screen === 'sulfur-handling' && (
            <div className="p-4 border-t border-[#243042] bg-[#0F151D] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <label className="space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-400">Steam Coil Temperature SP</span>
                  <span className="font-mono tabular-nums text-amber-300">{fmt(pv.sulfurFeedCoilTempSp, 0)} °C</span>
                </div>
                <input
                  type="range"
                  min={112}
                  max={168}
                  step={1}
                  value={pv.sulfurFeedCoilTempSp}
                  onChange={(e) => setDisturbance({ sulfurFeedCoilTempSp: Number(e.target.value) })}
                  className="w-full scada-slider"
                />
              </label>
              <label className="space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-400">Melter Refill Supply Rate</span>
                  <span className="font-mono tabular-nums text-amber-300">{fmt(pv.sulfurFeedSupplyTph, 1)} t/h</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={40}
                  step={0.5}
                  value={pv.sulfurFeedSupplyTph}
                  onChange={(e) => setDisturbance({ sulfurFeedSupplyTph: Number(e.target.value) })}
                  className="w-full scada-slider"
                />
              </label>
            </div>
          )}

          {screen === 'acid-storage' && (
            <div className="p-4 border-t border-[#243042] bg-[#0F151D] text-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-slate-300 font-medium">Tanker Truck Loading Rack Control (3 Bays)</span>
                <span className="font-mono tabular-nums text-pink-300">
                  Total: {fmt(pv.acidLoadingFlowTph, 1)} t/h outbound
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { id: 'XV-401', label: 'Bay 1 (XV-401)', flow: pv.bay1LoadingFlowTph, def: 54 },
                  { id: 'XV-402', label: 'Bay 2 (XV-402)', flow: pv.bay2LoadingFlowTph, def: 52 },
                  { id: 'XV-403', label: 'Bay 3 (XV-403)', flow: pv.bay3LoadingFlowTph, def: 50 },
                ].map((bay) => (
                  <label key={bay.id} className="space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-slate-400">{bay.label}</span>
                      <span className="font-mono tabular-nums text-pink-300">{fmt(bay.flow, 1)} t/h</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={equipment[bay.id]?.position ?? bay.def}
                      onChange={(e) => setValvePosition(bay.id, Number(e.target.value))}
                      className="w-full scada-slider"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {screen === 'water-treatment' && (
            <div className="p-4 border-t border-[#243042] bg-[#0F151D] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <label className="space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-400">RO Skid Target Capacity (RO-601)</span>
                  <span className="font-mono tabular-nums text-sky-300">
                    {fmt(pv.roTargetRatePct, 0)}% ({fmt(pv.roPermeateFlowM3h, 1)} m³/h)
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={pv.roTargetRatePct}
                  onChange={(e) => setDisturbance({ roTargetRatePct: Number(e.target.value) })}
                  className="w-full scada-slider"
                />
              </label>
              <label className="space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-400">Ambient Wet-Bulb Temp Bias</span>
                  <span className="font-mono tabular-nums text-amber-300">
                    {pv.ambientCwTempBiasC >= 0 ? '+' : ''}{fmt(pv.ambientCwTempBiasC, 1)} °C
                  </span>
                </div>
                <input
                  type="range"
                  min={-6}
                  max={12}
                  step={0.5}
                  value={pv.ambientCwTempBiasC}
                  onChange={(e) => setDisturbance({ ambientCwTempBiasC: Number(e.target.value) })}
                  className="w-full scada-slider"
                />
              </label>
            </div>
          )}
        </div>

        {/* Right Column: Live Section Trend + Linked PID Setpoints */}
        <div className="xl:col-span-5 space-y-4">
          {/* Chart */}
          <div className="bg-[#131A24] border border-[#243042] rounded p-3.5">
            <div className="text-xs font-semibold text-slate-200 mb-2">
              {screen === 'converter' ? '4-Bed Temperature Profile (Inlet vs Outlet °C)' : cfg.trendTitle}
            </div>
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                {screen === 'converter' ? (
                  <BarChart data={converterBedData} margin={{ top: 6, right: 10, left: -16, bottom: 0 }}>
                    <CartesianGrid stroke="#1E293B" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 10 }} />
                    <YAxis tick={{ fill: '#94A3B8', fontSize: 10 }} domain={[300, 660]} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0B0F14', border: '1px solid #334155', fontSize: '11px', fontFamily: 'IBM Plex Mono, monospace' }}
                    />
                    <Bar dataKey="inlet" name="Inlet (°C)" fill="#38BDF8" radius={[2, 2, 0, 0]} isAnimationActive={false} />
                    <Bar dataKey="outlet" name="Outlet (°C)" fill="#F97316" radius={[2, 2, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                ) : (
                  <LineChart data={recent} margin={{ top: 6, right: 10, left: -16, bottom: 0 }}>
                    <CartesianGrid stroke="#1E293B" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: '#64748B', fontSize: 9 }} minTickGap={24} />
                    <YAxis tick={{ fill: '#94A3B8', fontSize: 10 }} domain={['auto', 'auto']} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0B0F14', border: '1px solid #334155', fontSize: '11px', fontFamily: 'IBM Plex Mono, monospace' }}
                    />
                    {cfg.trendKeys.map((tk) => (
                      <Line
                        key={String(tk.key)}
                        type="monotone"
                        dataKey={tk.key}
                        name={tk.label}
                        stroke={tk.color}
                        strokeWidth={1.8}
                        dot={false}
                        isAnimationActive={false}
                      />
                    ))}
                  </LineChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>

          {/* Associated PID Quick Controls */}
          <div className="bg-[#131A24] border border-[#243042] rounded p-3.5 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200">Associated PID Controllers</span>
              <button
                type="button"
                onClick={() => setActiveScreen('pid-control')}
                className="inline-flex items-center gap-1 text-[11px] text-sky-400 hover:underline"
              >
                <Sliders className="w-3 h-3" />
                <span>Full Tuning</span>
              </button>
            </div>
            {cfg.pidIds.map((pidId) => {
              const p = pids[pidId];
              if (!p) return null;
              return (
                <div key={pidId} className="p-2.5 bg-[#0E141B] border border-[#243042] rounded space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <div>
                      <span className="font-mono font-semibold text-sky-300">{p.id}</span>
                      <span className="text-slate-500 mx-1.5">·</span>
                      <span className="text-slate-300">{p.name}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => updatePid(p.id, { mode: p.mode === 'AUTO' ? 'MANUAL' : 'AUTO' })}
                      className={`px-2 py-0.5 text-[10px] font-mono font-semibold rounded border ${
                        p.mode === 'AUTO'
                          ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                          : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      }`}
                    >
                      {p.mode}
                    </button>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums">
                    <span className="text-slate-400">PV: <strong className="text-slate-100">{fmt(p.pv, p.pvUnit === 'wt%' ? 2 : 1)}</strong> {p.pvUnit}</span>
                    <span className="text-slate-400">SP: <strong className="text-sky-300">{fmt(p.setpoint, p.pvUnit === 'wt%' ? 2 : 1)}</strong></span>
                    <span className="text-slate-400 ml-auto">OP: <strong className="text-emerald-300">{fmt(p.output, 0)}%</strong></span>
                  </div>
                  <input
                    type="range"
                    min={p.minSp}
                    max={p.maxSp}
                    step={p.pvUnit === 'wt%' ? 0.05 : p.maxSp - p.minSp > 500 ? 5 : 0.5}
                    value={p.setpoint}
                    onChange={(e) => updatePid(p.id, { setpoint: Number(e.target.value) })}
                    className="w-full scada-slider"
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
