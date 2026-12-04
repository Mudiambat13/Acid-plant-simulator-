export type ScreenId =
  | 'overview'
  | 'sulfur-handling'
  | 'sulfur-furnace'
  | 'whb'
  | 'converter'
  | 'absorption'
  | 'acid-storage'
  | 'steam-generation'
  | 'turbine-generator'
  | 'electrical'
  | 'substation'
  | 'water-treatment'
  | 'instrumentation'
  | 'pid-control'
  | 'alarms'
  | 'trends'
  | 'reports'
  | 'energy-balance';

export type SimRunState = 'RUNNING' | 'PAUSED' | 'STOPPED';
export type OperatingMode = 'AUTO' | 'MANUAL' | 'TRAINING';
export type SequenceMode = 'NORMAL' | 'STARTUP' | 'SHUTDOWN' | 'ESD';

export type EquipmentStatus = 'RUNNING' | 'STOPPED' | 'STANDBY' | 'FAULTED' | 'TRIPPED';
export type EquipmentKind =
  | 'tank'
  | 'pump'
  | 'valve'
  | 'filter'
  | 'blower'
  | 'furnace'
  | 'boiler'
  | 'drum'
  | 'exchanger'
  | 'converter'
  | 'tower'
  | 'turbine'
  | 'generator'
  | 'condenser'
  | 'deaerator'
  | 'transformer'
  | 'breaker'
  | 'capacitor'
  | 'load'
  | 'ro_skid'
  | 'cooling_tower'
  | 'diesel_gen';

export interface EquipmentItem {
  id: string;
  tag: string;
  name: string;
  section: string;
  screen: ScreenId;
  kind: EquipmentKind;
  status: EquipmentStatus;
  /** True for breakers, pumps, blowers that can be started/stopped */
  controllable: boolean;
  /** For valves: 0–100% open */
  position?: number;
  /** Associated PID loop tag if modulated */
  pidId?: string;
  /** Power draw in kW when running (negative for generator) */
  ratedPowerKw: number;
  /** Accumulated operating hours (simulated) */
  runHours: number;
  /** Equipment health 0–100% */
  health: number;
  /** Failure fault flag */
  faultReason?: string;
  /** Engineering design summary */
  designSpec: string;
}

export type InstrumentCategory = 'Temperature' | 'Pressure' | 'Flow' | 'Level' | 'Analyzer' | 'Speed' | 'Vibration' | 'Power';
export type AlarmPriority = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
export type InstrumentAlarmState = 'NORMAL' | 'LOW' | 'HIGH' | 'LO_LO' | 'HI_HI';

export interface InstrumentTag {
  tag: string;
  name: string;
  section: string;
  category: InstrumentCategory;
  unit: string;
  decimals: number;
  value: number;
  minRange: number;
  maxRange: number;
  loLo?: number;
  lo?: number;
  hi?: number;
  hiHi?: number;
  alarmState: InstrumentAlarmState;
  history: number[];
}

export interface PidController {
  id: string;
  name: string;
  section: string;
  pvTag: string;
  pvUnit: string;
  cvTag: string;
  cvLabel: string;
  mode: 'AUTO' | 'MANUAL';
  setpoint: number;
  minSp: number;
  maxSp: number;
  kp: number;
  ti: number; // Integral time (seconds)
  td: number; // Derivative time (seconds)
  reverseActing: boolean;
  pv: number;
  output: number; // 0–100 %
  integral: number;
  prevError: number;
  pTerm: number;
  iTerm: number;
  dTerm: number;
  history: Array<{ t: number; sp: number; pv: number; op: number }>;
}

export interface AlarmEvent {
  id: string;
  code: string;
  tag: string;
  section: string;
  message: string;
  priority: AlarmPriority;
  valueText: string;
  limitText: string;
  timestamp: string;
  simTimeSec: number;
  active: boolean;
  acknowledged: boolean;
  ackTimestamp?: string;
  clearedTimestamp?: string;
}

