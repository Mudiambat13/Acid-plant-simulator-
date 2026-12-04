import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSim } from '../../simulation/store';
import { EnergySankeySVG } from '../svg/EnergySankeySVG';
import { MODEL_DOCUMENTATION, superheatedSteamEnthalpy } from '../../simulation/constants';
import { fmt } from '../../utils/format';

export const EnergyBalanceScreen: React.FC = () => {
  const { state } = useSim();
  const { pv } = state;

  const hSteam = superheatedSteamEnthalpy(pv.mainSteamPressureBar + 1.013, pv.mainSteamTempC);
  const hBfw = 4.186 * pv.bfwTempC;

  const comparisonData = [
    { name: 'Combustion', mw: Number(pv.combustionHeatMw.toFixed(1)) },
    { name: 'Conversion', mw: Number(pv.conversionHeatMw.toFixed(1)) },
    { name: 'Absorption', mw: Number(pv.absorptionHeatMw.toFixed(1)) },
    { name: 'WHB Steam', mw: Number(pv.whbHeatMw.toFixed(1)) },
    { name: 'Superheater', mw: Number(pv.superheaterHeatMw.toFixed(1)) },
    { name: 'Economizer', mw: Number(pv.economizerHeatMw.toFixed(1)) },
    { name: 'Gross Power', mw: Number(pv.generatorPowerMw.toFixed(1)) },
    { name: 'Condenser', mw: Number(pv.condenserHeatMw.toFixed(1)) },
  ];

  const totalOut =
    pv.generatorPowerMw +
    pv.condenserHeatMw +
    pv.absorptionHeatMw +
    pv.stackHeatLossMw +
    pv.radiationLossMw;
  const residual = pv.totalChemicalInputMw - totalOut;

  return (
    <div className="space-y-4">
      {/* Top Efficiency Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {[
          ['Total Chemical Input', fmt(pv.totalChemicalInputMw, 1), 'MWth', 'text-orange-300'],
          ['Steam Heat Recovery', fmt(pv.steamHeatRecoveryMw, 1), 'MWth', 'text-sky-300'],
          ['Recovery Ratio', fmt(pv.energyRecoveryPct, 1), '%', 'text-sky-300'],
          ['Rankine Efficiency', fmt(pv.rankineEffPct, 1), '%', 'text-emerald-300'],
          ['Combined Thermal Eff.', fmt(pv.combinedThermalEffPct, 1), '%', 'text-emerald-300'],
          ['Gross / Net Power', `${fmt(pv.generatorPowerMw, 1)} / ${fmt(pv.netExportMw, 1)}`, 'MWe', 'text-emerald-300'],
        ].map(([label, val, unit, tone]) => (
          <div key={label} className="px-3 py-2.5 bg-[#131A24] border border-[#243042] rounded">
            <div className="text-[11px] text-slate-400 truncate">{label}</div>
            <div className="mt-1 flex items-baseline gap-1 font-mono tabular-nums">
              <span className={`text-lg font-semibold ${tone}`}>{val}</span>
              <span className="text-[10px] text-slate-500">{unit}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Live Sankey Diagram */}
      <EnergySankeySVG pv={pv} />

      {/* First-Law Closure Table & Duty Breakdown Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-6 bg-[#131A24] border border-[#243042] rounded overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#243042] bg-[#0F151D] text-xs font-semibold text-slate-200">
            First-Law Enthalpy Balance Sheet
          </div>
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-[#243042] text-[11px] text-slate-400 bg-[#0D131A]">
                <th className="px-3.5 py-2 font-medium">Stream / Reaction</th>
                <th className="px-3.5 py-2 font-medium">Side</th>
                <th className="px-3.5 py-2 font-medium text-right">Power (MW)</th>
                <th className="px-3.5 py-2 font-medium text-right">Share (%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E293B] font-mono tabular-nums">
              {[
                ['S + O₂ → SO₂ (Furnace R-101)', 'IN', pv.combustionHeatMw],
                ['2SO₂ + O₂ ⇌ 2SO₃ (Converter R-201)', 'IN', pv.conversionHeatMw],
                ['SO₃ + H₂O → H₂SO₄ (IPAT / FAT)', 'IN', pv.absorptionHeatMw],
                ['Electrical Power Gross (GEN-101)', 'OUT', pv.generatorPowerMw],
                ['Condenser CW Rejection (CN-101)', 'OUT', pv.condenserHeatMw],
                ['Acid Cooler Rejection (E-301/302)', 'OUT', pv.absorptionHeatMw],
                ['Stack Tail Gas Sensible Loss', 'OUT', pv.stackHeatLossMw],
                ['Refractory & Shell Radiation Loss', 'OUT', pv.radiationLossMw],
              ].map(([name, side, val]) => {
                const share = pv.totalChemicalInputMw > 0.5 ? (Number(val) / pv.totalChemicalInputMw) * 100 : 0;
                return (
                  <tr key={String(name)}>
                    <td className="px-3.5 py-2 font-sans text-slate-200">{name}</td>
                    <td className={`px-3.5 py-2 text-[11px] ${side === 'IN' ? 'text-orange-300' : 'text-sky-300'}`}>
                      {side}
                    </td>
                    <td className="px-3.5 py-2 text-right text-slate-100">{fmt(Number(val), 2)}</td>
                    <td className="px-3.5 py-2 text-right text-slate-400">{fmt(share, 1)}%</td>
                  </tr>
                );
              })}
              <tr className="bg-[#0F151D] font-semibold">
                <td className="px-3.5 py-2 font-sans text-slate-200">Dynamic Thermal Storage / Residual</td>
                <td className="px-3.5 py-2 text-slate-400">Δ</td>
                <td className="px-3.5 py-2 text-right text-amber-300">{fmt(residual, 2)}</td>
                <td className="px-3.5 py-2 text-right text-slate-400">
                  {pv.totalChemicalInputMw > 1 ? fmt((residual / pv.totalChemicalInputMw) * 100, 1) : '0.0'}%
                </td>
              </tr>
            </tbody>
          </table>
          <div className="px-4 py-2 border-t border-[#243042] text-[11px] font-mono tabular-nums text-slate-400 flex flex-wrap justify-between gap-2 bg-[#0D131A]">
            <span>Steam h₁ = {fmt(hSteam, 0)} kJ/kg</span>
            <span>BFW h_f = {fmt(hBfw, 0)} kJ/kg</span>
            <span>Δh_boiler = {fmt(hSteam - hBfw, 0)} kJ/kg</span>
          </div>
        </div>

        {/* Thermal Duties Bar Chart */}
        <div className="xl:col-span-6 bg-[#131A24] border border-[#243042] rounded p-4 flex flex-col">
          <div className="text-xs font-semibold text-slate-200 mb-3">
            Major Equipment Thermal &amp; Electrical Duties (MW)
          </div>
          <div className="flex-1 min-h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 8, right: 12, left: -12, bottom: 20 }}>
                <CartesianGrid stroke="#1E293B" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 10 }} angle={-20} textAnchor="end" interval={0} />
                <YAxis tick={{ fill: '#94A3B8', fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B0F14',
                    border: '1px solid #334155',
                    fontSize: '11px',
                    fontFamily: 'IBM Plex Mono, monospace',
                  }}
                />
                <Bar dataKey="mw" name="Duty (MW)" fill="#38BDF8" radius={[2, 2, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Documented Mathematical Models & Assumptions (Validated vs Educational Separation) */}
      <div className="bg-[#131A24] border border-[#243042] rounded overflow-hidden">
        <div className="px-4 py-2.5 border-b border-[#243042] bg-[#0F151D] flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-slate-200">
            Engineering Model Documentation &amp; Mathematical Assumptions
          </span>
          <span className="text-slate-400">
            Explicit separation between validated correlations and simplified real-time dynamic models
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-[#243042] text-[11px] text-slate-400 bg-[#0D131A]">
                <th className="px-4 py-2 font-medium">Process Unit</th>
                <th className="px-4 py-2 font-medium">Classification</th>
                <th className="px-4 py-2 font-medium">Governing Equation</th>
                <th className="px-4 py-2 font-medium">Key Assumptions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E293B]">
              {MODEL_DOCUMENTATION.map((doc) => (
                <tr key={doc.section} className="align-top hover:bg-[#17202D]">
                  <td className="px-4 py-2.5 font-medium text-slate-100 whitespace-nowrap">{doc.section}</td>
                  <td
                    className={`px-4 py-2.5 font-mono text-[11px] whitespace-nowrap ${
                      doc.classification === 'Validated Engineering'
                        ? 'text-emerald-400'
                        : 'text-amber-300'
                    }`}
                  >
                    {doc.classification}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-sky-300 min-w-[260px]">
                    {doc.equation}
                  </td>
                  <td className="px-4 py-2.5 text-slate-300 leading-relaxed min-w-[280px]">
                    {doc.assumptions}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
