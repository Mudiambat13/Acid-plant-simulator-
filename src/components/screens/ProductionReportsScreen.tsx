import React, { useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { useSim } from '../../simulation/store';
import { exportOperationalReportCSV, exportOperationalReportPDF } from '../../utils/exportReports';
import { fmt, fmtSimClock, fmtTimestampNow } from '../../utils/format';

export const ProductionReportsScreen: React.FC = () => {
  const { state } = useSim();
  const { pv, equipment, alarms } = state;
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const handleExportPdf = () => {
    exportOperationalReportPDF(state);
    setExportNotice(`PDF report downloaded (${fmtTimestampNow().slice(11)})`);
    window.setTimeout(() => setExportNotice(null), 4000);
  };

  const handleExportCsv = () => {
    exportOperationalReportCSV(state);
    setExportNotice(`CSV report downloaded (${fmtTimestampNow().slice(11)})`);
    window.setTimeout(() => setExportNotice(null), 4000);
  };

  const eqList = Object.values(equipment);
  const runningCount = eqList.filter((e) => e.status === 'RUNNING').length;
  const faultedCount = eqList.filter((e) => e.status === 'FAULTED' || e.status === 'TRIPPED').length;

  return (
    <div className="space-y-4">
      {/* Header Export Bar */}
      <div className="bg-[#131A24] border border-[#243042] rounded p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">
            Operational Production &amp; Efficiency Report
          </h2>
          <p className="text-xs text-slate-400 mt-0.5 font-mono tabular-nums">
            Sim Elapsed T+{fmtSimClock(state.simTimeSec)} · Mode {state.operatingMode} · Sequence {state.sequenceMode}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {exportNotice && (
            <span className="text-xs text-emerald-400 font-mono mr-2">{exportNotice}</span>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#192230] text-slate-100 border border-[#334155] rounded hover:bg-[#243042] whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-sky-600 text-white rounded hover:bg-sky-500 whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Export PDF</span>
            <Download className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Report Grid: Production + Steam Balance + Mass Balance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Production Statistics */}
        <div className="bg-[#131A24] border border-[#243042] rounded overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#243042] bg-[#0F151D] text-xs font-semibold text-slate-200">
            1. Sulfuric Acid Production
          </div>
          <div className="divide-y divide-[#1E293B] text-xs">
            {[
              ['Current Production Rate', `${fmt(pv.acidProdTpd, 1)} t/day`],
              ['Hourly Output (98.5%)', `${fmt(pv.acidProdTph, 2)} t/h`],
              ['Daily Accumulated H₂SO₄', `${fmt(pv.dailyAcidProdTonnes, 1)} t`],
              ['Cumulative Total H₂SO₄', `${fmt(pv.totalAcidProdTonnes, 0)} t`],
              ['Product Concentration', `${fmt(pv.acidConcPct, 2)} wt%`],
              ['Overall SO₂ Conversion', `${fmt(pv.overallConvPct, 2)} %`],
              ['SO₃ Absorption Efficiency', `${fmt(pv.absorptionEffPct, 2)} %`],
              ['Stack SO₂ Emission', `${fmt(pv.stackSo2Ppm, 0)} ppmv`],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between px-4 py-2">
                <span className="text-slate-400">{k}</span>
                <span className="font-mono tabular-nums text-slate-100 font-medium">{v}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Sulfur & Material Balance */}
        <div className="bg-[#131A24] border border-[#243042] rounded overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#243042] bg-[#0F151D] text-xs font-semibold text-slate-200">
            2. Sulfur &amp; Steam Balance
          </div>
          <div className="divide-y divide-[#1E293B] text-xs">
            {[
              ['Sulfur Feed Rate (FT-101)', `${fmt(pv.sulfurFlowTph, 2)} t/h`],
              ['Sulfur Daily Equivalent', `${fmt(pv.sulfurConsTpd, 1)} t/day`],
              ['Daily Sulfur Consumed', `${fmt(pv.dailySulfurTonnes, 1)} t`],
              ['Sulfur / Acid Mass Ratio', `${pv.acidProdTph > 1 ? fmt(pv.sulfurFlowTph / pv.acidProdTph, 3) : '—'} t/t`],
              ['Dry Air Flow (FT-201)', `${fmt(pv.airFlowKnm3h, 1)} kNm³/h`],
              ['Dilution Water Added', `${fmt(pv.dilutionWaterTph, 2)} t/h`],
              ['Main Steam Gen (FT-301)', `${fmt(pv.steamFlowTph, 1)} t/h`],
              ['Specific Steam Ratio', `${fmt(pv.specificSteamTPerT, 2)} t/t acid`],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between px-4 py-2">
                <span className="text-slate-400">{k}</span>
                <span className="font-mono tabular-nums text-slate-100 font-medium">{v}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Power & Availability */}
        <div className="bg-[#131A24] border border-[#243042] rounded overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#243042] bg-[#0F151D] text-xs font-semibold text-slate-200">
            3. Energy &amp; Availability
          </div>
          <div className="divide-y divide-[#1E293B] text-xs">
            {[
              ['Gross Power Output', `${fmt(pv.generatorPowerMw, 2)} MWe`],
              ['Plant Aux Consumption', `${fmt(pv.auxPowerMw, 2)} MWe`],
              ['Net Plant Export', `${fmt(pv.netExportMw, 2)} MWe`],
              ['Substation Load (WT-601)', `${fmt(pv.substationLoadMw, 2)} MWe`],
              ['Utility Grid Exchange', `${pv.externalGridExchangeMw >= 0 ? '+' : ''}${fmt(pv.externalGridExchangeMw, 2)} MWe`],
              ['Daily Gen / Delivered', `${fmt(pv.dailyEnergyMwh, 1)} / ${fmt(pv.substationDailyMwh, 1)} MWh`],
              ['Total Electricity Generated', `${fmt(pv.energyGeneratedMwh, 0)} MWh`],
              ['Specific Electrical Yield', `${fmt(pv.specificEnergyKwhPerT, 1)} kWh/t`],
              ['Combined Thermal Efficiency', `${fmt(pv.combinedThermalEffPct, 1)} %`],
              ['Operational Availability', `${fmt(pv.plantAvailabilityPct, 1)} %`],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between px-4 py-2">
                <span className="text-slate-400">{k}</span>
                <span className="font-mono tabular-nums text-slate-100 font-medium">{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Equipment Availability Table */}
      <div className="bg-[#131A24] border border-[#243042] rounded overflow-hidden">
        <div className="px-4 py-2.5 border-b border-[#243042] bg-[#0F151D] flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-200">4. Equipment Availability &amp; Runtime Log</span>
          <span className="font-mono tabular-nums text-slate-400">
            {runningCount} running · {faultedCount} faulted/tripped · {eqList.length} total assets
          </span>
        </div>
        <div className="overflow-x-auto max-h-72 overflow-y-auto">
          <table className="w-full text-xs text-left">
            <thead className="sticky top-0 bg-[#0F151D]">
              <tr className="border-b border-[#243042] text-[11px] text-slate-400">
                <th className="px-3.5 py-2 font-medium">Tag</th>
                <th className="px-3.5 py-2 font-medium">Equipment</th>
                <th className="px-3.5 py-2 font-medium">Section</th>
                <th className="px-3.5 py-2 font-medium">Status</th>
                <th className="px-3.5 py-2 font-medium text-right">Health</th>
                <th className="px-3.5 py-2 font-medium text-right">Run Hours</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E293B]">
              {eqList.map((eq) => (
                <tr key={eq.id} className="hover:bg-[#17202D]">
                  <td className="px-3.5 py-1.5 font-mono font-semibold text-sky-300">{eq.tag}</td>
                  <td className="px-3.5 py-1.5 text-slate-200">{eq.name}</td>
                  <td className="px-3.5 py-1.5 text-slate-400">{eq.section}</td>
                  <td
                    className={`px-3.5 py-1.5 font-mono text-[11px] font-semibold ${
                      eq.status === 'RUNNING'
                        ? 'text-emerald-400'
                        : eq.status === 'FAULTED' || eq.status === 'TRIPPED'
                        ? 'text-rose-400'
                        : eq.status === 'STANDBY'
                        ? 'text-sky-300'
                        : 'text-slate-400'
                    }`}
                  >
                    {eq.status}
                  </td>
                  <td className="px-3.5 py-1.5 font-mono tabular-nums text-right text-slate-200">
                    {fmt(eq.health, 0)}%
                  </td>
                  <td className="px-3.5 py-1.5 font-mono tabular-nums text-right text-slate-300">
                    {fmt(eq.runHours, 1)} h
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Session Alarm Snapshot */}
      <div className="bg-[#131A24] border border-[#243042] rounded overflow-hidden">
        <div className="px-4 py-2.5 border-b border-[#243042] bg-[#0F151D] flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-200">5. Recent Alarm History Included in Export</span>
          <span className="font-mono tabular-nums text-slate-400">{alarms.length} events</span>
        </div>
        {alarms.length === 0 ? (
          <div className="px-4 py-6 text-center text-xs text-slate-500">
            Zero alarms recorded during this shift.
          </div>
        ) : (
          <div className="divide-y divide-[#1E293B] text-xs max-h-52 overflow-y-auto">
            {alarms.slice(0, 15).map((a) => (
              <div key={a.id} className="px-4 py-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-mono">
                  <span className="text-slate-500 text-[11px]">{a.timestamp.slice(11)}</span>
                  <span
                    className={`font-semibold text-[11px] ${
                      a.priority === 'CRITICAL'
                        ? 'text-rose-400'
                        : a.priority === 'HIGH'
                        ? 'text-orange-400'
                        : 'text-amber-300'
                    }`}
                  >
                    {a.priority}
                  </span>
                  <span className="text-slate-100">{a.tag}</span>
                  <span className="font-sans text-slate-300">{a.message}</span>
                </div>
                <span className="font-mono tabular-nums text-slate-400 text-[11px]">
                  {a.valueText} · {a.active ? 'ACTIVE' : 'CLEARED'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