export interface FaultScenario {
  id: string;
  name: string;
  section: string;
  description: string;
  active: boolean;
  severity: AlarmPriority;
  targetTag: string;
}

export interface ProcessVariables {
  // Section A: Sulfur Handling
  sulfurTankLevel: number;       // % (0-100) LT-101
  sulfurTankTemp: number;        // °C TT-100
  sulfurMeltTemp: number;        // °C TT-102
  sulfurFilterDp: number;        // kPa PDT-101
  sulfurFlowTph: number;         // t/h FT-101
  sulfurViscosityCp: number;     // cP
  sulfurFeedSupplyTph: number;   // External truck/melter refill rate t/h

  // Section B: Sulfur Combustion
  airInletTemp: number;          // °C
  airPreheaterTemp: number;      // °C TT-103
  airFilterDp: number;           // kPa PDT-102
  airFlowKnm3h: number;          // kNm³/h FT-201
  furnaceTemp: number;           // °C TT-101
  furnacePressureKpa: number;    // kPa(g) PT-101
  so2ConcPct: number;            // % vol AT-101
  o2FurnaceOutPct: number;       // % vol AT-102
  combustionHeatMw: number;      // MWth

  // Section C: Waste Heat Recovery
  whbGasInTemp: number;          // °C
  whbGasOutTemp: number;         // °C TT-201
  whbHeatMw: number;             // MWth
  superheaterHeatMw: number;     // MWth
  economizerHeatMw: number;      // MWth
  steamDrumPressureBar: number;  // bar(g) PT-201
  steamDrumLevelPct: number;     // % LT-201
  steamDrumTempC: number;        // °C (saturation)
  mainSteamPressureBar: number;  // bar(g) PT-301
  mainSteamTempC: number;        // °C TT-202
  steamFlowTph: number;          // t/h FT-301
  bfwFlowTph: number;            // t/h FT-302
  bfwTempC: number;              // °C TT-203
  blowdownFlowTph: number;       // t/h
  steamBypassPct: number;        // % relief/dump

  // Section D: Catalytic Conversion (4-Bed 3+1 DCDA)
  bed1InTemp: number;            // °C
  bed1OutTemp: number;           // °C TT-301
  bed2InTemp: number;            // °C
  bed2OutTemp: number;           // °C TT-302
  bed3InTemp: number;            // °C
  bed3OutTemp: number;           // °C TT-303
  bed4InTemp: number;            // °C
  bed4OutTemp: number;           // °C TT-304
  bed1ConvPct: number;           // % cumulative
  bed2ConvPct: number;           // % cumulative
  bed3ConvPct: number;           // % cumulative
  overallConvPct: number;        // % AT-202
  so3ConcPct: number;            // % vol entering IPAT AT-201
  stackSo2Ppm: number;           // ppmv AT-203
  converterGasFlowKnm3h: number; // kNm³/h
  converterDpKpa: number;        // kPa PDT-301
  catalystActivityPct: number;   // %
  conversionHeatMw: number;      // MWth

  // Section E: Double Absorption
  ipatAcidFlowM3h: number;       // m³/h FT-401
  fatAcidFlowM3h: number;        // m³/h FT-402
  ipatAcidInTemp: number;        // °C
  ipatAcidOutTemp: number;       // °C TT-401
  fatAcidInTemp: number;         // °C
  fatAcidOutTemp: number;        // °C TT-402
  acidConcPct: number;           // wt% H2SO4 AT-301
  dilutionWaterTph: number;      // t/h FT-403
  ipatDpKpa: number;             // kPa PDT-401
  fatDpKpa: number;              // kPa PDT-402
  absorptionEffPct: number;      // % AT-302
  absorptionHeatMw: number;      // MWth rejected to cooling water

