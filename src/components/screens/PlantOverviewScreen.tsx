import React from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSim } from '../../simulation/store';
import { PlantOverviewPFD } from '../svg/PlantOverviewPFD';
import { fmt } from '../../utils/format';
import { ScreenId } from '../../types/simulation';

interface MetricCellProps {
  label: string;
  value: string;
  unit: string;
  sub?: string;
  accent?: string;
}

const MetricCell: React.FC<MetricCellProps> = ({
  label,
  value,
  unit,
  sub,
  accent = 'text-slate-100',
}) => (
  <div className="px-3.5 py-2.5 bg-[#131A24] border border-[#243042] rounded">
    <div className="text-[11px] text-slate-400 truncate">{label}</div>
    <div className="mt-1 flex items-baseline gap-1.5 font-mono tabular-nums">
      <span className={`text-xl font-semibold ${accent}`}>{value}</span>
      <span className="text-[11px] text-slate-500">{unit}</span>
    </div>
    {sub && <div className="mt-0.5 text-[11px] font-mono tabular-nums text-slate-500 truncate">{sub}</div>}
  </div>
);

export const PlantOverviewScreen: React.FC = () => {
  const { state, setActiveScreen } = useSim();
  const { pv, history, sequenceMode } = state;

  const recent = history.slice(-45);

  const quickJump = (id: ScreenId, label: string) => (
    <button
      type="button"
      onClick={() => setActiveScreen(id)}
      className="text-[11px] text-sky-400 hover:text-sky-300 hover:underline whitespace-nowrap"
    >
      {label} →
    </button>
  );

  return (
    <div className="space-y-4">
      {/* Startup / Shutdown / ESD Sequence Progress Strip */}
      {sequenceMode !== 'NORMAL' && (
        <div
          className={`px-4 py-2.5 rounded border flex flex-wrap items-center justify-between gap-3 text-xs ${
            sequenceMode === 'ESD'
              ? 'bg-rose-950/50 border-rose-500/50 text-rose-200'
              : 'bg-sky-950/40 border-sky-500/40 text-sky-200'
          }`}
        >
          <div>
            <span className="font-mono font-semibold mr-2">{sequenceMode}</span>
            <span>{pv.startupLabel}</span>
          </div>
          {sequenceMode === 'STARTUP' && (
            <div className="flex items-center gap-2 font-mono tabular-nums text-[11px]">
              {[1, 2, 3, 4, 5].map((step) => (
                <span
                  key={step}
                  className={`px-2 py-0.5 rounded border ${
                    pv.startupStep >= step
                      ? 'bg-sky-500/25 border-sky-400/50 text-sky-100'
                      : 'border-[#243042] text-slate-500'
                  }`}
                >
                  S{step}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Focal Anchor: Interactive Full-Plant PFD */}
      <PlantOverviewPFD />

      {/* Three-Domain Performance Dashboard */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Sulfuric Acid Plant KPIs */}
        <section className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-xs font-semibold text-slate-200">Sulfuric Acid Plant (DCDA)</h2>
            {quickJump('converter', 'Converter')}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-2 gap-2">
            <MetricCell
              label="Acid Production"
              value={fmt(pv.acidProdTpd, 0)}
              unit="t/day"
              sub={`${fmt(pv.acidProdTph, 1)} t/h · Today ${fmt(pv.dailyAcidProdTonnes, 0)} t`}
              accent="text-pink-300"
            />
            <MetricCell
              label="Sulfur Consumption"
              value={fmt(pv.sulfurConsTpd, 0)}
              unit="t/day"
              sub={`FT-101: ${fmt(pv.sulfurFlowTph, 2)} t/h`}
              accent="text-amber-300"
            />
            <MetricCell
              label="SO₂ Conversion"
              value={fmt(pv.overallConvPct, 2)}
              unit="%"
              sub={`Stack ${fmt(pv.stackSo2Ppm, 0)} ppmv`}
              accent={pv.overallConvPct >= 99.0 ? 'text-emerald-300' : 'text-amber-300'}
            />
            <MetricCell
              label="Absorption Efficiency"
              value={fmt(pv.absorptionEffPct, 2)}
              unit="%"
              sub={`H₂SO₄ ${fmt(pv.acidConcPct, 2)} wt%`}
            />
            <MetricCell
              label="Acid Concentration"
              value={fmt(pv.acidConcPct, 2)}
              unit="wt%"
              sub="Target 98.50 wt%"
            />
            <MetricCell
              label="Furnace Outlet Temp"
              value={fmt(pv.furnaceTemp, 1)}
              unit="°C"
              sub={`SO₂ ${fmt(pv.so2ConcPct, 2)}% · O₂ ${fmt(pv.o2FurnaceOutPct, 1)}%`}
              accent={pv.furnaceTemp >= 1110 ? 'text-rose-400' : 'text-orange-300'}
            />
          </div>
        </section>

        {/* Thermal Power Plant KPIs */}
        <section className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-xs font-semibold text-slate-200">Thermal Power Plant (Rankine)</h2>
            {quickJump('turbine-generator', 'Turbine')}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-2 gap-2">
            <MetricCell
              label="Turbine Gross Power"
              value={fmt(pv.generatorPowerMw, 2)}
              unit="MW"
              sub={`Net export ${fmt(pv.netExportMw, 2)} MW`}
              accent="text-emerald-300"
            />
            <MetricCell
              label="Steam Production"
              value={fmt(pv.steamFlowTph, 1)}
              unit="t/h"
              sub={`BFW ${fmt(pv.bfwFlowTph, 1)} t/h`}
              accent="text-sky-300"
            />
            <MetricCell
              label="Main Steam Pressure"
              value={fmt(pv.mainSteamPressureBar, 2)}
              unit="bar(g)"
              sub={`Temp ${fmt(pv.mainSteamTempC, 1)} °C`}
            />
            <MetricCell
              label="Generator Efficiency"
              value={fmt(pv.generatorEffPct, 1)}
              unit="%"
              sub={`Turbine η ${fmt(pv.turbineEffPct, 1)}%`}
            />
            <MetricCell
              label="Electricity Generated"
              value={fmt(pv.energyGeneratedMwh, 0)}
              unit="MWh"
              sub={`Today ${fmt(pv.dailyEnergyMwh, 1)} MWh`}
            />
            <MetricCell
              label="Condenser Pressure"
              value={fmt(pv.condenserPressureBar, 3)}
              unit="bar(a)"
              sub={`${fmt(pv.turbineSpeedRpm, 0)} RPM · ${fmt(pv.generatorFreqHz, 2)} Hz`}
              accent={pv.condenserPressureBar >= 0.12 ? 'text-amber-300' : 'text-slate-100'}
            />
          </div>
        </section>

        {/* Combined Plant Efficiency & Live Trend */}
        <section className="space-y-2 flex flex-col">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-xs font-semibold text-slate-200">Combined Plant Performance</h2>
            {quickJump('energy-balance', 'Energy Balance')}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <MetricCell
              label="Thermal Efficiency"
              value={fmt(pv.combinedThermalEffPct, 1)}
              unit="%"
              sub={`Rankine ${fmt(pv.rankineEffPct, 1)}%`}
              accent="text-sky-300"
            />
            <MetricCell
              label="Energy Recovery"
              value={fmt(pv.energyRecoveryPct, 1)}
              unit="%"
              sub={`${fmt(pv.steamHeatRecoveryMw, 1)} / ${fmt(pv.totalChemicalInputMw, 1)} MW`}
            />
            <MetricCell
              label="Specific Power Yield"
              value={fmt(pv.specificEnergyKwhPerT, 1)}
              unit="kWh/t"
              sub={`Steam ${fmt(pv.specificSteamTPerT, 2)} t/t acid`}
            />
            <MetricCell
              label="Plant Availability"
              value={fmt(pv.plantAvailabilityPct, 1)}
              unit="%"
              sub={`Aux load ${fmt(pv.auxPowerMw, 2)} MW`}
              accent={pv.plantAvailabilityPct >= 95 ? 'text-emerald-300' : 'text-amber-300'}
            />
          </div>

          {/* Live Mini Production & Power Trend */}
          <div className="flex-1 min-h-[118px] bg-[#131A24] border border-[#243042] rounded p-2.5 flex flex-col">
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="text-slate-400">Live Output · Power (MW) vs Furnace (°C)</span>
              {quickJump('trends', 'Trends')}
            </div>
            <div className="flex-1 min-h-[82px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={recent} margin={{ top: 4, right: 8, left: -22, bottom: 0 }}>
                  <CartesianGrid stroke="#1E293B" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#64748B', fontSize: 9 }} minTickGap={26} />
                  <YAxis yAxisId="mw" tick={{ fill: '#10B981', fontSize: 9 }} domain={['auto', 'auto']} />
                  <YAxis yAxisId="t" orientation="right" tick={{ fill: '#F97316', fontSize: 9 }} domain={['auto', 'auto']} hide />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B0F14',
                      border: '1px solid #334155',
                      fontSize: '11px',
                      fontFamily: 'IBM Plex Mono, monospace',
                    }}
                  />
                  <Line yAxisId="mw" type="monotone" dataKey="powerMw" name="Power (MW)" stroke="#10B981" strokeWidth={1.8} dot={false} isAnimationActive={false} />
                  <Line yAxisId="t" type="monotone" dataKey="furnaceTemp" name="Furnace (°C)" stroke="#F97316" strokeWidth={1.5} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
