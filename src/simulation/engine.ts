import {
  AlarmEvent,
  AlarmPriority,
  InstrumentAlarmState,
  InstrumentTag,
  SimState,
} from '../types/simulation';
import {
  CHEM,
  DESIGN_BASIS,
  rankineIsentropicDrop,
  so2EquilibriumKp,
  steamSatTempC,
  superheatedSteamEnthalpy,
} from './constants';
import { stepPidController } from './pid';
import { fmt, fmtTimeLabel, fmtTimestampNow } from '../utils/format';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lag(current: number, target: number, tau: number, dt: number): number {
  const alpha = clamp(dt / Math.max(tau, dt), 0, 1);
  return current + (target - current) * alpha;
}

/** Smooth tiny deterministic process noise to represent sensor micro-fluctuation */
function sensorRipple(simTime: number, phase: number, amp: number): number {
  return (Math.sin(simTime * 0.73 + phase) * 0.6 + Math.cos(simTime * 1.37 + phase * 1.7) * 0.4) * amp;
}

/**
 * Evaluate alarm state for each instrument tag
 */
function evalAlarmState(tag: InstrumentTag, value: number): InstrumentAlarmState {
  if (tag.hiHi !== undefined && value >= tag.hiHi) return 'HI_HI';
  if (tag.loLo !== undefined && value <= tag.loLo) return 'LO_LO';
  if (tag.hi !== undefined && value >= tag.hi) return 'HIGH';
  if (tag.lo !== undefined && value <= tag.lo) return 'LOW';
  return 'NORMAL';
}

function makeAlarmSpec(
  code: string,
  tag: string,
  section: string,
  message: string,
  priority: AlarmPriority,
  condition: boolean,
  valueText: string,
  limitText: string
) {
  return { code, tag, section, message, priority, condition, valueText, limitText };
}

/**
 * Coupled first-principles + lumped-dynamic time-step solver.
 * Every major variable evolves from real mass balance, stoichiometry,
 * equilibrium conversion, enthalpy recovery, PID valve outputs, and equipment states.
 */
