import React from 'react';
import { AlertTriangle, ExternalLink, Power, RotateCcw, Sliders, X } from 'lucide-react';
import { useSim } from '../../simulation/store';
import { fmt } from '../../utils/format';

export const EquipmentFaceplate: React.FC = () => {
  const {
    state,
    selectedEquipmentId,
    setSelectedEquipmentId,
    setEquipmentStatus,
    setValvePosition,
    resetEquipmentFault,
    toggleFault,
    setActiveScreen,
  } = useSim();

  if (!selectedEquipmentId) return null;
  const eq = state.equipment[selectedEquipmentId];
  if (!eq) return null;

  const pid = eq.pidId ? state.pids[eq.pidId] : undefined;
  const relatedFault = state.faults.find((f) => f.targetTag === eq.id);
  const { pv } = state;

  // Build contextual live telemetry rows per equipment
  const liveRows: Array<[string, string]> = [];
  if (eq.id === 'TK-101') {
    liveRows.push(['Tank Level (LT-101)', `${fmt(pv.sulfurTankLevel, 1)} %`]);
    liveRows.push(['Liquid Temp (TT-100)', `${fmt(pv.sulfurTankTemp, 1)} °C`]);
    liveRows.push(['Viscosity', `${fmt(pv.sulfurViscosityCp, 1)} cP`]);
  } else if (eq.id === 'TK-102') {
    liveRows.push(['Melter Temp (TT-102)', `${fmt(pv.sulfurMeltTemp, 1)} °C`]);
    liveRows.push(['Supply Refill Rate', `${fmt(pv.sulfurFeedSupplyTph, 1)} t/h`]);
  } else if (eq.id === 'FL-101') {
    liveRows.push(['Differential Pressure', `${fmt(pv.sulfurFilterDp, 1)} kPa`]);
    liveRows.push(['Through Flow (FT-101)', `${fmt(pv.sulfurFlowTph, 2)} t/h`]);
  } else if (eq.id === 'P-101A' || eq.id === 'P-101B' || eq.id === 'FV-101') {
    liveRows.push(['Sulfur Flow (FT-101)', `${fmt(pv.sulfurFlowTph, 2)} t/h`]);
    liveRows.push(['Equivalent Rate', `${fmt(pv.sulfurConsTpd, 0)} t/day`]);
    liveRows.push(['Sulfur Temp (TT-100)', `${fmt(pv.sulfurTankTemp, 1)} °C`]);
  } else if (eq.id === 'BL-101' || eq.id === 'FV-201' || eq.id === 'FL-201') {
    liveRows.push(['Air Flow (FT-201)', `${fmt(pv.airFlowKnm3h, 1)} kNm³/h`]);
    liveRows.push(['Filter ΔP', `${fmt(pv.airFilterDp, 2)} kPa`]);
    liveRows.push(['Discharge Pressure', `${fmt(pv.furnacePressureKpa, 1)} kPa(g)`]);
  } else if (eq.id === 'E-100') {
    liveRows.push(['Inlet Air Temp', `${fmt(pv.airInletTemp, 1)} °C`]);
    liveRows.push(['Preheated Air Out', `${fmt(pv.airPreheaterTemp, 1)} °C`]);
  } else if (eq.id === 'R-101') {
    liveRows.push(['Outlet Temp (TT-101)', `${fmt(pv.furnaceTemp, 1)} °C`]);
    liveRows.push(['Pressure (PT-101)', `${fmt(pv.furnacePressureKpa, 1)} kPa(g)`]);
    liveRows.push(['SO₂ Outlet (AT-101)', `${fmt(pv.so2ConcPct, 2)} % vol`]);
    liveRows.push(['O₂ Outlet', `${fmt(pv.o2FurnaceOutPct, 2)} % vol`]);
    liveRows.push(['Combustion Duty', `${fmt(pv.combustionHeatMw, 1)} MWth`]);
  } else if (eq.id === 'E-101') {
    liveRows.push(['Gas Inlet Temp', `${fmt(pv.whbGasInTemp, 1)} °C`]);
    liveRows.push(['Gas Outlet (TT-201)', `${fmt(pv.whbGasOutTemp, 1)} °C`]);
    liveRows.push(['WHB Thermal Duty', `${fmt(pv.whbHeatMw, 1)} MWth`]);
  } else if (eq.id === 'V-201') {
    liveRows.push(['Drum Level (LT-201)', `${fmt(pv.steamDrumLevelPct, 1)} %`]);
    liveRows.push(['Drum Pressure (PT-201)', `${fmt(pv.steamDrumPressureBar, 2)} bar(g)`]);
    liveRows.push(['Saturation Temp', `${fmt(pv.steamDrumTempC, 1)} °C`]);
    liveRows.push(['Steam Gen (FT-301)', `${fmt(pv.steamFlowTph, 1)} t/h`]);
  } else if (eq.id === 'E-102') {
    liveRows.push(['Steam Outlet (TT-202)', `${fmt(pv.mainSteamTempC, 1)} °C`]);
    liveRows.push(['Main Pressure (PT-301)', `${fmt(pv.mainSteamPressureBar, 2)} bar(g)`]);
    liveRows.push(['Superheater Duty', `${fmt(pv.superheaterHeatMw, 1)} MWth`]);
  } else if (eq.id === 'E-103') {
    liveRows.push(['BFW Inlet Temp', `${fmt(pv.bfwTempC, 1)} °C`]);
    liveRows.push(['BFW Flow (FT-302)', `${fmt(pv.bfwFlowTph, 1)} t/h`]);
    liveRows.push(['Economizer Duty', `${fmt(pv.economizerHeatMw, 1)} MWth`]);
  } else if (eq.id === 'P-201A' || eq.id === 'P-201B' || eq.id === 'LV-201') {
    liveRows.push(['BFW Flow (FT-302)', `${fmt(pv.bfwFlowTph, 1)} t/h`]);
    liveRows.push(['Drum Level (LT-201)', `${fmt(pv.steamDrumLevelPct, 1)} %`]);
  } else if (eq.id === 'R-201' || eq.id === 'E-201' || eq.id === 'E-202') {
    liveRows.push(['Bed 1 Out (TT-301)', `${fmt(pv.bed1OutTemp, 1)} °C`]);
    liveRows.push(['Bed 4 Out (TT-304)', `${fmt(pv.bed4OutTemp, 1)} °C`]);
    liveRows.push(['Overall Conversion', `${fmt(pv.overallConvPct, 2)} %`]);
    liveRows.push(['SO₃ Conc (AT-201)', `${fmt(pv.so3ConcPct, 2)} % vol`]);
    liveRows.push(['Pressure Drop', `${fmt(pv.converterDpKpa, 1)} kPa`]);
    liveRows.push(['Catalyst Activity', `${fmt(pv.catalystActivityPct, 1)} %`]);
  } else if (eq.id === 'T-301' || eq.id === 'T-302' || eq.id === 'P-301A' || eq.id === 'P-301B' || eq.id === 'P-302A' || eq.id === 'E-301' || eq.id === 'E-302' || eq.id === 'FV-401' || eq.id === 'FV-402') {
    liveRows.push(['IPAT Flow (FT-401)', `${fmt(pv.ipatAcidFlowM3h, 0)} m³/h`]);
    liveRows.push(['FAT Flow', `${fmt(pv.fatAcidFlowM3h, 0)} m³/h`]);
    liveRows.push(['Acid Conc (AT-301)', `${fmt(pv.acidConcPct, 2)} wt%`]);
    liveRows.push(['IPAT Out Temp', `${fmt(pv.ipatAcidOutTemp, 1)} °C`]);
    liveRows.push(['Absorption Efficiency', `${fmt(pv.absorptionEffPct, 2)} %`]);
  } else if (eq.id === 'TK-301' || eq.id === 'TK-302' || eq.id === 'TK-303' || eq.id === 'TK-304') {
    const lvl =
      eq.id === 'TK-301'
        ? pv.acidTank1LevelPct
        : eq.id === 'TK-302'
        ? pv.acidTank2LevelPct
        : eq.id === 'TK-303'
        ? pv.acidTank3LevelPct
        : pv.acidTank4LevelPct;
    liveRows.push([`${eq.tag} Level`, `${fmt(lvl, 1)} % (${fmt((lvl / 100) * 3000, 0)} t)`]);
    liveRows.push(['Farm Average (LT-301)', `${fmt(pv.acidTankLevelPct, 1)} %`]);
    liveRows.push(['Acid Conc (AT-301)', `${fmt(pv.acidConcPct, 2)} wt%`]);
    liveRows.push(['Tank Temp', `${fmt(pv.acidTankTempC, 1)} °C`]);
  } else if (eq.id === 'P-401A') {
    liveRows.push(['3-Bay Truck Dispatch', `${fmt(pv.acidLoadingFlowTph, 1)} t/h`]);
    liveRows.push(['Bay 1 / Bay 2 / Bay 3', `${fmt(pv.bay1LoadingFlowTph, 1)} / ${fmt(pv.bay2LoadingFlowTph, 1)} / ${fmt(pv.bay3LoadingFlowTph, 1)} t/h`]);
    liveRows.push(['Farm Average (LT-301)', `${fmt(pv.acidTankLevelPct, 1)} %`]);
  } else if (eq.id === 'XV-401' || eq.id === 'XV-402' || eq.id === 'XV-403') {
    const bayFlow =
      eq.id === 'XV-401'
        ? pv.bay1LoadingFlowTph
        : eq.id === 'XV-402'
        ? pv.bay2LoadingFlowTph
        : pv.bay3LoadingFlowTph;
    const bayLabel = eq.id === 'XV-401' ? 'Bay 1' : eq.id === 'XV-402' ? 'Bay 2' : 'Bay 3';
    liveRows.push([`${bayLabel} Truck Flow`, `${fmt(bayFlow, 1)} t/h`]);
    liveRows.push(['Total 3-Bay Dispatch', `${fmt(pv.acidLoadingFlowTph, 1)} t/h`]);
    liveRows.push(['Farm Average (LT-301)', `${fmt(pv.acidTankLevelPct, 1)} %`]);
    liveRows.push(['Transfer Pump (P-401A)', state.equipment['P-401A']?.status ?? 'STOPPED']);
  } else if (eq.id === 'ST-101' || eq.id === 'TV-101') {
    liveRows.push(['Rotor Speed (ST-501)', `${fmt(pv.turbineSpeedRpm, 1)} RPM`]);
    liveRows.push(['Isentropic Efficiency', `${fmt(pv.turbineEffPct, 1)} %`]);
    liveRows.push(['Vibration (VT-501)', `${fmt(pv.turbineVibrationMmS, 2)} mm/s`]);
    liveRows.push(['Steam Flow (FT-301)', `${fmt(pv.steamFlowTph, 1)} t/h`]);
  } else if (eq.id === 'GEN-101') {
    liveRows.push(['Active Power (WT-501)', `${fmt(pv.generatorPowerMw, 2)} MW`]);
    liveRows.push(['Frequency', `${fmt(pv.generatorFreqHz, 2)} Hz`]);
    liveRows.push(['Terminal Voltage', `${fmt(pv.generatorVoltageKv, 2)} kV`]);
    liveRows.push(['Cumulative Output', `${fmt(pv.energyGeneratedMwh, 1)} MWh`]);
  } else if (eq.id === 'CN-101' || eq.id === 'CW-101A' || eq.id === 'CW-101B') {
    liveRows.push(['Condenser P (PT-501)', `${fmt(pv.condenserPressureBar, 3)} bar(a)`]);
    liveRows.push(['CW Flow (FT-502)', `${fmt(pv.cwFlowM3h, 0)} m³/h`]);
    liveRows.push(['CW In / Out Temp', `${fmt(pv.cwInletTempC, 1)} / ${fmt(pv.cwOutletTempC, 1)} °C`]);
    liveRows.push(['Heat Rejected', `${fmt(pv.condenserHeatMw, 1)} MWth`]);
  } else if (eq.id === 'V-501') {
    liveRows.push(['Deaerator Temp', `${fmt(pv.deaeratorTempC, 1)} °C`]);
    liveRows.push(['Pressure', `${fmt(pv.deaeratorPressureBar, 2)} bar(a)`]);
    liveRows.push(['Tank Level', `${fmt(pv.deaeratorLevelPct, 1)} %`]);
  } else if (eq.id === 'TR-101' || eq.id === 'TR-102' || eq.id === 'CB-101' || eq.id === 'CB-102') {
    liveRows.push(['Gross Output', `${fmt(pv.generatorPowerMw, 2)} MW`]);
    liveRows.push(['Aux Consumption', `${fmt(pv.auxPowerMw, 2)} MW`]);
    liveRows.push(['Net Grid Export', `${fmt(pv.netExportMw, 2)} MW`]);
    liveRows.push(['TR-101 / TR-102 Load', `${fmt(pv.tr101LoadPct, 1)}% / ${fmt(pv.tr102LoadPct, 1)}% MVA`]);
    liveRows.push(['132 kV / 6.6 kV Bus', `${fmt(pv.gridVoltageKv, 1)} / ${fmt(pv.auxBusVoltageKv, 2)} kV`]);
  } else if (eq.id === 'CB-104' || eq.id === 'CB-105' || eq.id === 'CB-106') {
    const feederKw =
      eq.id === 'CB-104'
        ? pv.auxAcidPlantKw
        : eq.id === 'CB-105'
        ? pv.auxPowerIslandKw
        : pv.auxWtpAndUtilsKw;
    const feederAmp = pv.auxBusVoltageKv > 0.5 ? feederKw / (Math.sqrt(3) * pv.auxBusVoltageKv * 0.88) : 0;
    liveRows.push(['Feeder Load', `${fmt(feederKw, 0)} kW (${fmt(feederAmp, 0)} A)`]);
    liveRows.push(['6.6 kV Bus Voltage', `${fmt(pv.auxBusVoltageKv, 2)} kV`]);
    liveRows.push(['Total Plant Aux', `${fmt(pv.auxPowerMw, 2)} MW`]);
  } else if (eq.id === 'EDG-101') {
    liveRows.push(['Diesel Gen Output', `${fmt(pv.edgPowerKw, 0)} kW`]);
    liveRows.push(['6.6 kV Aux Bus', `${fmt(pv.auxBusVoltageKv, 2)} kV`]);
    liveRows.push(['Total Aux Demand', `${fmt(pv.auxPowerMw, 2)} MW`]);
  } else if (eq.id === 'TK-601') {
    liveRows.push(['Clarifier Level', `${fmt(pv.clarifierLevelPct, 1)} %`]);
    liveRows.push(['Raw Intake (FT-601)', `${fmt(pv.rawWaterFlowM3h, 1)} m³/h`]);
    liveRows.push(['CW Tower Makeup', `${fmt(pv.cwMakeupM3h, 1)} m³/h`]);
  } else if (eq.id === 'P-601A' || eq.id === 'RO-601' || eq.id === 'MB-601') {
    liveRows.push(['RO Feed P (PT-602)', `${fmt(pv.roFeedPressureBar, 1)} bar(g)`]);
    liveRows.push(['RO Permeate Flow', `${fmt(pv.roPermeateFlowM3h, 1)} m³/h`]);
    liveRows.push(['Brine Reject Flow', `${fmt(pv.roRejectFlowM3h, 1)} m³/h`]);
    liveRows.push(['DM Cond (AT-601)', `${fmt(pv.dmWaterConductivityUsCm, 2)} µS/cm`]);
  } else if (eq.id === 'TK-602' || eq.id === 'P-602A' || eq.id === 'P-602B') {
    liveRows.push(['DM Tank Level (LT-601)', `${fmt(pv.dmTankLevelPct, 1)} %`]);
    liveRows.push(['Total DM Supply', `${fmt(pv.dmSupplyTph, 1)} t/h`]);
    liveRows.push(['Acid Dilution (FT-403)', `${fmt(pv.dilutionWaterTph, 1)} t/h`]);
    liveRows.push(['Deaerator Makeup', `${fmt(Math.max(0, pv.dmSupplyTph - pv.dilutionWaterTph), 1)} t/h`]);
  } else if (eq.id === 'CT-501') {
    liveRows.push(['Basin Temp (TT-602)', `${fmt(pv.coolingTowerBasinTempC, 1)} °C`]);
    liveRows.push(['CW Return (TT-502)', `${fmt(pv.cwOutletTempC, 1)} °C`]);
    liveRows.push(['CW Makeup / Blowdown', `${fmt(pv.cwMakeupM3h, 1)} / ${fmt(pv.cwBlowdownM3h, 1)} m³/h`]);
    liveRows.push(['CW Circulation (FT-502)', `${fmt(pv.cwFlowM3h, 0)} m³/h`]);
  } else if (eq.id === 'CB-200') {
    liveRows.push(['Grid Mode', eq.status === 'RUNNING' ? 'Grid-Tied' : 'Islanded Microgrid']);
    liveRows.push(['Utility Exchange', `${pv.externalGridExchangeMw >= 0 ? '+' : ''}${fmt(pv.externalGridExchangeMw, 2)} MW`]);
    liveRows.push(['Substation Load (WT-601)', `${fmt(pv.substationLoadMw, 2)} MW`]);
    liveRows.push(['Bus Frequency', `${fmt(pv.generatorFreqHz, 2)} Hz`]);
  } else if (eq.id === 'TR-201') {
    liveRows.push(['Transformer Loading', `${fmt(pv.substationTr201LoadPct, 1)} % MVA`]);
    liveRows.push(['Top Oil Temp (TT-601)', `${fmt(pv.substationTr201OilTempC, 1)} °C`]);
    liveRows.push(['33 kV Bus (ET-601)', `${fmt(pv.substationBus33Kv, 2)} kV`]);
    liveRows.push(['33 kV Current (IT-601)', `${fmt(pv.substationCurrent33KvA, 0)} A`]);
  } else if (eq.id === 'TR-202') {
    liveRows.push(['Transformer Loading', `${fmt(pv.substationTr202LoadPct, 1)} % MVA`]);
    liveRows.push(['11 kV Bus Voltage', `${fmt(pv.substationBus11Kv, 2)} kV`]);
    liveRows.push(['11 kV Feeder Total', `${fmt(pv.substationTownGridMw + pv.substationLoadBankMw, 2)} MW`]);
  } else if (eq.id === 'CAP-201') {
    liveRows.push(['Substation Power Factor', `${fmt(pv.substationPowerFactor, 3)} cosφ`]);
    liveRows.push(['33 kV Bus Voltage', `${fmt(pv.substationBus33Kv, 2)} kV`]);
    liveRows.push(['33 kV Line Current', `${fmt(pv.substationCurrent33KvA, 0)} A`]);
  } else if (eq.id === 'CB-201' || eq.id === 'CB-202' || eq.id === 'CB-203' || eq.id === 'CB-204') {
    const feederMw =
      eq.id === 'CB-201'
        ? pv.substationPhosphateMw
        : eq.id === 'CB-202'
        ? pv.substationElectrolysisMw
        : eq.id === 'CB-203'
        ? pv.substationTownGridMw
        : pv.substationLoadBankMw;
    const feederBus = eq.id === 'CB-201' || eq.id === 'CB-202' ? `${fmt(pv.substationBus33Kv, 2)} kV` : `${fmt(pv.substationBus11Kv, 2)} kV`;
    liveRows.push(['Feeder Active Load', `${fmt(feederMw, 2)} MW`]);
    liveRows.push(['Bus Voltage', feederBus]);
    liveRows.push(['Total Substation Load', `${fmt(pv.substationLoadMw, 2)} MW`]);
    liveRows.push(['Daily Delivered', `${fmt(pv.substationDailyMwh, 1)} MWh`]);
  }

  const statusColor =
    eq.status === 'RUNNING'
      ? 'text-emerald-400'
      : eq.status === 'FAULTED' || eq.status === 'TRIPPED'
      ? 'text-rose-400'
      : eq.status === 'STANDBY'
      ? 'text-sky-300'
      : 'text-slate-400';

  return (
    <div className="fixed inset-y-0 right-0 z-40 w-80 sm:w-96 bg-[#111821] border-l border-[#2D3B4E] flex flex-col">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 px-4 py-3 border-b border-[#243042] bg-[#0D131A]">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="text-sky-300 font-semibold">{eq.tag}</span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className={`font-semibold ${statusColor}`}>{eq.status}</span>
          </div>
          <h2 className="text-sm font-semibold text-slate-100 mt-0.5 truncate">{eq.name}</h2>
          <p className="text-[11px] text-slate-400">{eq.section}</p>
        </div>
        <button
          type="button"
          onClick={() => setSelectedEquipmentId(null)}
          aria-label="Close equipment faceplate"
          className="p-1 text-slate-400 hover:text-white rounded hover:bg-[#1E293B]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {eq.faultReason && (
          <div className="p-3 bg-rose-950/50 border border-rose-500/40 rounded text-xs space-y-2">
            <div className="flex items-center gap-1.5 text-rose-300 font-semibold">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>Fault Condition</span>
            </div>
            <p className="text-rose-200/90">{eq.faultReason}</p>
            <button
              type="button"
              onClick={() => resetEquipmentFault(eq.id)}
              className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium bg-[#131A24] text-slate-100 border border-rose-500/40 rounded hover:bg-rose-900/40"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Clear Fault & Reset</span>
            </button>
          </div>
        )}

        {/* Operating Controls */}
        {eq.kind === 'valve' && eq.position !== undefined && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 font-medium">Valve Opening</span>
              <span className="font-mono tabular-nums text-sky-300 font-semibold">
                {fmt(eq.position, 1)} %
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={0.5}
              value={eq.position}
              onChange={(e) => setValvePosition(eq.id, Number(e.target.value))}
              className="w-full scada-slider"
            />
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setValvePosition(eq.id, 0)}
                className="py-1.5 text-[11px] font-medium bg-[#192230] hover:bg-[#223044] text-slate-200 border border-[#243042] rounded"
              >
                Close (0%)
              </button>
              <button
                type="button"
                onClick={() => setValvePosition(eq.id, 50)}
                className="py-1.5 text-[11px] font-medium bg-[#192230] hover:bg-[#223044] text-slate-200 border border-[#243042] rounded"
              >
                Mid (50%)
              </button>
              <button
                type="button"
                onClick={() => setValvePosition(eq.id, 100)}
                className="py-1.5 text-[11px] font-medium bg-[#192230] hover:bg-[#223044] text-slate-200 border border-[#243042] rounded"
              >
                Open (100%)
              </button>
            </div>
            {pid && (
              <p className="text-[11px] text-slate-400">
                Moving this valve switches <span className="font-mono text-slate-200">{pid.id}</span> to MANUAL mode.
              </p>
            )}
          </div>
        )}

        {eq.controllable && eq.kind !== 'valve' && (
          <div className="space-y-2">
            <div className="text-xs text-slate-400 font-medium">
              {eq.kind === 'breaker'
                ? 'Breaker Command'
                : eq.kind === 'capacitor'
                ? 'Capacitor Bank Command'
                : 'Equipment Command'}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={eq.status === 'RUNNING' || eq.status === 'FAULTED'}
                onClick={() => setEquipmentStatus(eq.id, 'RUNNING')}
                className="flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Power className="w-3.5 h-3.5" />
                <span>{eq.kind === 'breaker' ? 'Close' : eq.kind === 'capacitor' ? 'Connect' : 'Start'}</span>
              </button>
              <button
                type="button"
                disabled={eq.status === 'STOPPED' || eq.status === 'STANDBY' || eq.status === 'FAULTED'}
                onClick={() => setEquipmentStatus(eq.id, 'STOPPED')}
                className="flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded border border-slate-600 bg-[#192230] text-slate-200 hover:bg-[#243042] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span>{eq.kind === 'breaker' ? 'Open' : eq.kind === 'capacitor' ? 'Disconnect' : 'Stop'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Live Telemetry */}
        <div className="space-y-2">
          <div className="text-xs text-slate-400 font-medium">Live Measurements</div>
          <div className="border border-[#243042] rounded divide-y divide-[#1E293B] bg-[#0D131A]">
            {liveRows.map(([label, val]) => (
              <div key={label} className="flex items-center justify-between px-3 py-2 text-xs">
                <span className="text-slate-400">{label}</span>
                <span className="font-mono tabular-nums text-slate-100 font-medium">{val}</span>
              </div>
            ))}
            <div className="flex items-center justify-between px-3 py-2 text-xs">
              <span className="text-slate-400">Equipment Health</span>
              <span className={`font-mono tabular-nums font-medium ${eq.health >= 85 ? 'text-emerald-400' : 'text-amber-400'}`}>
                {fmt(eq.health, 0)} %
              </span>
            </div>
            <div className="flex items-center justify-between px-3 py-2 text-xs">
              <span className="text-slate-400">Operating Hours</span>
              <span className="font-mono tabular-nums text-slate-200">{fmt(eq.runHours, 1)} h</span>
            </div>
            {eq.ratedPowerKw !== 0 && (
              <div className="flex items-center justify-between px-3 py-2 text-xs">
                <span className="text-slate-400">{eq.ratedPowerKw < 0 ? 'Power Generated' : 'Rated Power Draw'}</span>
                <span className="font-mono tabular-nums text-slate-200">
                  {eq.ratedPowerKw < 0
                    ? `${fmt(Math.abs(eq.ratedPowerKw) / 1000, 2)} MW`
                    : `${eq.ratedPowerKw} kW`}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Linked PID Controller */}
        {pid && (
          <div className="p-3 bg-[#131A24] border border-[#243042] rounded space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono text-sky-300 font-semibold">{pid.id}</span>
              <span className="font-mono text-[11px] text-slate-400">{pid.mode}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-[11px] font-mono tabular-nums">
              <div>
                <div className="text-slate-500">SP</div>
                <div className="text-slate-100">{fmt(pid.setpoint, 1)}</div>
              </div>
              <div>
                <div className="text-slate-500">PV</div>
                <div className="text-slate-100">{fmt(pid.pv, 1)}</div>
              </div>
              <div>
                <div className="text-slate-500">OP</div>
                <div className="text-sky-300">{fmt(pid.output, 1)}%</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveScreen('pid-control');
                setSelectedEquipmentId(null);
              }}
              className="w-full flex items-center justify-center gap-1.5 py-1.5 text-[11px] font-medium text-sky-300 border border-sky-500/35 rounded hover:bg-sky-500/15"
            >
              <Sliders className="w-3 h-3" />
              <span>Open PID Tuning Screen</span>
            </button>
          </div>
        )}

        {/* Training Fault Injection */}
        {relatedFault && (
          <div className="space-y-2">
            <div className="text-xs text-slate-400 font-medium">Training Fault Simulation</div>
            <button
              type="button"
              onClick={() => toggleFault(relatedFault.id)}
              className={`w-full py-2 px-3 text-xs font-medium rounded border transition-colors text-left ${
                relatedFault.active
                  ? 'bg-amber-500/20 border-amber-500/50 text-amber-200 hover:bg-amber-500/30'
                  : 'bg-[#131A24] border-[#243042] text-slate-200 hover:bg-[#192230]'
              }`}
            >
              {relatedFault.active ? `Clear: ${relatedFault.name}` : `Inject: ${relatedFault.name}`}
            </button>
            <p className="text-[11px] text-slate-500 leading-relaxed">{relatedFault.description}</p>
          </div>
        )}

        {/* Engineering Specification */}
        <div className="space-y-1.5 pt-2 border-t border-[#243042]">
          <div className="text-xs text-slate-400 font-medium">Design Specification</div>
          <p className="text-xs text-slate-300 leading-relaxed">{eq.designSpec}</p>
        </div>
      </div>

      {/* Footer link to section screen */}
      <div className="px-4 py-3 border-t border-[#243042] bg-[#0D131A]">
        <button
          type="button"
          onClick={() => {
            setActiveScreen(eq.screen);
            setSelectedEquipmentId(null);
          }}
          className="w-full flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-slate-200 bg-[#192230] border border-[#2D3B4E] rounded hover:bg-[#223044]"
        >
          <span>Go to {eq.section}</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