  // Section F: Final Product Storage (4 Tanks + 3 Truck Loading Bays)
  acidProdTph: number;           // t/h (98.5% basis)
  acidProdTpd: number;           // t/day equivalent rate
  sulfurConsTpd: number;         // t/day equivalent rate
  acidTankLevelPct: number;      // % LT-301 (4-tank average)
  acidTank1LevelPct: number;     // % TK-301 level
  acidTank2LevelPct: number;     // % TK-302 level
  acidTank3LevelPct: number;     // % TK-303 level
  acidTank4LevelPct: number;     // % TK-304 level
  acidTankTempC: number;         // °C
  acidLoadingFlowTph: number;    // t/h total outbound dispatch (Bay 1 + 2 + 3)
  bay1LoadingFlowTph: number;    // t/h Truck Loading Bay 1 (XV-401)
  bay2LoadingFlowTph: number;    // t/h Truck Loading Bay 2 (XV-402)
  bay3LoadingFlowTph: number;    // t/h Truck Loading Bay 3 (XV-403)
  dailyAcidProdTonnes: number;   // tonnes accumulated today
  totalAcidProdTonnes: number;   // cumulative tonnes
  dailySulfurTonnes: number;     // tonnes accumulated today

  // Thermal Power Plant (Rankine Cycle)
  turbineSpeedRpm: number;       // RPM ST-501
  turbineEffPct: number;         // % isentropic
  turbineExhaustTempC: number;   // °C
  turbineVibrationMmS: number;   // mm/s RMS VT-501
  generatorPowerMw: number;      // MWe gross WT-501
  generatorEffPct: number;       // %
  generatorFreqHz: number;       // Hz FT-501
  generatorVoltageKv: number;    // kV
  powerFactor: number;           // cos phi
  gridVoltageKv: number;         // kV (132 kV bus)
  auxPowerMw: number;            // MWe internal consumption
  auxAcidPlantKw: number;        // kW Acid section motors (blower, sulfur & acid pumps)
  auxPowerIslandKw: number;      // kW Steam/turbine motors (BFW, CW, condenser, CT fans)
  auxWtpAndUtilsKw: number;      // kW Water treatment & SCADA/utilities
  auxBusVoltageKv: number;       // kV 6.6 kV auxiliary switchgear bus
  edgPowerKw: number;            // kW Emergency diesel generator output
  tr101LoadPct: number;          // % MVA loading on TR-101 (40 MVA)
  tr102LoadPct: number;          // % MVA loading on TR-102 (8 MVA)
  netExportMw: number;           // MWe exported to grid
  condenserPressureBar: number;  // bar(a) PT-501
  condenserHeatMw: number;       // MWth rejected
  cwInletTempC: number;          // °C TT-501
  cwOutletTempC: number;         // °C TT-502
  cwFlowM3h: number;             // m³/h FT-502
  deaeratorPressureBar: number;  // bar(a)
  deaeratorTempC: number;        // °C
  deaeratorLevelPct: number;     // %
  energyGeneratedMwh: number;    // cumulative MWh
  dailyEnergyMwh: number;        // today MWh

  // Water Treatment Plant (Clarifier, RO, Demineralizer & Cooling Tower)
  rawWaterFlowM3h: number;       // m³/h FT-601 raw water intake
  clarifierLevelPct: number;     // % TK-601 filtered water tank
  roFeedPressureBar: number;     // bar(g) PT-602 RO high-pressure feed
  roPermeateFlowM3h: number;     // m³/h DM/RO permeate produced
  roRejectFlowM3h: number;       // m³/h brine reject
  dmWaterConductivityUsCm: number; // µS/cm AT-601 polisher outlet conductivity
  dmTankLevelPct: number;        // % LT-601 DM water storage tank TK-602
  dmSupplyTph: number;           // t/h DM water sent to Deaerator makeup + Acid dilution
  cwMakeupM3h: number;           // m³/h cooling tower evaporation + blowdown makeup
  cwBlowdownM3h: number;         // m³/h cooling tower blowdown
  coolingTowerBasinTempC: number; // °C TT-602 CT-501 basin temp
  roTargetRatePct: number;       // % operator target RO production rate (0-100%)