export function stepSimulation(state: SimState, realDtSec: number): SimState {
  if (state.runState !== 'RUNNING') return state;

  const dt = clamp(realDtSec * state.simSpeed, 0.1, 4.0);
  const simTimeSec = state.simTimeSec + dt;
  const totalTicks = state.totalTicks + 1;
  const recordSample = Math.floor(simTimeSec / 2) > Math.floor(state.simTimeSec / 2);

  // Clone mutable copies
  const pv = { ...state.pv };
  const equipment = { ...state.equipment };
  const pids = { ...state.pids };
  const faults = state.faults;

  const hasFault = (id: string) => faults.some((f) => f.id === id && f.active);

  // Apply sequence automation setpoints when in STARTUP / SHUTDOWN / ESD
  let sequenceMode = state.sequenceMode;

  if (sequenceMode === 'ESD') {
    pv.startupStep = 0;
    pv.startupLabel = 'Emergency Shutdown Active (Safe Hold)';
    // Close sulfur valve & trip turbine throttle immediately
    equipment['FV-101'] = { ...equipment['FV-101'], position: 0 };
    equipment['TV-101'] = { ...equipment['TV-101'], position: 0 };
    equipment['ST-101'] = { ...equipment['ST-101'], status: 'TRIPPED' };
    equipment['GEN-101'] = { ...equipment['GEN-101'], status: 'STOPPED' };
    equipment['CB-102'] = { ...equipment['CB-102'], status: 'STOPPED' };
    // Keep air blower purging & acid pumps cooling safely
    pids['TIC-101'] = { ...pids['TIC-101'], mode: 'MANUAL', output: 0 };
    pids['SIC-501'] = { ...pids['SIC-501'], mode: 'MANUAL', output: 0 };
    pids['FIC-201'] = { ...pids['FIC-201'], setpoint: 110 };
  } else if (sequenceMode === 'STARTUP') {
    // Staged industrial startup ramp
    if (pv.airFlowKnm3h < 105) {
      pv.startupStep = 1;
      pv.startupLabel = 'Stage 1/5: Air Blower Ramp & Purge';
      pids['FIC-201'] = { ...pids['FIC-201'], mode: 'AUTO', setpoint: clamp(pids['FIC-201'].setpoint + 12 * dt, 60, 120) };
      pids['TIC-101'] = { ...pids['TIC-101'], mode: 'MANUAL', output: 0 };
    } else if (pv.furnaceTemp < 820) {
      pv.startupStep = 2;
      pv.startupLabel = 'Stage 2/5: Sulfur Gun Ignition & Warm-Up';
      pids['TIC-101'] = { ...pids['TIC-101'], mode: 'AUTO', setpoint: clamp(pids['TIC-101'].setpoint + 35 * dt, 650, 920) };
      pids['FIC-201'] = { ...pids['FIC-201'], mode: 'AUTO', setpoint: clamp(pids['FIC-201'].setpoint + 4 * dt, 110, 145) };
    } else if (pv.mainSteamPressureBar < 36) {
      pv.startupStep = 3;
      pv.startupLabel = 'Stage 3/5: WHB Pressurization & Catalyst Light-Off';
      pids['TIC-101'] = { ...pids['TIC-101'], mode: 'AUTO', setpoint: clamp(pids['TIC-101'].setpoint + 18 * dt, 920, 1020) };
      pids['FIC-201'] = { ...pids['FIC-201'], mode: 'AUTO', setpoint: clamp(pids['FIC-201'].setpoint + 3 * dt, 145, 160) };
    } else if (pv.turbineSpeedRpm < 2960) {
      pv.startupStep = 4;
      pv.startupLabel = 'Stage 4/5: Turbine Roll-Up to 3,000 RPM';
      if (equipment['ST-101'].status !== 'RUNNING') {
        equipment['ST-101'] = { ...equipment['ST-101'], status: 'RUNNING' };
      }
      pids['SIC-501'] = { ...pids['SIC-501'], mode: 'AUTO', setpoint: 3000 };
      pids['TIC-101'] = { ...pids['TIC-101'], mode: 'AUTO', setpoint: clamp(pids['TIC-101'].setpoint + 8 * dt, 1020, 1055) };
      pids['FIC-201'] = { ...pids['FIC-201'], mode: 'AUTO', setpoint: clamp(pids['FIC-201'].setpoint + 2 * dt, 160, 168) };
    } else {
      pv.startupStep = 5;
      pv.startupLabel = 'Normal Full-Load Operation';
      equipment['CB-102'] = { ...equipment['CB-102'], status: 'RUNNING' };
      equipment['GEN-101'] = { ...equipment['GEN-101'], status: 'RUNNING' };
      pids['TIC-101'] = { ...pids['TIC-101'], setpoint: 1055 };
      pids['FIC-201'] = { ...pids['FIC-201'], setpoint: 168 };
      sequenceMode = 'NORMAL';
    }
  } else if (sequenceMode === 'SHUTDOWN') {
    pv.startupStep = 2;
    pv.startupLabel = 'Controlled Load Ramp-Down & Purge';
    pids['TIC-101'] = { ...pids['TIC-101'], mode: 'AUTO', setpoint: clamp(pids['TIC-101'].setpoint - 22 * dt, 700, 1180) };
    pids['FIC-201'] = { ...pids['FIC-201'], mode: 'AUTO', setpoint: clamp(pids['FIC-201'].setpoint - 3.5 * dt, 85, 250) };
    if (pv.furnaceTemp < 735) {
      pids['TIC-101'] = { ...pids['TIC-101'], mode: 'MANUAL', output: 0 };
      pv.startupLabel = 'Shutdown: Sulfur Isolated — Air Cooling';
    }
    if (pv.steamFlowTph < 22 && equipment['CB-102'].status === 'RUNNING') {
      equipment['CB-102'] = { ...equipment['CB-102'], status: 'STOPPED' };
      equipment['GEN-101'] = { ...equipment['GEN-101'], status: 'STOPPED' };
      pids['SIC-501'] = { ...pids['SIC-501'], mode: 'MANUAL', output: 0 };
    }
  } else {
    pv.startupStep = 5;
    pv.startupLabel = 'Normal Full-Load Operation';
  }

  // Update PID controllers based on previous tick PV (except in ESD locked loops)
  pids['TIC-101'] = stepPidController(pids['TIC-101'], pv.furnaceTemp, dt, simTimeSec, recordSample);
  pids['FIC-201'] = stepPidController(pids['FIC-201'], pv.airFlowKnm3h, dt, simTimeSec, recordSample);
  pids['LIC-201'] = stepPidController(pids['LIC-201'], pv.steamDrumLevelPct, dt, simTimeSec, recordSample);
  pids['PIC-301'] = stepPidController(pids['PIC-301'], pv.mainSteamPressureBar, dt, simTimeSec, recordSample);
  pids['SIC-501'] = stepPidController(pids['SIC-501'], pv.turbineSpeedRpm, dt, simTimeSec, recordSample);
  pids['FIC-401'] = stepPidController(pids['FIC-401'], pv.ipatAcidFlowM3h, dt, simTimeSec, recordSample);
  pids['AIC-301'] = stepPidController(pids['AIC-301'], pv.acidConcPct, dt, simTimeSec, recordSample);

  // Drive control valves from PID outputs when AUTO (or keep manual slider in MANUAL)
  const syncValve = (valveId: string, pidId: string) => {
    const pid = pids[pidId];
    const eq = equipment[valveId];
    if (!eq || !pid) return 0;
    const nextPos = pid.mode === 'AUTO' ? pid.output : (eq.position ?? pid.output);
    if (pid.mode === 'MANUAL') {
      // keep pid.output synced with valve position for bumpless transfer
      pids[pidId] = { ...pid, output: nextPos };
    }
    equipment[valveId] = { ...eq, position: clamp(nextPos, 0, 100) };
    return equipment[valveId].position ?? 0;
  };

  const fv101Pos = sequenceMode === 'ESD' ? 0 : syncValve('FV-101', 'TIC-101');
  const fv201Pos = syncValve('FV-201', 'FIC-201');
  const lv201Pos = syncValve('LV-201', 'LIC-201');
  const pv301Pos = syncValve('PV-301', 'PIC-301');
  const tv101Pos = sequenceMode === 'ESD' ? 0 : syncValve('TV-101', 'SIC-501');
  const fv401Pos = syncValve('FV-401', 'FIC-401');
  const fv402Pos = syncValve('FV-402', 'AIC-301');

  // Electrical 6.6 kV Auxiliary Bus Availability (fed by GEN-101, 132 kV backfeed, or EDG-101)
  const turbRunningPre = equipment['ST-101'].status === 'RUNNING';
  const genBreakerPre = equipment['CB-102'].status === 'RUNNING';
  const gridBreakerPre = equipment['CB-101'].status === 'RUNNING';
  const edgRunning = equipment['EDG-101']?.status === 'RUNNING';
  const auxBusLive = (turbRunningPre && genBreakerPre) || gridBreakerPre || edgRunning;
  const cb104Live = auxBusLive && (equipment['CB-104']?.status ?? 'RUNNING') === 'RUNNING';
  const cb105Live = auxBusLive && (equipment['CB-105']?.status ?? 'RUNNING') === 'RUNNING';
  const cb106Live = auxBusLive && (equipment['CB-106']?.status ?? 'RUNNING') === 'RUNNING';

  // =========================================================================
  // SECTION A: SULFUR HANDLING
  // =========================================================================
  const p101aRun = cb104Live && equipment['P-101A'].status === 'RUNNING';
  const p101bRun = cb104Live && equipment['P-101B'].status === 'RUNNING';
  const sulfurPumpCap = (p101aRun ? 1 : 0) + (p101bRun ? 1 : 0);
  const sulfurHeadFactor = sulfurPumpCap === 0 ? 0 : sulfurPumpCap === 1 ? 1.0 : 1.12;

  pv.sulfurTankTemp = lag(
    pv.sulfurTankTemp,
    pv.sulfurFeedCoilTempSp + sensorRipple(simTimeSec, 0.2, 0.3),
    25,
    dt
  );
  pv.sulfurMeltTemp = lag(pv.sulfurMeltTemp, pv.sulfurTankTemp + 5.5, 18, dt);

  // Molten sulfur rheology: freezes < 119 °C, polymerizes > 159 °C
  let viscosity = 8.5;
  let rheologyFactor = 1.0;
  if (pv.sulfurTankTemp < 122) {
    viscosity = 8.5 + Math.pow(122 - pv.sulfurTankTemp, 2) * 1.4;
    rheologyFactor = clamp(1 - (122 - pv.sulfurTankTemp) * 0.14, 0.05, 1);
  } else if (pv.sulfurTankTemp > 156) {
    viscosity = 8.5 + Math.pow(pv.sulfurTankTemp - 156, 2.2) * 8.0;
    rheologyFactor = clamp(1 - (pv.sulfurTankTemp - 156) * 0.12, 0.15, 1);
  }
  pv.sulfurViscosityCp = lag(pv.sulfurViscosityCp, viscosity, 6, dt);

  const hasSulfurInventory = pv.sulfurTankLevel > 1.0 ? 1 : 0;
  const targetSulfurFlow =
    DESIGN_BASIS.maxSulfurValveTph *
    (fv101Pos / 100) *
    sulfurHeadFactor *
    rheologyFactor *
    hasSulfurInventory;

  pv.sulfurFlowTph = clamp(
    lag(pv.sulfurFlowTph, targetSulfurFlow, 2.2, dt) + (targetSulfurFlow > 0.5 ? sensorRipple(simTimeSec, 1.1, 0.04) : 0),
    0,
    52
  );

  // Sulfur filter ΔP scales with flow²
  const sFlowRatio = pv.sulfurFlowTph / DESIGN_BASIS.nominalSulfurFlowTph;
  pv.sulfurFilterDp = lag(pv.sulfurFilterDp, 18.0 * sFlowRatio * sFlowRatio * (1 + (viscosity - 8.5) * 0.015), 3, dt);

  // Tank level mass balance (scaled gently so changes are visible over training runs)
  const netSulfurTph = pv.sulfurFeedSupplyTph - pv.sulfurFlowTph;
  // 1x real hours = dt/3600; multiply level visual response by 12x so imbalances show during operator training
  const sulfurDeltaPct = ((netSulfurTph * (dt / 3600) * 12) / DESIGN_BASIS.sulfurTankCapacityT) * 100;
  pv.sulfurTankLevel = clamp(pv.sulfurTankLevel + sulfurDeltaPct, 0, 100);

  // =========================================================================
  // SECTION B: SULFUR COMBUSTION  (S + O2 -> SO2)
  // =========================================================================
  const blowerRun = cb104Live && equipment['BL-101'].status === 'RUNNING';
  const surgeFactor = hasFault('FAULT_AIR_BLOWER_SURGE') ? 0.62 : 1.0;
  const targetAirFlow = blowerRun
    ? DESIGN_BASIS.maxAirValveKnm3h * (fv201Pos / 100) * surgeFactor
    : 0;

  pv.airFlowKnm3h = clamp(
    lag(pv.airFlowKnm3h, targetAirFlow, 2.5, dt) + (blowerRun ? sensorRipple(simTimeSec, 2.3, 0.25) : 0),
    0,
    270
  );

  pv.airFilterDp = lag(pv.airFilterDp, 1.4 * Math.pow(pv.airFlowKnm3h / 168, 2), 3, dt);
  pv.airPreheaterTemp = lag(
    pv.airPreheaterTemp,
    blowerRun ? pv.airInletTemp + 64 * clamp(pv.airFlowKnm3h / 120, 0.4, 1.1) : pv.airInletTemp + 15,
    15,
    dt
  );

  // Molar flows (kmol/s)
  const nSulfurIn = (pv.sulfurFlowTph * 1000) / 3600 / CHEM.M_S;
  const nAirIn = (pv.airFlowKnm3h * 1000) / 3600 / CHEM.VM_NTP;
  const nO2In = nAirIn * CHEM.Y_O2_AIR;
  const nN2In = nAirIn * CHEM.Y_N2_AIR;

  // Complete oxidation limited by available O2
  const nSulfurBurned = Math.min(nSulfurIn, nO2In * 0.99);
  const nSO2Out = nSulfurBurned;
  const nO2FurnaceOut = Math.max(0, nO2In - nSulfurBurned);
  const nGasFurnaceOut = Math.max(0.001, nSO2Out + nO2FurnaceOut + nN2In);

  const mGasFurnaceKgS =
    nSO2Out * CHEM.M_SO2 + nO2FurnaceOut * CHEM.M_O2 + nN2In * CHEM.M_N2;

  const targetSo2Pct = nAirIn > 0.05 ? (nSO2Out / nGasFurnaceOut) * 100 : 0;
  const targetO2Pct = nAirIn > 0.05 ? (nO2FurnaceOut / nGasFurnaceOut) * 100 : 20.95;

  pv.so2ConcPct = clamp(lag(pv.so2ConcPct, targetSo2Pct, 3.0, dt), 0, 21);
  pv.o2FurnaceOutPct = clamp(lag(pv.o2FurnaceOutPct, targetO2Pct, 3.0, dt), 0, 21);

  // Combustion thermal power (MWth)
  const qCombMw = (nSulfurBurned * CHEM.DH_COMBUSTION) / 1000;
  pv.combustionHeatMw = lag(pv.combustionHeatMw, qCombMw, 2.5, dt);

  // Adiabatic flame temperature with 1.8% refractory shell loss
  const thermalMassFlow = Math.max(4.5, mGasFurnaceKgS);
  const deltaTComb =
    nSulfurBurned > 0.002
      ? ((qCombMw * 0.982 * 1000) / (thermalMassFlow * CHEM.CP_PROCESS_GAS))
      : 0;
  const targetFurnaceTemp = clamp(
    pv.airPreheaterTemp + deltaTComb,
    85,
    1320
  );
  // Furnace refractory has moderate thermal inertia
  pv.furnaceTemp = lag(pv.furnaceTemp, targetFurnaceTemp, 8.0, dt) + sensorRipple(simTimeSec, 0.7, 0.45);

  // Converter/downstream pressure drop determines furnace backpressure
  const gasFlowRatio = pv.airFlowKnm3h / DESIGN_BASIS.nominalAirFlowKnm3h;
  const catalystFoul = hasFault('FAULT_CATALYST_FOULING');
  const targetConvDp = (catalystFoul ? 30.8 : 19.8) * gasFlowRatio * gasFlowRatio;
  pv.converterDpKpa = lag(pv.converterDpKpa, targetConvDp, 3.5, dt);
  pv.ipatDpKpa = lag(pv.ipatDpKpa, 3.8 * gasFlowRatio * gasFlowRatio, 3.5, dt);
  pv.fatDpKpa = lag(pv.fatDpKpa, 2.9 * gasFlowRatio * gasFlowRatio, 3.5, dt);
  pv.furnacePressureKpa = lag(
    pv.furnacePressureKpa,
    blowerRun ? pv.converterDpKpa + pv.ipatDpKpa + pv.fatDpKpa + 9.9 * gasFlowRatio * gasFlowRatio : 0.2,
    3.0,
    dt
  );

  // =========================================================================
  // SECTION C: WASTE HEAT BOILER (WHB) GAS COOLING
  // =========================================================================
  pv.whbGasInTemp = pv.furnaceTemp;
  // WHB gas bypass maintains Bed 1 inlet near ~420 °C at normal operation,
  // shifting upward if furnace is overheating or downward during shutdown
  const targetWhbOut =
    pv.furnaceTemp > 460
      ? 420 + (pv.furnaceTemp - 1055) * 0.22 + (gasFlowRatio - 1) * 18
      : Math.max(120, pv.furnaceTemp * 0.85);
  pv.whbGasOutTemp = lag(pv.whbGasOutTemp, clamp(targetWhbOut, 110, 620), 9.0, dt);

  const qWhbMw =
    mGasFurnaceKgS > 0.5
      ? Math.max(0, (mGasFurnaceKgS * CHEM.CP_PROCESS_GAS * (pv.whbGasInTemp - pv.whbGasOutTemp)) / 1000)
      : 0;
  pv.whbHeatMw = lag(pv.whbHeatMw, qWhbMw, 4.0, dt);

  // =========================================================================
  // SECTION D: CATALYTIC CONVERTER (4-BED 3+1 DCDA)
  // 2SO2 + O2 <-> 2SO3, ΔH = -98.9 kJ/mol
  // =========================================================================
  pv.converterGasFlowKnm3h = pv.airFlowKnm3h;
  const activityBase = catalystFoul ? 80.5 : 98.5;
  pv.catalystActivityPct = lag(pv.catalystActivityPct, activityBase, 8.0, dt);
  const actFactor = pv.catalystActivityPct / 98.5;

  // Bed 1 light-off efficiency (V2O5 ignites around 385 °C)
  pv.bed1InTemp = pv.whbGasOutTemp;
  const lightOff1 = 1 / (1 + Math.exp(-(pv.bed1InTemp - 375) / 14));
  const o2Ratio = nSO2Out > 0.001 ? clamp(nO2FurnaceOut / (0.5 * nSO2Out), 0, 3) : 0;
  const o2AvailFactor = clamp(o2Ratio / 1.05, 0, 1);

  // Equilibrium check via Bodenstein Kp at nominal bed exit temperatures
  const kp1 = so2EquilibriumKp(Math.max(450, pv.bed1OutTemp));
  const pO2_1 = Math.max(0.01, (targetO2Pct / 100) * 1.25);
  const eqX1 = clamp((kp1 * Math.sqrt(pO2_1)) / (1 + kp1 * Math.sqrt(pO2_1)), 0.1, 0.78);
  const x1Target =
    nSO2Out > 0.002
      ? clamp(eqX1 * 0.905 * actFactor * lightOff1 * o2AvailFactor * 100, 0, 69)
      : 0;

  // Adiabatic temp rise per % conversion ~ 2.93 °C at 11.2% SO2
  const dtPerPct = (pv.so2ConcPct / 11.2) * 2.93;
  pv.bed1ConvPct = lag(pv.bed1ConvPct, x1Target, 6.0, dt);
  pv.bed1OutTemp = lag(pv.bed1OutTemp, pv.bed1InTemp + pv.bed1ConvPct * dtPerPct, 7.0, dt);

  // Bed 2 (cooled by superheater E-102 to ~440 °C)
  const targetBed2In = pv.bed1OutTemp > 460 ? 440 + (pv.bed1OutTemp - 604) * 0.2 : pv.bed1OutTemp * 0.92;
  pv.bed2InTemp = lag(pv.bed2InTemp, targetBed2In, 7.0, dt);
  const lightOff2 = 1 / (1 + Math.exp(-(pv.bed2InTemp - 380) / 14));
  const x2Inc = nSO2Out > 0.002 ? (89.5 * actFactor * lightOff2 * o2AvailFactor - pv.bed1ConvPct) * 0.90 : 0;
  const x2Target = clamp(pv.bed1ConvPct + Math.max(0, x2Inc), pv.bed1ConvPct, 91.5);
  pv.bed2ConvPct = lag(pv.bed2ConvPct, x2Target, 6.5, dt);
  pv.bed2OutTemp = lag(pv.bed2OutTemp, pv.bed2InTemp + (pv.bed2ConvPct - pv.bed1ConvPct) * dtPerPct * 1.1, 7.0, dt);

  // Bed 3 (cooled by hot interpass HX E-201 to ~434 °C)
  const targetBed3In = pv.bed2OutTemp > 450 ? 434 + (pv.bed2OutTemp - 518) * 0.18 : pv.bed2OutTemp * 0.94;
  pv.bed3InTemp = lag(pv.bed3InTemp, targetBed3In, 7.0, dt);
  const x3Target =
    nSO2Out > 0.002
      ? clamp(pv.bed2ConvPct + (96.2 * actFactor * o2AvailFactor - pv.bed2ConvPct) * 0.91, pv.bed2ConvPct, 96.8)
      : 0;
  pv.bed3ConvPct = lag(pv.bed3ConvPct, x3Target, 7.0, dt);
  pv.bed3OutTemp = lag(pv.bed3OutTemp, pv.bed3InTemp + (pv.bed3ConvPct - pv.bed2ConvPct) * dtPerPct * 1.02, 7.0, dt);

  // Intermediate Absorption removes ~99.8% of formed SO3, shifting equilibrium right for Bed 4!
  const targetBed4In = pv.bed3OutTemp > 425 ? 421 + (pv.bed3OutTemp - 459) * 0.15 : pv.bed3OutTemp * 0.9;
  pv.bed4InTemp = lag(pv.bed4InTemp, targetBed4In, 8.0, dt);
  const ipatShift = equipment['P-301A'].status === 'RUNNING' || equipment['P-301B'].status === 'RUNNING' ? 0.93 : 0.45;
  const lightOff4 = 1 / (1 + Math.exp(-(pv.bed4InTemp - 370) / 14));
  const x4Target =
    nSO2Out > 0.002
      ? clamp(
          pv.bed3ConvPct + (100 - pv.bed3ConvPct) * ipatShift * actFactor * lightOff4 * o2AvailFactor,
          pv.bed3ConvPct,
          99.82
        )
      : 0;
  pv.overallConvPct = lag(pv.overallConvPct, x4Target, 7.0, dt);
  pv.bed4OutTemp = lag(
    pv.bed4OutTemp,
    pv.bed4InTemp + (pv.overallConvPct - pv.bed3ConvPct) * dtPerPct * 1.04,
    7.0,
    dt
  );

  // SO3 molar flow & conversion heat
  const nSO3Formed = nSO2Out * (pv.overallConvPct / 100);
  const nSO3IpatIn = nSO2Out * (pv.bed3ConvPct / 100);
  pv.so3ConcPct = clamp(
    lag(pv.so3ConcPct, nAirIn > 0.05 ? (nSO3IpatIn / nGasFurnaceOut) * 100 : 0, 4.0, dt),
    0,
    18
  );

  const nSO2Stack = Math.max(0, nSO2Out - nSO3Formed);
  pv.stackSo2Ppm = lag(
    pv.stackSo2Ppm,
    nAirIn > 0.05 ? clamp((nSO2Stack / nGasFurnaceOut) * 1_000_000, 0, 50000) : 0,
    5.0,
    dt
  );

  const qConvMw = (nSO3Formed * CHEM.DH_OXIDATION) / 1000;
  pv.conversionHeatMw = lag(pv.conversionHeatMw, qConvMw, 4.0, dt);

  // =========================================================================
  // SECTION E: DOUBLE ABSORPTION (IPAT + FAT)
  // =========================================================================
  const p301aRun = cb104Live && equipment['P-301A'].status === 'RUNNING';
  const p301bRun = cb104Live && equipment['P-301B'].status === 'RUNNING';
  const ipatPumpCap = (p301aRun ? 1 : 0) + (p301bRun ? 1 : 0);
  const targetIpatFlow =
    ipatPumpCap > 0
      ? DESIGN_BASIS.maxAcidRecircM3h * (fv401Pos / 100) * (ipatPumpCap === 2 ? 1.12 : 1.0)
      : 0;
  pv.ipatAcidFlowM3h = clamp(
    lag(pv.ipatAcidFlowM3h, targetIpatFlow, 2.5, dt) + (ipatPumpCap > 0 ? sensorRipple(simTimeSec, 3.2, 2.5) : 0),
    0,
    2000
  );

  const p302Run = cb104Live && equipment['P-302A'].status === 'RUNNING';
  pv.fatAcidFlowM3h = lag(pv.fatAcidFlowM3h, p302Run ? 640 * clamp(gasFlowRatio, 0.55, 1.15) : 0, 3.0, dt);

  // =========================================================================
  // WATER TREATMENT PLANT (COOLING TOWER, CLARIFIER, RO & DEMINERALIZER)
  // =========================================================================
  const cwARun = cb105Live && equipment['CW-101A'].status === 'RUNNING';
  const cwBRun = cb105Live && equipment['CW-101B'].status === 'RUNNING';
  const cwCap = (cwARun ? 0.5 : 0) + (cwBRun ? 0.5 : 0);
  const ctFansOn = cb105Live && (equipment['CT-501']?.status ?? 'RUNNING') === 'RUNNING';

  // Cooling tower rejects condenser + acid cooler heat; basin approaches wet-bulb when fans run
  const totalCoolingHeatMw = pv.condenserHeatMw + pv.absorptionHeatMw;
  const ctApproach = ctFansOn ? 3.5 + clamp(totalCoolingHeatMw / 85, 0.2, 1.3) * 1.5 : 14.5;
  const targetBasinTemp = clamp(19.0 + pv.ambientCwTempBiasC + ctApproach, 14, 42);
  pv.coolingTowerBasinTempC = lag(pv.coolingTowerBasinTempC, targetBasinTemp, 12.0, dt);
  pv.cwInletTempC = pv.coolingTowerBasinTempC;

  // Evaporation (~1.42 m3/h per MWth) + blowdown (~27% of evap at cycles of concentration ~4.7)
  const evapM3h = cwCap > 0 ? totalCoolingHeatMw * 1.42 * (ctFansOn ? 1.0 : 0.65) : 0;
  pv.cwBlowdownM3h = lag(pv.cwBlowdownM3h, evapM3h * 0.27, 4.0, dt);
  pv.cwMakeupM3h = lag(pv.cwMakeupM3h, evapM3h + pv.cwBlowdownM3h, 4.0, dt);

  // RO Skid & Mixed-Bed Polisher producing Demineralized Water
  const p601Run = cb106Live && (equipment['P-601A']?.status ?? 'RUNNING') === 'RUNNING';
  const roFouling = hasFault('FAULT_RO_FOULING');
  const roCapFrac = p601Run && pv.clarifierLevelPct > 3 ? (pv.roTargetRatePct / 100) * (roFouling ? 0.65 : 1.0) : 0;
  const targetRoPerm = 30.2 * roCapFrac;
  pv.roPermeateFlowM3h = lag(pv.roPermeateFlowM3h, targetRoPerm + (p601Run ? sensorRipple(simTimeSec, 4.4, 0.15) : 0), 2.5, dt);
  pv.roRejectFlowM3h = lag(pv.roRejectFlowM3h, pv.roPermeateFlowM3h * (roFouling ? 0.48 : 0.33), 2.5, dt);
  const targetRoPress = p601Run ? 10.5 + (pv.roTargetRatePct / 100) * 6.3 + (roFouling ? 3.8 : 0) : 0.1;
  pv.roFeedPressureBar = lag(pv.roFeedPressureBar, targetRoPress, 2.5, dt);

  const targetCondUs = !p601Run ? 0.18 : roFouling ? 0.92 : 0.13 + (pv.roTargetRatePct / 100) * 0.02;
  pv.dmWaterConductivityUsCm = lag(pv.dmWaterConductivityUsCm, targetCondUs + sensorRipple(simTimeSec, 5.1, 0.004), 5.0, dt);

  // Raw water intake feeds Clarifier TK-601 -> CW makeup + RO feed
  const roTotalFeedM3h = pv.roPermeateFlowM3h + pv.roRejectFlowM3h;
  const targetRawFlow = cb106Live ? pv.cwMakeupM3h + roTotalFeedM3h : 0;
  pv.rawWaterFlowM3h = lag(pv.rawWaterFlowM3h, targetRawFlow, 3.0, dt);
  pv.clarifierLevelPct = clamp(
    lag(pv.clarifierLevelPct, cb106Live ? 72.5 - (roTotalFeedM3h - 27) * 0.15 : 64, 15, dt),
    5,
    98
  );

  // Acid concentration balance controlled by dilution water valve FV-402 (AIC-301), fed by DM pumps P-602A/B
  const dmPumpRun =
    cb106Live &&
    pv.dmTankLevelPct > 1.5 &&
    ((equipment['P-602A']?.status ?? 'RUNNING') === 'RUNNING' ||
      (equipment['P-602B']?.status ?? 'STANDBY') === 'RUNNING');
  const targetDilWaterTph = dmPumpRun ? DESIGN_BASIS.maxDilutionWaterTph * (fv402Pos / 100) : 0;
  pv.dilutionWaterTph = lag(pv.dilutionWaterTph, targetDilWaterTph, 2.0, dt);
  const boilerMakeupTph = dmPumpRun ? pv.blowdownFlowTph : 0;
  pv.dmSupplyTph = pv.dilutionWaterTph + boilerMakeupTph;

  const dmNetM3h = pv.roPermeateFlowM3h - pv.dmSupplyTph;
  // 1,200 m3 tank, 15x visual scaling so level changes are observable in training
  pv.dmTankLevelPct = clamp(pv.dmTankLevelPct + ((dmNetM3h * (dt / 3600) * 15) / 1200) * 100, 0, 100);

  // Stoichiometric water required to convert nSO3Formed into 98.5 wt% H2SO4:
  // H2O reacted + 1.5% free water
  const mSO3Tph = (nSO3Formed * CHEM.M_SO3 * 3600) / 1000;
  const h2oFor985Tph = mSO3Tph * (CHEM.M_H2O / CHEM.M_SO3 + 0.015 * (CHEM.M_H2SO4 / CHEM.M_SO3));
  // Deviation in water moves circulating acid concentration gently (large acid pump tank inventory)
  const waterError = h2oFor985Tph - pv.dilutionWaterTph;
  const concDriftRate = waterError * 0.0085; // wt% per sec
  pv.acidConcPct = clamp(
    pv.acidConcPct + concDriftRate * dt + sensorRipple(simTimeSec, 4.1, 0.002),
    93.0,
    99.9
  );

  // Absorption efficiency depends on circulation flow & staying near 98.5% azeotrope
  const flowEff = ipatPumpCap > 0 ? clamp(pv.ipatAcidFlowM3h / 850, 0.35, 1.0) : 0.25;
  const fatEff = p302Run ? 1.0 : 0.72;
  const concPenalty = Math.abs(pv.acidConcPct - 98.5) * 0.85;
  const targetAbsEff =
    nSO3Formed > 0.001
      ? clamp(99.94 * flowEff * fatEff - concPenalty, 30, 99.98)
      : 99.94;
  pv.absorptionEffPct = lag(pv.absorptionEffPct, targetAbsEff, 4.0, dt);

  const nSO3Absorbed = nSO3Formed * (pv.absorptionEffPct / 100);
  const qAbsMw = (nSO3Absorbed * CHEM.DH_ABSORPTION) / 1000;
  pv.absorptionHeatMw = lag(pv.absorptionHeatMw, qAbsMw, 4.0, dt);

  // Acid temperatures across coolers & towers
  const coolerPenalty = cwCap === 0 ? 32 : cwCap === 0.5 ? 11 : 0;
  pv.ipatAcidInTemp = lag(
    pv.ipatAcidInTemp,
    52 + pv.cwInletTempC + coolerPenalty * clamp(qAbsMw / 28, 0.2, 1.2),
    10.0,
    dt
  );
  const ipatMassKgS = Math.max(80, (pv.ipatAcidFlowM3h * CHEM.RHO_ACID_98 * 1000) / 3600);
  const ipatDt = (qAbsMw * 0.88 * 1000) / (ipatMassKgS * CHEM.CP_ACID_98);
  pv.ipatAcidOutTemp = lag(pv.ipatAcidOutTemp, clamp(pv.ipatAcidInTemp + ipatDt, 40, 145), 6.0, dt);
  pv.fatAcidInTemp = lag(pv.fatAcidInTemp, 48 + pv.cwInletTempC + coolerPenalty * 0.5, 10.0, dt);
  pv.fatAcidOutTemp = lag(pv.fatAcidOutTemp, pv.fatAcidInTemp + clamp(qAbsMw * 0.35, 0, 22), 6.0, dt);

  // =========================================================================
  // SECTION F: FINAL PRODUCT STORAGE & LOADING
  // =========================================================================
  const mPureH2SO4Tph = (nSO3Absorbed * CHEM.M_H2SO4 * 3600) / 1000;
  const acidProdTph = mPureH2SO4Tph / Math.max(0.92, pv.acidConcPct / 100);
  pv.acidProdTph = lag(pv.acidProdTph, acidProdTph, 3.0, dt);
  pv.acidProdTpd = pv.acidProdTph * 24;
  pv.sulfurConsTpd = pv.sulfurFlowTph * 24;

  const tankIds = ['TK-301', 'TK-302', 'TK-303', 'TK-304'] as const;
  const tankKeys = ['acidTank1LevelPct', 'acidTank2LevelPct', 'acidTank3LevelPct', 'acidTank4LevelPct'] as const;
  const activeTankIndices = tankIds
    .map((id, idx) => (equipment[id]?.status === 'RUNNING' ? idx : -1))
    .filter((idx) => idx >= 0);

  const anyActiveTankHasInventory = activeTankIndices.some((idx) => pv[tankKeys[idx]] > 2);
  const p401Run = cb104Live && equipment['P-401A'].status === 'RUNNING';
  const canLoad = p401Run && anyActiveTankHasInventory;

  const xv401Pos = equipment['XV-401']?.position ?? 54;
  const xv402Pos = equipment['XV-402']?.position ?? 52;
  const xv403Pos = equipment['XV-403']?.position ?? 50;

  const bay1Target = canLoad ? 50 * (xv401Pos / 100) : 0;
  const bay2Target = canLoad ? 50 * (xv402Pos / 100) : 0;
  const bay3Target = canLoad ? 50 * (xv403Pos / 100) : 0;

  pv.bay1LoadingFlowTph = lag(pv.bay1LoadingFlowTph, bay1Target, 2.0, dt);
  pv.bay2LoadingFlowTph = lag(pv.bay2LoadingFlowTph, bay2Target, 2.0, dt);
  pv.bay3LoadingFlowTph = lag(pv.bay3LoadingFlowTph, bay3Target, 2.0, dt);
  pv.acidLoadingFlowTph = pv.bay1LoadingFlowTph + pv.bay2LoadingFlowTph + pv.bay3LoadingFlowTph;

  // Integrate production totals (accelerated slightly in display only when simSpeed > 1)
  const dtHours = dt / 3600;
  pv.dailyAcidProdTonnes += pv.acidProdTph * dtHours;
  pv.totalAcidProdTonnes += pv.acidProdTph * dtHours;
  pv.dailySulfurTonnes += pv.sulfurFlowTph * dtHours;

  const singleTankCapT = DESIGN_BASIS.acidTankCapacityT / 4; // 3,000 t per tank
  const netAcidTph = pv.acidProdTph - pv.acidLoadingFlowTph;
  if (activeTankIndices.length > 0) {
    const perTankTph = netAcidTph / activeTankIndices.length;
    const avgActiveLvl =
      activeTankIndices.reduce((s, idx) => s + pv[tankKeys[idx]], 0) / activeTankIndices.length;
    for (const idx of activeTankIndices) {
      const k = tankKeys[idx];
      // Gentle equalizing bias across open manifold tanks + net fill/draw
      const eqTrimTph = (avgActiveLvl - pv[k]) * 0.25;
      const deltaPct = (((perTankTph + eqTrimTph) * dtHours * 18) / singleTankCapT) * 100;
      pv[k] = clamp(pv[k] + deltaPct, 0, 100);
    }
  }
  pv.acidTankLevelPct =
    (pv.acidTank1LevelPct + pv.acidTank2LevelPct + pv.acidTank3LevelPct + pv.acidTank4LevelPct) / 4;
  pv.acidTankTempC = lag(pv.acidTankTempC, 38 + (pv.cwInletTempC - 24) * 0.6 + clamp(pv.acidProdTph / 25, 0, 6), 20, dt);

  // =========================================================================
  // STEAM GENERATION (WHB + SUPERHEATER + ECONOMIZER + DRUM + DEAERATOR)
  // =========================================================================
  // Superheater & economizer recover exothermic converter heat + tail WHB heat
  const qShTarget = pv.conversionHeatMw * 0.72 + (pv.whbHeatMw > 5 ? pv.whbHeatMw * 0.0 : 0);
  const qEcoTarget = pv.whbHeatMw * 0.27 + pv.conversionHeatMw * 0.30;
  pv.superheaterHeatMw = lag(pv.superheaterHeatMw, qShTarget, 5.0, dt);
  pv.economizerHeatMw = lag(pv.economizerHeatMw, qEcoTarget, 5.0, dt);

  const totalSteamHeatMw = pv.whbHeatMw + pv.superheaterHeatMw + pv.economizerHeatMw;
  pv.steamHeatRecoveryMw = totalSteamHeatMw;

  // BFW pump flow
  const p201aRun = cb105Live && equipment['P-201A'].status === 'RUNNING';
  const p201bRun = cb105Live && equipment['P-201B'].status === 'RUNNING';
  const bfwPumpCap = (p201aRun ? 1 : 0) + (p201bRun ? 1 : 0);
  const targetBfwFlow =
    bfwPumpCap > 0
      ? DESIGN_BASIS.maxBfwValveTph * (lv201Pos / 100) * (bfwPumpCap === 2 ? 1.15 : 1.0)
      : 0;
  pv.bfwFlowTph = clamp(
    lag(pv.bfwFlowTph, targetBfwFlow, 2.0, dt) + (bfwPumpCap > 0 ? sensorRipple(simTimeSec, 5.0, 0.2) : 0),
    0,
    210
  );

  pv.deaeratorTempC = lag(pv.deaeratorTempC, pv.steamFlowTph > 10 ? 105.2 : 68.0, 15, dt);
  pv.deaeratorPressureBar = lag(pv.deaeratorPressureBar, pv.steamFlowTph > 10 ? 1.21 : 0.95, 15, dt);
  pv.bfwTempC = pv.deaeratorTempC;

  // Steam enthalpy difference
  const pSteamAbs = Math.max(1.2, pv.mainSteamPressureBar + 1.013);
  const hBfw = CHEM.CP_WATER * pv.bfwTempC; // ~440 kJ/kg
  const hSteam = superheatedSteamEnthalpy(pSteamAbs, Math.max(steamSatTempC(pSteamAbs), pv.mainSteamTempC));
  const deltaHSteam = Math.max(1800, hSteam - hBfw);

  // Drum steam generation from heat balance (kg/s -> t/h)
  const rawSteamGenTph = pv.steamDrumLevelPct > 3
    ? ((totalSteamHeatMw * 1000) / deltaHSteam) * 3.6
    : 0;

  // Steam demand from turbine throttle + PIC-301 bypass/trim valve + PSV relief > 48 bar
  const bypassOpen = Math.max(0, (pv301Pos - 50) * 2) + (pv.steamDrumPressureBar > 48.0 ? (pv.steamDrumPressureBar - 48.0) * 35 : 0);
  pv.steamBypassPct = clamp(bypassOpen, 0, 100);

  const turbDemandFactor = equipment['ST-101'].status === 'RUNNING' ? (tv101Pos / 71.0) : 0;
  const pressureRatio = clamp(pv.mainSteamPressureBar / 42.0, 0.1, 1.35);
  const steamOutTurbineTph = rawSteamGenTph > 2 ? Math.min(145, 105.2 * turbDemandFactor * pressureRatio) : 0;
  const steamOutBypassTph = (pv.steamBypassPct / 100) * 85 * pressureRatio;
  const totalSteamDrawTph = steamOutTurbineTph + steamOutBypassTph;

  pv.steamFlowTph = clamp(lag(pv.steamFlowTph, rawSteamGenTph, 3.5, dt), 0, 165);
  pv.blowdownFlowTph = pv.steamFlowTph * 0.015;

  // Dynamic drum pressure balance (generation vs draw)
  const pressImbalance = rawSteamGenTph - totalSteamDrawTph;
  const picTrimEffect = (50 - pv301Pos) * 0.045;
  const targetDrumP = clamp(
    pv.steamDrumPressureBar + (pressImbalance * 0.032 + picTrimEffect) * dt,
    1.5,
    54.0
  );
  // Natural anchor so steady 100% load holds cleanly at ~43.4 bar drum / 42.0 bar main
  const eqAnchorP = totalSteamHeatMw > 5 ? 43.4 * clamp(totalSteamHeatMw / 82.8, 0.35, 1.18) : 2.0;
  pv.steamDrumPressureBar = clamp(
    targetDrumP * 0.96 + eqAnchorP * 0.04 + sensorRipple(simTimeSec, 1.9, 0.03),
    1.0,
    54.0
  );
  pv.steamDrumTempC = steamSatTempC(pv.steamDrumPressureBar + 1.013);
  pv.mainSteamPressureBar = clamp(
    pv.steamDrumPressureBar - 1.4 * Math.pow(pv.steamFlowTph / 105, 1.6),
    0.8,
    52.0
  );

  // Main steam superheat temperature
  const targetSteamTemp =
    pv.steamFlowTph > 8
      ? pv.steamDrumTempC + 174 * clamp(pv.superheaterHeatMw / Math.max(4, pv.steamFlowTph * 0.156), 0.25, 1.25)
      : Math.max(110, pv.steamDrumTempC);
  pv.mainSteamTempC = lag(pv.mainSteamTempC, clamp(targetSteamTemp, 100, 510), 8.0, dt);

  // Dynamic steam drum level mass balance (visible response for BFW trip!)
  const drumImbalanceTph = pv.bfwFlowTph - pv.steamFlowTph - pv.blowdownFlowTph;
  pv.steamDrumLevelPct = clamp(pv.steamDrumLevelPct + drumImbalanceTph * 0.016 * dt, 0, 100);
  pv.deaeratorLevelPct = clamp(
    lag(pv.deaeratorLevelPct, 58 + (pv.steamFlowTph - pv.bfwFlowTph) * 0.12, 12, dt),
    15,
    92
  );

  // =========================================================================
  // THERMAL POWER PLANT — RANKINE CYCLE
  // =========================================================================
  // Cooling water flow & condenser vacuum pressure
  const targetCwFlow = cwCap * 4950;
  pv.cwFlowM3h = lag(pv.cwFlowM3h, targetCwFlow, 3.0, dt);

  const condFoulPenalty = hasFault('FAULT_CONDENSER_FOUL') ? 0.065 : 0;
  const cwFlowPenalty = cwCap === 0 ? 0.21 : cwCap === 0.5 ? 0.048 : 0;
  const cwTempPenalty = (pv.cwInletTempC - 24.0) * 0.0042;
  const loadCondOffset = (steamOutTurbineTph / 105.2 - 1) * 0.015;
  const targetCondP = clamp(
    0.08 + condFoulPenalty + cwFlowPenalty + cwTempPenalty + loadCondOffset,
    0.045,
    0.35
  );
  pv.condenserPressureBar = lag(pv.condenserPressureBar, targetCondP, 6.0, dt);
  pv.turbineExhaustTempC = steamSatTempC(pv.condenserPressureBar);

  // Rankine isentropic enthalpy drop & turbine power
  const turbRunning = equipment['ST-101'].status === 'RUNNING';
  const genBreakerClosed = equipment['CB-102'].status === 'RUNNING';
  const gridBreakerClosed = equipment['CB-101'].status === 'RUNNING';

  const mTurbKgS = turbRunning ? Math.min(pv.steamFlowTph, steamOutTurbineTph) / 3.6 : 0;
  const deltaHs = rankineIsentropicDrop(
    pv.mainSteamPressureBar + 1.013,
    pv.mainSteamTempC,
    pv.condenserPressureBar
  );

  // Part-load efficiency curve (Willans line inspired)
  const loadFrac = clamp(mTurbKgS / 29.2, 0, 1.3);
  const vibFault = hasFault('FAULT_TURBINE_VIB');
  const targetTurbEff = turbRunning
    ? clamp(82.1 * (0.72 + 0.28 * Math.min(1, loadFrac)) - (vibFault ? 2.4 : 0), 42, 85.5)
    : 0;
  pv.turbineEffPct = lag(pv.turbineEffPct, targetTurbEff, 4.0, dt);

  const shaftPowerMw = (mTurbKgS * deltaHs * (pv.turbineEffPct / 100)) / 1000;

  // Turbine speed & frequency dynamics
  if (!turbRunning) {
    pv.turbineSpeedRpm = lag(pv.turbineSpeedRpm, 0, 14, dt);
  } else if (genBreakerClosed && gridBreakerClosed) {
    // Synchronized to 50 Hz infinite grid — small governor droop excursions around 3,000 RPM
    const droopErr = (tv101Pos - 71) * 0.14 + (pids['SIC-501'].setpoint - 3000) * 0.08;
    const targetRpm = 3000 + clamp(droopErr, -18, 18) + sensorRipple(simTimeSec, 6.1, 0.45);
    pv.turbineSpeedRpm = lag(pv.turbineSpeedRpm, targetRpm, 2.5, dt);
  } else {
    // Islanded / roll-up mode: speed responds directly to governor valve & steam pressure
    const openLoopRpm = 4225 * (tv101Pos / 100) * clamp(pv.mainSteamPressureBar / 42, 0.2, 1.15);
    pv.turbineSpeedRpm = clamp(lag(pv.turbineSpeedRpm, openLoopRpm, 5.0, dt), 0, 3550);
  }

  pv.generatorFreqHz = pv.turbineSpeedRpm / 60;

  // Turbine vibration
  const targetVib = turbRunning
    ? (vibFault ? 6.85 : 1.65 + loadFrac * 0.22) + Math.abs(sensorRipple(simTimeSec, 7.2, vibFault ? 0.35 : 0.06))
    : 0.12;
  pv.turbineVibrationMmS = lag(pv.turbineVibrationMmS, targetVib, 3.0, dt);

  // Generator active power
  pv.generatorEffPct = turbRunning && genBreakerClosed ? 97.6 : 0;
  const targetGenMw =
    turbRunning && genBreakerClosed ? Math.max(0, shaftPowerMw * (pv.generatorEffPct / 100)) : 0;
  pv.generatorPowerMw = lag(pv.generatorPowerMw, targetGenMw, 2.2, dt);
  pv.generatorVoltageKv = turbRunning && pv.turbineSpeedRpm > 2500 ? 11.0 + (pv.generatorPowerMw - 27.8) * 0.008 : 0;
  pv.gridVoltageKv = gridBreakerClosed ? 132.0 + pv.netExportMw * 0.005 : 131.8;

  equipment['GEN-101'] = {
    ...equipment['GEN-101'],
    status: turbRunning && genBreakerClosed ? 'RUNNING' : 'STOPPED',
    ratedPowerKw: -Math.round(pv.generatorPowerMw * 1000),
  };

  // Condenser heat rejection & cooling water outlet temp
  const qCondMw = Math.max(0, totalSteamHeatMw - pv.generatorPowerMw / 0.976 - 1.2);
  pv.condenserHeatMw = lag(pv.condenserHeatMw, turbRunning || pv.steamBypassPct > 1 ? qCondMw : 0.4, 4.0, dt);
  const cwMassKgS = Math.max(120, (pv.cwFlowM3h * 1000) / 3600);
  pv.cwOutletTempC = lag(
    pv.cwOutletTempC,
    pv.cwInletTempC + (pv.condenserHeatMw * 1000) / (cwMassKgS * CHEM.CP_WATER),
    5.0,
    dt
  );

  // Integrate electrical energy generated (MWh)
  pv.energyGeneratedMwh += pv.generatorPowerMw * dtHours;
  pv.dailyEnergyMwh += pv.generatorPowerMw * dtHours;

  // Auxiliary power sum grouped by real 6.6 kV / 400 V switchgear feeders
  let auxAcidKw = 0;
  let auxPowerKw = 0;
  let auxWtpKw = cb106Live ? 180 : 0; // SCADA, lighting, instrument air base load
  const acidIds = new Set(['TK-101', 'TK-102', 'FL-101', 'P-101A', 'P-101B', 'BL-101', 'E-100', 'R-101', 'P-301A', 'P-301B', 'P-302A', 'E-301', 'E-302', 'P-401A']);
  const powerIds = new Set(['P-201A', 'P-201B', 'CN-101', 'CW-101A', 'CW-101B', 'CT-501']);
  const wtpIds = new Set(['TK-601', 'P-601A', 'RO-601', 'MB-601', 'P-602A', 'P-602B']);

  for (const key of Object.keys(equipment)) {
    const eq = equipment[key];
    if (eq.status === 'RUNNING' && eq.ratedPowerKw > 0) {
      let powered = true;
      if (acidIds.has(eq.id) && !cb104Live) powered = false;
      if (powerIds.has(eq.id) && !cb105Live) powered = false;
      if (wtpIds.has(eq.id) && !cb106Live) powered = false;

      if (powered) {
        let loadScale = 1.0;
        if (eq.id === 'BL-101') loadScale = clamp(0.35 + 0.65 * gasFlowRatio, 0.35, 1.25);
        if (eq.id === 'P-201A' || eq.id === 'P-201B') loadScale = clamp(0.4 + 0.6 * (pv.bfwFlowTph / 107), 0.4, 1.25);
        if (eq.id === 'P-601A' || eq.id === 'RO-601') loadScale = clamp(0.3 + 0.7 * (pv.roTargetRatePct / 100), 0.3, 1.15);
        const kw = eq.ratedPowerKw * loadScale;
        if (acidIds.has(eq.id)) auxAcidKw += kw;
        else if (powerIds.has(eq.id)) auxPowerKw += kw;
        else auxWtpKw += kw;
        equipment[key] = { ...eq, runHours: eq.runHours + dtHours };
      }
    }
  }

  pv.auxAcidPlantKw = Math.round(auxAcidKw);
  pv.auxPowerIslandKw = Math.round(auxPowerKw);
  pv.auxWtpAndUtilsKw = Math.round(auxWtpKw);
  const totalAuxMw = (auxAcidKw + auxPowerKw + auxWtpKw) / 1000;
  pv.auxPowerMw = totalAuxMw;

  // Emergency Diesel Generator EDG-101 carries plant aux load if running when main gen & grid are off (or shares peak)
  const mainOrGridAux = (turbRunning && genBreakerClosed) || gridBreakerClosed;
  pv.edgPowerKw = edgRunning
    ? mainOrGridAux
      ? Math.min(2500, Math.round(totalAuxMw * 250)) // hot parallel test share
      : Math.min(2500, Math.round(totalAuxMw * 1000))
    : 0;
  const auxSuppliedByMainMw = Math.max(0, totalAuxMw - pv.edgPowerKw / 1000);

  pv.auxBusVoltageKv = auxBusLive ? lag(pv.auxBusVoltageKv, 6.6 - totalAuxMw * 0.012, 2.0, dt) : lag(pv.auxBusVoltageKv, 0, 2.0, dt);
  const tr102Mva = auxSuppliedByMainMw / 0.9;
  pv.tr102LoadPct = clamp((tr102Mva / 8.0) * 100, 0, 140);

  pv.netExportMw = gridBreakerClosed ? pv.generatorPowerMw - auxSuppliedByMainMw : 0;
  const tr101Mva = Math.abs(pv.netExportMw) / Math.max(0.85, pv.powerFactor);
  pv.tr101LoadPct = gridBreakerClosed ? clamp((tr101Mva / 40.0) * 100, 0, 140) : 0;

  // =========================================================================
  // ELECTRICAL UTILIZATION SUBSTATION (132 kV / 33 kV / 11 kV CONSUMERS)
  // =========================================================================
  const cb200Closed = equipment['CB-200']?.status === 'RUNNING';
  const cb201Closed = equipment['CB-201']?.status === 'RUNNING';
  const cb202Closed = equipment['CB-202']?.status === 'RUNNING';
  const cb203Closed = equipment['CB-203']?.status === 'RUNNING';
  const cb204Closed = equipment['CB-204']?.status === 'RUNNING';
  const capOn = equipment['CAP-201']?.status === 'RUNNING';

  const plantExportAvailMw =
    turbRunning && genBreakerClosed && gridBreakerClosed
      ? Math.max(0, pv.generatorPowerMw - pv.auxPowerMw)
      : 0;
  const subBus132Live = plantExportAvailMw > 0.2 || cb200Closed;

  const rawPhosphate = subBus132Live && cb201Closed ? pv.substationTargetPhosphateMw : 0;
  const rawElectrolysis = subBus132Live && cb202Closed ? pv.substationTargetElectrolysisMw : 0;
  const rawTown = subBus132Live && cb203Closed ? pv.substationTargetTownGridMw : 0;
  const rawLoadBank = subBus132Live && cb204Closed ? pv.substationTargetLoadBankMw : 0;

  const rawFeederSum = rawPhosphate + rawElectrolysis + rawTown + rawLoadBank;
  // Islanded microgrid droop if external utility breaker CB-200 is OPEN
  let islandOverloadMw = 0;
  let busScale = subBus132Live ? 1.0 : 0.0;

  if (subBus132Live && !cb200Closed) {
    if (plantExportAvailMw <= 0.1) {
      busScale = 0;
    } else if (rawFeederSum > plantExportAvailMw) {
      islandOverloadMw = rawFeederSum - plantExportAvailMw;
      const ratio = clamp(plantExportAvailMw / Math.max(0.1, rawFeederSum), 0.55, 1.0);
      busScale = ratio;
      // Frequency sags when plant carries overloaded islanded substation
      pv.turbineSpeedRpm = clamp(
        lag(pv.turbineSpeedRpm, 3000 - islandOverloadMw * 26, 2.5, dt),
        2650,
        3120
      );
      pv.generatorFreqHz = pv.turbineSpeedRpm / 60;
    }
  }

  pv.substationPhosphateMw = lag(pv.substationPhosphateMw, rawPhosphate * busScale, 1.5, dt);
  pv.substationElectrolysisMw = lag(pv.substationElectrolysisMw, rawElectrolysis * busScale, 1.5, dt);
  pv.substationTownGridMw = lag(pv.substationTownGridMw, rawTown * busScale, 1.5, dt);
  pv.substationLoadBankMw = lag(pv.substationLoadBankMw, rawLoadBank * busScale, 1.5, dt);

  const feederDeliveredMw =
    pv.substationPhosphateMw +
    pv.substationElectrolysisMw +
    pv.substationTownGridMw +
    pv.substationLoadBankMw;

  const targetPf = capOn ? 0.96 : 0.86;
  pv.substationPowerFactor = lag(pv.substationPowerFactor, subBus132Live ? targetPf : 0, 2.5, dt);

  // Substation transformer copper/core losses (~0.8% of load + no-load core loss)
  const subLossesMw = subBus132Live ? 0.08 + feederDeliveredMw * 0.0045 : 0;
  pv.substationLoadMw = feederDeliveredMw + subLossesMw;

  // Net exchange with external 132 kV utility grid (+ = exporting surplus, - = importing)
  pv.externalGridExchangeMw = cb200Closed ? plantExportAvailMw - pv.substationLoadMw : 0;

  // Busbar voltages & transformer thermal loading
  const mw33 = pv.substationPhosphateMw + pv.substationElectrolysisMw;
  const mw11 = pv.substationTownGridMw + pv.substationLoadBankMw;
  const pfSafe = Math.max(0.8, pv.substationPowerFactor);
  const mva33 = mw33 / pfSafe;
  const mva11 = mw11 / pfSafe;

  pv.substationTr201LoadPct = clamp((mva33 / 30.0) * 100, 0, 150);
  pv.substationTr202LoadPct = clamp((mva11 / 20.0) * 100, 0, 150);

  const target33Kv = subBus132Live
    ? clamp(33.0 * (cb200Closed ? 1 - (pv.substationTr201LoadPct - 60) * 0.0005 : busScale) + (capOn ? 0.25 : -0.45), 24.0, 35.5)
    : 0;
  const target11Kv = subBus132Live
    ? clamp(11.0 * (cb200Closed ? 1 - (pv.substationTr202LoadPct - 30) * 0.0005 : busScale), 8.0, 11.8)
    : 0;

  pv.substationBus33Kv = lag(pv.substationBus33Kv, target33Kv, 2.0, dt);
  pv.substationBus11Kv = lag(pv.substationBus11Kv, target11Kv, 2.0, dt);

  // 3-phase line current I = S (kVA) / (sqrt(3) * V_LL (kV))
  pv.substationCurrent33KvA =
    pv.substationBus33Kv > 5
      ? lag(pv.substationCurrent33KvA, (mva33 * 1000) / (Math.sqrt(3) * pv.substationBus33Kv), 1.5, dt)
      : lag(pv.substationCurrent33KvA, 0, 1.5, dt);

  const trFanFault = hasFault('FAULT_TR201_COOLING');
  const loadRatioSq = Math.pow(pv.substationTr201LoadPct / 100, 2);
  const targetOilTemp = subBus132Live
    ? 34 + loadRatioSq * (trFanFault ? 92 : 44) + (trFanFault ? 26 : 0)
    : 30;
  pv.substationTr201OilTempC = lag(pv.substationTr201OilTempC, clamp(targetOilTemp, 25, 118), 12.0, dt);

  pv.substationDeliveredMwh += feederDeliveredMw * dtHours;
  pv.substationDailyMwh += feederDeliveredMw * dtHours;

  // =========================================================================
  // COMBINED PLANT ENERGY BALANCE & KPIs
  // =========================================================================
  pv.totalChemicalInputMw = pv.combustionHeatMw + pv.conversionHeatMw + pv.absorptionHeatMw;
  pv.stackHeatLossMw = mGasFurnaceKgS > 0.5 ? clamp(mGasFurnaceKgS * 1.01 * (78 - 25) / 1000 + 1.8, 0, 15) : 0;
  pv.radiationLossMw = clamp(pv.totalChemicalInputMw - pv.steamHeatRecoveryMw - pv.absorptionHeatMw - pv.stackHeatLossMw, 0, 12);

  pv.energyRecoveryPct =
    pv.totalChemicalInputMw > 1
      ? clamp((pv.steamHeatRecoveryMw / pv.totalChemicalInputMw) * 100, 0, 88)
      : 0;
  pv.rankineEffPct =
    pv.steamHeatRecoveryMw > 1
      ? clamp((pv.generatorPowerMw / pv.steamHeatRecoveryMw) * 100, 0, 44)
      : 0;
  pv.combinedThermalEffPct =
    pv.totalChemicalInputMw > 1
      ? clamp((pv.generatorPowerMw / pv.totalChemicalInputMw) * 100, 0, 35)
      : 0;

  pv.specificEnergyKwhPerT =
    pv.acidProdTph > 1 ? (pv.generatorPowerMw * 1000) / pv.acidProdTph : 0;
  pv.specificSteamTPerT =
    pv.acidProdTph > 1 ? pv.steamFlowTph / pv.acidProdTph : 0;

  // Availability metric based on healthy uptime vs ESD/faults
  const activeFaultCount = faults.filter((f) => f.active).length;
  const uptimeSec = state.uptimeSec + (sequenceMode !== 'ESD' && pv.acidProdTph > 20 ? dt : 0);
  pv.plantAvailabilityPct = clamp(
    (uptimeSec / Math.max(1, simTimeSec)) * 100 - activeFaultCount * 0.8,
    0,
    100
  );

  // =========================================================================
  // UPDATE INSTRUMENTATION TAGS
  // =========================================================================
  const tagValues: Record<string, number> = {
    'TT-100': pv.sulfurTankTemp,
    'TT-101': pv.furnaceTemp,
    'TT-102': pv.sulfurMeltTemp,
    'TT-201': pv.whbGasOutTemp,
    'TT-202': pv.mainSteamTempC,
    'TT-301': pv.bed1OutTemp,
    'TT-302': pv.bed2OutTemp,
    'TT-303': pv.bed3OutTemp,
    'TT-304': pv.bed4OutTemp,
    'TT-401': pv.ipatAcidOutTemp,
    'TT-501': pv.cwInletTempC,
    'PT-101': pv.furnacePressureKpa,
    'PT-201': pv.steamDrumPressureBar,
    'PT-301': pv.mainSteamPressureBar,
    'PT-501': pv.condenserPressureBar,
    'PDT-301': pv.converterDpKpa,
    'FT-101': pv.sulfurFlowTph,
    'FT-201': pv.airFlowKnm3h,
    'FT-301': pv.steamFlowTph,
    'FT-302': pv.bfwFlowTph,
    'FT-401': pv.ipatAcidFlowM3h,
    'FT-502': pv.cwFlowM3h,
    'LT-101': pv.sulfurTankLevel,
    'LT-201': pv.steamDrumLevelPct,
    'LT-301': pv.acidTankLevelPct,
    'AT-101': pv.so2ConcPct,
    'AT-201': pv.so3ConcPct,
    'AT-202': pv.overallConvPct,
    'AT-301': pv.acidConcPct,
    'ST-501': pv.turbineSpeedRpm,
    'VT-501': pv.turbineVibrationMmS,
    'WT-501': pv.generatorPowerMw,
    'WT-601': pv.substationLoadMw,
    'IT-601': pv.substationCurrent33KvA,
    'TT-601': pv.substationTr201OilTempC,
    'ET-601': pv.substationBus33Kv,
    'FT-601': pv.rawWaterFlowM3h,
    'PT-602': pv.roFeedPressureBar,
    'AT-601': pv.dmWaterConductivityUsCm,
    'LT-601': pv.dmTankLevelPct,
    'TT-602': pv.coolingTowerBasinTempC,
  };

  const instruments: Record<string, InstrumentTag> = { ...state.instruments };
  for (const tag of Object.keys(instruments)) {
    const inst = instruments[tag];
    const val = tagValues[tag] ?? inst.value;
    const alarmState = evalAlarmState(inst, val);
    const history = recordSample
      ? inst.history.length >= 30
        ? [...inst.history.slice(1), Number(val.toFixed(inst.decimals))]
        : [...inst.history, Number(val.toFixed(inst.decimals))]
      : inst.history;
    instruments[tag] = { ...inst, value: val, alarmState, history };
  }

  // =========================================================================
  // ALARM MANAGEMENT ENGINE (ISA-18.2 priorities + history)
  // =========================================================================
  const checks = [
    makeAlarmSpec('ALM_ESD', 'ESD-001', 'Safety System', 'Emergency Shutdown (ESD) active', 'CRITICAL', sequenceMode === 'ESD', 'TRIPPED', 'NORMAL'),
    makeAlarmSpec('ALM_FURN_HH', 'TT-101', 'Sulfur Combustion', 'High-High furnace outlet temperature', 'CRITICAL', pv.furnaceTemp >= 1160, `${fmt(pv.furnaceTemp, 1)} °C`, '≥ 1160 °C'),
    makeAlarmSpec('ALM_FURN_HI', 'TT-101', 'Sulfur Combustion', 'High furnace outlet temperature', 'HIGH', pv.furnaceTemp >= 1110 && pv.furnaceTemp < 1160, `${fmt(pv.furnaceTemp, 1)} °C`, '≥ 1110 °C'),
    makeAlarmSpec('ALM_AIR_LL', 'FT-201', 'Sulfur Combustion', 'Low-Low combustion air flow', 'CRITICAL', pv.airFlowKnm3h <= 95 && pv.sulfurFlowTph > 2, `${fmt(pv.airFlowKnm3h, 1)} kNm³/h`, '≤ 95 kNm³/h'),
    makeAlarmSpec('ALM_AIR_LO', 'FT-201', 'Sulfur Combustion', 'Low combustion air flow', 'HIGH', pv.airFlowKnm3h <= 125 && pv.airFlowKnm3h > 95 && sequenceMode === 'NORMAL', `${fmt(pv.airFlowKnm3h, 1)} kNm³/h`, '≤ 125 kNm³/h'),
    makeAlarmSpec('ALM_SO2_HI', 'AT-101', 'Sulfur Combustion', 'High SO₂ gas concentration (excess sulfur)', 'HIGH', pv.so2ConcPct >= 12.6, `${fmt(pv.so2ConcPct, 2)} %`, '≥ 12.6 %'),
    makeAlarmSpec('ALM_DRUM_P_HH', 'PT-201', 'Waste Heat Recovery', 'High steam drum pressure', 'CRITICAL', pv.steamDrumPressureBar >= 47.0, `${fmt(pv.steamDrumPressureBar, 2)} bar`, '≥ 47.0 bar'),
    makeAlarmSpec('ALM_DRUM_L_LL', 'LT-201', 'Waste Heat Recovery', 'Low-Low steam drum water level', 'CRITICAL', pv.steamDrumLevelPct <= 22, `${fmt(pv.steamDrumLevelPct, 1)} %`, '≤ 22.0 %'),
    makeAlarmSpec('ALM_DRUM_L_LO', 'LT-201', 'Waste Heat Recovery', 'Low steam drum water level', 'HIGH', pv.steamDrumLevelPct <= 34 && pv.steamDrumLevelPct > 22, `${fmt(pv.steamDrumLevelPct, 1)} %`, '≤ 34.0 %'),
    makeAlarmSpec('ALM_DRUM_L_HI', 'LT-201', 'Waste Heat Recovery', 'High steam drum water level', 'MEDIUM', pv.steamDrumLevelPct >= 72, `${fmt(pv.steamDrumLevelPct, 1)} %`, '≥ 72.0 %'),
    makeAlarmSpec('ALM_CONV_LO', 'AT-202', 'Catalytic Conversion', 'Low overall SO₂ conversion efficiency', 'MEDIUM', pv.overallConvPct < 98.8 && pv.sulfurFlowTph > 5, `${fmt(pv.overallConvPct, 2)} %`, '< 98.8 %'),
    makeAlarmSpec('ALM_CONV_DP', 'PDT-301', 'Catalytic Conversion', 'High catalytic converter pressure drop', 'MEDIUM', pv.converterDpKpa >= 26, `${fmt(pv.converterDpKpa, 1)} kPa`, '≥ 26.0 kPa'),
    makeAlarmSpec('ALM_BED1_HI', 'TT-301', 'Catalytic Conversion', 'High catalyst Bed 1 outlet temperature', 'HIGH', pv.bed1OutTemp >= 628, `${fmt(pv.bed1OutTemp, 1)} °C`, '≥ 628 °C'),
    makeAlarmSpec('ALM_ACID_FLOW_LO', 'FT-401', 'Absorption System', 'Low IPAT acid circulation flow', 'HIGH', pv.ipatAcidFlowM3h <= 850 && pv.sulfurFlowTph > 2, `${fmt(pv.ipatAcidFlowM3h, 0)} m³/h`, '≤ 850 m³/h'),
    makeAlarmSpec('ALM_ACID_CONC_LO', 'AT-301', 'Absorption System', 'Low H₂SO₄ product concentration', 'HIGH', pv.acidConcPct <= 97.9, `${fmt(pv.acidConcPct, 2)} wt%`, '≤ 97.9 wt%'),
    makeAlarmSpec('ALM_ACID_CONC_HI', 'AT-301', 'Absorption System', 'High H₂SO₄ concentration (mist risk)', 'MEDIUM', pv.acidConcPct >= 99.15, `${fmt(pv.acidConcPct, 2)} wt%`, '≥ 99.15 wt%'),
    makeAlarmSpec('ALM_ACID_TK_HI', 'LT-301', 'Acid Storage', 'High product acid storage tank level', 'MEDIUM', pv.acidTankLevelPct >= 82, `${fmt(pv.acidTankLevelPct, 1)} %`, '≥ 82.0 %'),
    makeAlarmSpec('ALM_SULF_TEMP', 'TT-100', 'Sulfur Handling', 'Sulfur tank temp outside optimal window', 'MEDIUM', pv.sulfurTankTemp < 124 || pv.sulfurTankTemp > 153, `${fmt(pv.sulfurTankTemp, 1)} °C`, '124–153 °C'),
    makeAlarmSpec('ALM_SULF_PUMP', 'P-101A', 'Sulfur Handling', 'Primary sulfur pump P-101A faulted', 'HIGH', equipment['P-101A'].status === 'FAULTED', 'FAULTED', 'RUN'),
    makeAlarmSpec('ALM_BFW_PUMP', 'P-201A', 'Steam Generation', 'Primary BFW pump P-201A faulted', 'CRITICAL', equipment['P-201A'].status === 'FAULTED', 'FAULTED', 'RUN'),
    makeAlarmSpec('ALM_TURB_VIB_HH', 'VT-501', 'Turbine & Generator', 'High turbine bearing vibration', 'CRITICAL', pv.turbineVibrationMmS >= 5.5, `${fmt(pv.turbineVibrationMmS, 2)} mm/s`, '≥ 5.5 mm/s'),
    makeAlarmSpec('ALM_COND_P_HI', 'PT-501', 'Turbine & Generator', 'High condenser backpressure (poor vacuum)', 'HIGH', pv.condenserPressureBar >= 0.12 && turbRunning, `${fmt(pv.condenserPressureBar, 3)} bar(a)`, '≥ 0.120 bar'),
    makeAlarmSpec('ALM_CW_TEMP_HI', 'TT-501', 'Turbine & Generator', 'Elevated cooling water inlet temperature', 'LOW', pv.cwInletTempC >= 30, `${fmt(pv.cwInletTempC, 1)} °C`, '≥ 30.0 °C'),
    makeAlarmSpec('ALM_TR201_OVERLOAD', 'TT-601', 'Power Substation', 'Substation TR-201 high transformer oil temperature', 'HIGH', pv.substationTr201OilTempC >= 85, `${fmt(pv.substationTr201OilTempC, 1)} °C`, '≥ 85.0 °C'),
    makeAlarmSpec('ALM_SUB_UNDERVOLT', 'ET-601', 'Power Substation', 'Substation 33 kV bus undervoltage', 'HIGH', subBus132Live && pv.substationBus33Kv <= 30.8, `${fmt(pv.substationBus33Kv, 2)} kV`, '≤ 30.8 kV'),
    makeAlarmSpec('ALM_ISLAND_OVERLOAD', 'WT-601', 'Power Substation', 'Islanded substation demand exceeds generator capacity', 'CRITICAL', !cb200Closed && islandOverloadMw > 0.3, `${fmt(rawFeederSum, 1)} MW req`, `≤ ${fmt(plantExportAvailMw, 1)} MW`),
    makeAlarmSpec('ALM_DM_COND_HI', 'AT-601', 'Water Treatment', 'High DM water conductivity (RO membrane breakthrough)', 'HIGH', pv.dmWaterConductivityUsCm >= 0.45, `${fmt(pv.dmWaterConductivityUsCm, 2)} µS/cm`, '≥ 0.45 µS/cm'),
    makeAlarmSpec('ALM_DM_TANK_LO', 'LT-601', 'Water Treatment', 'Low DM water storage tank level', 'HIGH', pv.dmTankLevelPct <= 25, `${fmt(pv.dmTankLevelPct, 1)} %`, '≤ 25.0 %'),
    makeAlarmSpec('ALM_CT_TEMP_HI', 'TT-602', 'Water Treatment', 'High Cooling Tower CT-501 basin temperature', 'MEDIUM', pv.coolingTowerBasinTempC >= 30.5, `${fmt(pv.coolingTowerBasinTempC, 1)} °C`, '≥ 30.5 °C'),
  ];

  const nowText = fmtTimestampNow();
  let alarms: AlarmEvent[] = [...state.alarms];

  for (const c of checks) {
    const activeIdx = alarms.findIndex((a) => a.code === c.code && a.active);
    if (c.condition) {
      if (activeIdx === -1) {
        alarms.unshift({
          id: `${c.code}-${Math.round(simTimeSec * 10)}-${Math.random().toString(36).slice(2, 6)}`,
          code: c.code,
          tag: c.tag,
          section: c.section,
          message: c.message,
          priority: c.priority,
          valueText: c.valueText,
          limitText: c.limitText,
          timestamp: nowText,
          simTimeSec,
          active: true,
          acknowledged: false,
        });
      } else {
        alarms[activeIdx] = {
          ...alarms[activeIdx],
          valueText: c.valueText,
        };
      }
    } else if (activeIdx !== -1) {
      alarms[activeIdx] = {
        ...alarms[activeIdx],
        active: false,
        clearedTimestamp: nowText,
      };
    }
  }

  if (alarms.length > 140) {
    alarms = alarms.slice(0, 140);
  }

  // =========================================================================
  // HISTORICAL TREND RECORDING
  // =========================================================================
  let history = state.history;
  if (recordSample) {
    const pt = {
      simTimeSec: Math.round(simTimeSec),
      label: fmtTimeLabel(simTimeSec),
      furnaceTemp: Number(pv.furnaceTemp.toFixed(1)),
      whbOutTemp: Number(pv.whbGasOutTemp.toFixed(1)),
      bed1Temp: Number(pv.bed1OutTemp.toFixed(1)),
      bed4Temp: Number(pv.bed4OutTemp.toFixed(1)),
      so2Conc: Number(pv.so2ConcPct.toFixed(2)),
      overallConv: Number(pv.overallConvPct.toFixed(2)),
      steamPressure: Number(pv.mainSteamPressureBar.toFixed(2)),
      steamTemp: Number(pv.mainSteamTempC.toFixed(1)),
      steamFlow: Number(pv.steamFlowTph.toFixed(1)),
      drumLevel: Number(pv.steamDrumLevelPct.toFixed(1)),
      turbineSpeed: Number(pv.turbineSpeedRpm.toFixed(1)),
      powerMw: Number(pv.generatorPowerMw.toFixed(2)),
      substationLoadMw: Number(pv.substationLoadMw.toFixed(2)),
      roPermeateFlowM3h: Number(pv.roPermeateFlowM3h.toFixed(1)),
      dmConductivity: Number(pv.dmWaterConductivityUsCm.toFixed(2)),
      condenserPressure: Number(pv.condenserPressureBar.toFixed(3)),
      acidConc: Number(pv.acidConcPct.toFixed(2)),
      acidFlow: Number(pv.ipatAcidFlowM3h.toFixed(0)),
      acidProdTpd: Number(pv.acidProdTpd.toFixed(1)),
      sulfurFlow: Number(pv.sulfurFlowTph.toFixed(2)),
      airFlow: Number(pv.airFlowKnm3h.toFixed(1)),
    };
    history = history.length >= 180 ? [...history.slice(1), pt] : [...history, pt];
  }

  return {
    ...state,
    sequenceMode,
    simTimeSec,
    pv,
    equipment,
    instruments,
    pids,
    alarms,
    history,
    uptimeSec,
    totalTicks,
  };
}
