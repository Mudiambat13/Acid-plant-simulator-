import React from 'react';
import { ProcessVariables } from '../../types/simulation';
import { fmt } from '../../utils/format';

interface EnergySankeySVGProps {
  pv: ProcessVariables;
}

/**
 * Dynamic First-Law Enthalpy / Energy Flow Diagram (MW)
 * Scales node heights & ribbon widths directly from simulated plant flows.
 */
export const EnergySankeySVG: React.FC<EnergySankeySVGProps> = ({ pv }) => {
  const totalIn = Math.max(1, pv.totalChemicalInputMw);
  const scale = 210 / Math.max(totalIn, 125);

  const hComb = Math.max(10, pv.combustionHeatMw * scale);
  const hConv = Math.max(8, pv.conversionHeatMw * scale);
  const hAbs = Math.max(8, pv.absorptionHeatMw * scale);

  const hSteam = Math.max(12, pv.steamHeatRecoveryMw * scale);
  const hAbsRej = Math.max(10, pv.absorptionHeatMw * scale);
  const hLosses = Math.max(6, (pv.stackHeatLossMw + pv.radiationLossMw) * scale);

  const hElec = Math.max(6, pv.generatorPowerMw * scale);
  const hCond = Math.max(8, Math.max(0, pv.steamHeatRecoveryMw - pv.generatorPowerMw) * scale);

  const yComb = 36;
  const yConv = yComb + hComb + 8;
  const yAbs = yConv + hConv + 8;

  const yPool = 40;
  const hPool = hComb + hConv + hAbs;

  const ySteam = 36;
  const yAbsOut = ySteam + hSteam + 14;
  const yLossOut = yAbsOut + hAbsRej + 12;

  const yElec = 36;
  const yCond = yElec + hElec + 12;

  const ribbon = (
    x1: number,
    y1: number,
    h1: number,
    x2: number,
    y2: number,
    h2: number
  ) => {
    const mx = (x1 + x2) / 2;
    return `M ${x1},${y1} C ${mx},${y1} ${mx},${y2} ${x2},${y2} L ${x2},${y2 + h2} C ${mx},${y2 + h2} ${mx},${y1 + h1} ${x1},${y1 + h1} Z`;
  };

  return (
    <div className="bg-[#0E141B] border border-[#243042] rounded overflow-hidden">
      <div className="px-4 py-2 border-b border-[#243042] bg-[#111821] flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-200">Live First-Law Energy Flow Sankey (MW)</span>
        <span className="font-mono tabular-nums text-slate-400">
          Total Chemical Release: {fmt(pv.totalChemicalInputMw, 1)} MWth
        </span>
      </div>
      <div className="w-full overflow-x-auto p-3">
        <svg viewBox="0 0 920 310" className="w-full min-w-[700px] h-auto block select-none">
          {/* Column headers */}
          <text x={20} y={18} fontSize="9.5" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">CHEMICAL REACTIONS</text>
          <text x={280} y={18} fontSize="9.5" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">PLANT HEAT POOL</text>
          <text x={520} y={18} fontSize="9.5" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">HEAT ALLOCATION</text>
          <text x={760} y={18} fontSize="9.5" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">FINAL OUTPUTS</text>

          {/* Ribbons: Reactions -> Pool */}
          <path d={ribbon(172, yComb, hComb, 286, yPool, hComb)} fill="#F97316" fillOpacity={0.28} />
          <path d={ribbon(172, yConv, hConv, 286, yPool + hComb, hConv)} fill="#F59E0B" fillOpacity={0.28} />
          <path d={ribbon(172, yAbs, hAbs, 286, yPool + hComb + hConv, hAbs)} fill="#DB2777" fillOpacity={0.28} />

          {/* Ribbons: Pool -> Steam / Acid Coolers / Losses */}
          <path d={ribbon(368, yPool, Math.min(hPool, hSteam), 516, ySteam, hSteam)} fill="#38BDF8" fillOpacity={0.3} />
          <path d={ribbon(368, yPool + hSteam * 0.72, hAbsRej * 0.85, 516, yAbsOut, hAbsRej)} fill="#DB2777" fillOpacity={0.28} />
          <path d={ribbon(368, yPool + hPool - hLosses, hLosses, 516, yLossOut, hLosses)} fill="#64748B" fillOpacity={0.35} />

          {/* Ribbons: Steam -> Power / Condenser */}
          <path d={ribbon(616, ySteam, hElec, 754, yElec, hElec)} fill="#10B981" fillOpacity={0.38} />
          <path d={ribbon(616, ySteam + hElec, Math.max(4, hSteam - hElec), 754, yCond, hCond)} fill="#3B82F6" fillOpacity={0.3} />

          {/* Left nodes: Reactions */}
          <rect x={20} y={yComb} width={152} height={hComb} rx={2} fill="#EA580C" fillOpacity={0.7} />
          <text x={28} y={yComb + Math.min(20, hComb / 2 + 4)} fontSize="9" fontWeight="600" fill="#FFF" fontFamily="IBM Plex Mono, monospace">
            S→SO₂ · {fmt(pv.combustionHeatMw, 1)} MW
          </text>

          <rect x={20} y={yConv} width={152} height={hConv} rx={2} fill="#D97706" fillOpacity={0.75} />
          <text x={28} y={yConv + hConv / 2 + 3} fontSize="8.5" fontWeight="600" fill="#FFF" fontFamily="IBM Plex Mono, monospace">
            SO₂→SO₃ · {fmt(pv.conversionHeatMw, 1)} MW
          </text>

          <rect x={20} y={yAbs} width={152} height={hAbs} rx={2} fill="#BE185D" fillOpacity={0.75} />
          <text x={28} y={yAbs + hAbs / 2 + 3} fontSize="8.5" fontWeight="600" fill="#FFF" fontFamily="IBM Plex Mono, monospace">
            SO₃→H₂SO₄ · {fmt(pv.absorptionHeatMw, 1)} MW
          </text>

          {/* Middle node: Total Heat Pool */}
          <rect x={286} y={yPool} width={82} height={hPool} rx={2} fill="#1E293B" stroke="#475569" strokeWidth={1.2} />
          <text x={327} y={yPool + hPool / 2 - 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#F8FAFC" fontFamily="IBM Plex Mono, monospace">
            {fmt(pv.totalChemicalInputMw, 1)}
          </text>
          <text x={327} y={yPool + hPool / 2 + 10} textAnchor="middle" fontSize="8" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">
            MWth
          </text>

          {/* Stage 3 nodes */}
          <rect x={516} y={ySteam} width={100} height={hSteam} rx={2} fill="#0284C7" fillOpacity={0.75} />
          <text x={524} y={ySteam + 18} fontSize="9" fontWeight="700" fill="#FFF" fontFamily="IBM Plex Mono, monospace">HP Steam</text>
          <text x={524} y={ySteam + 31} fontSize="8.5" fill="#E0F2FE" fontFamily="IBM Plex Mono, monospace">{fmt(pv.steamHeatRecoveryMw, 1)} MW</text>
          <text x={524} y={ySteam + 43} fontSize="7.5" fill="#BAE6FD" fontFamily="IBM Plex Mono, monospace">({fmt(pv.energyRecoveryPct, 1)}%)</text>

          <rect x={516} y={yAbsOut} width={100} height={hAbsRej} rx={2} fill="#9D174D" fillOpacity={0.75} />
          <text x={524} y={yAbsOut + hAbsRej / 2 + 3} fontSize="8" fontWeight="600" fill="#FCE7F3" fontFamily="IBM Plex Mono, monospace">
            Acid Cool · {fmt(pv.absorptionHeatMw, 1)}
          </text>

          <rect x={516} y={yLossOut} width={100} height={hLosses} rx={2} fill="#334155" />
          <text x={624} y={yLossOut + hLosses / 2 + 3} fontSize="8" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">
            Stack &amp; Shell Losses · {fmt(pv.stackHeatLossMw + pv.radiationLossMw, 1)} MW
          </text>

          {/* Stage 4 nodes: Electric + Condenser */}
          <rect x={754} y={yElec} width={144} height={hElec} rx={2} fill="#059669" fillOpacity={0.85} />
          <text x={762} y={yElec + Math.min(18, hElec / 2 + 3)} fontSize="9" fontWeight="700" fill="#ECFDF5" fontFamily="IBM Plex Mono, monospace">
            Gross {fmt(pv.generatorPowerMw, 2)} MWe
          </text>
          {hElec > 32 && (
            <text x={762} y={yElec + 32} fontSize="7.5" fill="#A7F3D0" fontFamily="IBM Plex Mono, monospace">
              Net {fmt(pv.netExportMw, 1)} · Aux {fmt(pv.auxPowerMw, 1)}
            </text>
          )}

          <rect x={754} y={yCond} width={144} height={hCond} rx={2} fill="#1D4ED8" fillOpacity={0.7} />
          <text x={762} y={yCond + 18} fontSize="8.5" fontWeight="600" fill="#DBEAFE" fontFamily="IBM Plex Mono, monospace">
            Condenser CW
          </text>
          <text x={762} y={yCond + 31} fontSize="8.5" fill="#BFDBFE" fontFamily="IBM Plex Mono, monospace">
            {fmt(pv.condenserHeatMw, 1)} MWth
          </text>
        </svg>
      </div>
    </div>
  );
};