  // Electrical Utilization Substation (132 kV / 33 kV / 11 kV Consumer Station)
  substationLoadMw: number;            // MWe total consumed by substation feeders + losses
  substationTargetPhosphateMw: number; // MW demand setpoint Feeder 1 (33 kV)
  substationTargetElectrolysisMw: number; // MW demand setpoint Feeder 2 (33 kV)
  substationTargetTownGridMw: number;  // MW demand setpoint Feeder 3 (11 kV)
  substationTargetLoadBankMw: number;  // MW demand setpoint Feeder 4 (11 kV)
  substationPhosphateMw: number;       // MW actual delivered Feeder 1
  substationElectrolysisMw: number;    // MW actual delivered Feeder 2
  substationTownGridMw: number;        // MW actual delivered Feeder 3
  substationLoadBankMw: number;        // MW actual delivered Feeder 4
  substationBus33Kv: number;           // kV 33 kV busbar
  substationBus11Kv: number;           // kV 11 kV busbar
  substationCurrent33KvA: number;      // A 33 kV main feeder current
  substationPowerFactor: number;       // cos phi at substation
  substationTr201LoadPct: number;      // % MVA rating TR-201 (30 MVA)
  substationTr201OilTempC: number;     // °C TT-601 oil temperature
  substationTr202LoadPct: number;      // % MVA rating TR-202 (20 MVA)
  externalGridExchangeMw: number;      // MW (+ export surplus to utility grid, - import)
  substationDeliveredMwh: number;      // cumulative MWh delivered to consumers
  substationDailyMwh: number;          // today MWh delivered to consumers

  // Combined Plant KPIs & Energy Balance
  totalChemicalInputMw: number;  // MWth (S->SO2 + SO2->SO3 + SO3->H2SO4)
  steamHeatRecoveryMw: number;   // MWth transferred to Rankine cycle
  energyRecoveryPct: number;     // % chemical energy captured in steam
  rankineEffPct: number;         // % gross MWe / steam heat input
  combinedThermalEffPct: number; // % gross MWe / total chemical input
  stackHeatLossMw: number;       // MWth
  radiationLossMw: number;       // MWth
  specificEnergyKwhPerT: number; // kWh generated per tonne H2SO4
  specificSteamTPerT: number;    // t steam per tonne H2SO4
  plantAvailabilityPct: number;  // %

  // External Disturbances
  ambientCwTempBiasC: number;    // °C operator/training disturbance
  sulfurFeedCoilTempSp: number;  // °C sulfur tank heater SP
  acidLoadingTargetTph: number;  // t/h target dispatch rate
  startupStep: number;           // 0–5 progress indicator
  startupLabel: string;
}

export interface HistoryPoint {
  simTimeSec: number;
  label: string;
  furnaceTemp: number;
  whbOutTemp: number;
  bed1Temp: number;
  bed4Temp: number;
  so2Conc: number;
  overallConv: number;
  steamPressure: number;
  steamTemp: number;
  steamFlow: number;
  drumLevel: number;
  turbineSpeed: number;
  powerMw: number;
  substationLoadMw: number;
  roPermeateFlowM3h: number;
  dmConductivity: number;
  condenserPressure: number;
  acidConc: number;
  acidFlow: number;
  acidProdTpd: number;
  sulfurFlow: number;
  airFlow: number;
}

export interface SimState {
  runState: SimRunState;
  operatingMode: OperatingMode;
  sequenceMode: SequenceMode;
  simSpeed: number; // 1, 2, 5, 10
  simTimeSec: number;
  pv: ProcessVariables;
  equipment: Record<string, EquipmentItem>;
  instruments: Record<string, InstrumentTag>;
  pids: Record<string, PidController>;
  alarms: AlarmEvent[];
  faults: FaultScenario[];
  history: HistoryPoint[];
  uptimeSec: number;
  totalTicks: number;
}
