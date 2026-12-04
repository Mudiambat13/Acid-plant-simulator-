import {
  EquipmentItem,
  FaultScenario,
  HistoryPoint,
  InstrumentTag,
  PidController,
  ProcessVariables,
  SimState,
} from '../types/simulation';
import { fmtTimeLabel } from '../utils/format';

function makeSpark(base: number, jitter = 0, len = 28): number[] {
  const arr: number[] = [];
  for (let i = 0; i < len; i++) {
    const wave = Math.sin(i * 0.45) * jitter * 0.6 + Math.cos(i * 0.9) * jitter * 0.4;
    arr.push(Number((base + wave).toFixed(3)));
  }
  return arr;
}

export function createInitialPV(): ProcessVariables {
  return {
    // Section A: Sulfur Handling
    sulfurTankLevel: 68.4,
    sulfurTankTemp: 136.0,
    sulfurMeltTemp: 141.5,
    sulfurFilterDp: 18.2,
    sulfurFlowTph: 26.95,
    sulfurViscosityCp: 8.6,
    sulfurFeedSupplyTph: 27.0,

    // Section B: Sulfur Combustion
    airInletTemp: 28.0,
    airPreheaterTemp: 92.0,
    airFilterDp: 1.4,
    airFlowKnm3h: 168.0,
    furnaceTemp: 1054.8,
    furnacePressureKpa: 36.4,
    so2ConcPct: 11.2,
    o2FurnaceOutPct: 9.75,
    combustionHeatMw: 69.3,

    // Section C: Waste Heat Recovery
    whbGasInTemp: 1054.8,
    whbGasOutTemp: 420.5,
    whbHeatMw: 46.8,
    superheaterHeatMw: 16.4,
    economizerHeatMw: 19.6,
    steamDrumPressureBar: 43.4,
    steamDrumLevelPct: 50.2,
    steamDrumTempC: 256.4,
    mainSteamPressureBar: 42.0,
    mainSteamTempC: 430.2,
    steamFlowTph: 105.2,
    bfwFlowTph: 106.8,
    bfwTempC: 105.4,
    blowdownFlowTph: 1.6,
    steamBypassPct: 0.0,

    // Section D: Catalytic Conversion
    bed1InTemp: 420.5,
    bed1OutTemp: 604.2,
    bed2InTemp: 441.0,
    bed2OutTemp: 518.6,
    bed3InTemp: 434.0,
    bed3OutTemp: 459.4,
    bed4InTemp: 421.0,
    bed4OutTemp: 434.1,
    bed1ConvPct: 62.8,
    bed2ConvPct: 86.9,
    bed3ConvPct: 95.4,
    overallConvPct: 99.68,
    so3ConcPct: 10.72,
    stackSo2Ppm: 358,
    converterGasFlowKnm3h: 168.0,
    converterDpKpa: 19.8,
    catalystActivityPct: 98.5,
    conversionHeatMw: 22.9,

    // Section E: Double Absorption
    ipatAcidFlowM3h: 1150.0,
    fatAcidFlowM3h: 640.0,
    ipatAcidInTemp: 76.2,
    ipatAcidOutTemp: 106.4,
    fatAcidInTemp: 72.0,
    fatAcidOutTemp: 82.8,
    acidConcPct: 98.5,
    dilutionWaterTph: 16.2,
    ipatDpKpa: 3.8,
    fatDpKpa: 2.9,
    absorptionEffPct: 99.94,
    absorptionHeatMw: 30.8,

    // Section F: Final Product Storage (4 Tanks + 3 Truck Loading Bays)
    acidProdTph: 83.4,
    acidProdTpd: 2001.6,
    sulfurConsTpd: 646.8,
    acidTankLevelPct: 54.6,
    acidTank1LevelPct: 58.4,
    acidTank2LevelPct: 55.2,
    acidTank3LevelPct: 52.8,
    acidTank4LevelPct: 52.0,
    acidTankTempC: 42.5,
    acidLoadingFlowTph: 78.0,
    bay1LoadingFlowTph: 27.0,
    bay2LoadingFlowTph: 26.0,
    bay3LoadingFlowTph: 25.0,
    dailyAcidProdTonnes: 642.5,
    totalAcidProdTonnes: 48290.0,
    dailySulfurTonnes: 207.8,

    // Thermal Power Plant (Rankine Cycle)
    turbineSpeedRpm: 3000.0,
    turbineEffPct: 82.1,
    turbineExhaustTempC: 41.5,
    turbineVibrationMmS: 1.85,
    generatorPowerMw: 27.85,
    generatorEffPct: 97.6,
    generatorFreqHz: 50.0,
    generatorVoltageKv: 11.0,
    powerFactor: 0.92,
    gridVoltageKv: 132.1,
    auxPowerMw: 3.62,
    auxAcidPlantKw: 2370,
    auxPowerIslandKw: 1245,
    auxWtpAndUtilsKw: 480,
    auxBusVoltageKv: 6.6,
    edgPowerKw: 0,
    tr101LoadPct: 68.5,
    tr102LoadPct: 51.2,
    netExportMw: 24.23,
    condenserPressureBar: 0.08,
    condenserHeatMw: 54.1,
    cwInletTempC: 24.0,
    cwOutletTempC: 33.4,
    cwFlowM3h: 4950.0,
    deaeratorPressureBar: 1.21,
    deaeratorTempC: 105.2,
    deaeratorLevelPct: 58.0,
    energyGeneratedMwh: 16842.0,
    dailyEnergyMwh: 214.6,

    // Water Treatment Plant (Clarifier, RO, Demineralizer & Cooling Tower)
    rawWaterFlowM3h: 132.0,
    clarifierLevelPct: 72.5,
    roFeedPressureBar: 14.8,
    roPermeateFlowM3h: 20.5,
    roRejectFlowM3h: 6.8,
    dmWaterConductivityUsCm: 0.14,
    dmTankLevelPct: 64.0,
    dmSupplyTph: 17.8,
    cwMakeupM3h: 104.7,
    cwBlowdownM3h: 22.4,
    coolingTowerBasinTempC: 24.0,
    roTargetRatePct: 68.0,

    // Electrical Utilization Substation (132 kV / 33 kV / 11 kV Consumer Station)
    substationLoadMw: 23.08,
    substationTargetPhosphateMw: 10.8,
    substationTargetElectrolysisMw: 6.5,
    substationTargetTownGridMw: 4.4,
    substationTargetLoadBankMw: 1.2,
    substationPhosphateMw: 10.8,
    substationElectrolysisMw: 6.5,
    substationTownGridMw: 4.4,
    substationLoadBankMw: 1.2,
    substationBus33Kv: 33.0,
    substationBus11Kv: 11.0,
    substationCurrent33KvA: 315.0,
    substationPowerFactor: 0.96,
    substationTr201LoadPct: 60.1,
    substationTr201OilTempC: 58.4,
    substationTr202LoadPct: 29.2,
    externalGridExchangeMw: 1.15,
    substationDeliveredMwh: 13960.0,
    substationDailyMwh: 177.9,

    // Combined Plant KPIs & Energy Balance
    totalChemicalInputMw: 123.0,
    steamHeatRecoveryMw: 82.8,
    energyRecoveryPct: 67.3,
    rankineEffPct: 33.6,
    combinedThermalEffPct: 22.6,
    stackHeatLossMw: 5.4,
    radiationLossMw: 4.0,
    specificEnergyKwhPerT: 333.9,
    specificSteamTPerT: 1.26,
    plantAvailabilityPct: 99.2,

    // Disturbances / Targets
    ambientCwTempBiasC: 0.0,
    sulfurFeedCoilTempSp: 136.0,
    acidLoadingTargetTph: 78.0,
    startupStep: 5,
    startupLabel: 'Normal Full-Load Operation',
  };
}

export function createInitialEquipment(): Record<string, EquipmentItem> {
  const list: EquipmentItem[] = [
    // Section A: Sulfur Handling
    { id: 'TK-101', tag: 'TK-101', name: 'Molten Sulfur Storage Tank', section: 'Sulfur Handling', screen: 'sulfur-handling', kind: 'tank', status: 'RUNNING', controllable: false, ratedPowerKw: 15, runHours: 6420, health: 98, designSpec: '2,500 t capacity, carbon steel insulated, 4 bar steam coils, 130–145 °C' },
    { id: 'TK-102', tag: 'TK-102', name: 'Sulfur Melting Tank', section: 'Sulfur Handling', screen: 'sulfur-handling', kind: 'tank', status: 'RUNNING', controllable: false, ratedPowerKw: 45, runHours: 6410, health: 96, designSpec: '35 t/h steam-jacketed melter with agitator, operating 138–145 °C' },
    { id: 'FL-101', tag: 'FL-101', name: 'Pressure Leaf Sulfur Filter', section: 'Sulfur Handling', screen: 'sulfur-handling', kind: 'filter', status: 'RUNNING', controllable: false, ratedPowerKw: 5, runHours: 1240, health: 92, designSpec: 'Stainless steel diatomaceous pre-coat leaf filter, < 60 kPa ΔP limit' },
    { id: 'P-101A', tag: 'P-101A', name: 'Sulfur Transfer Pump A', section: 'Sulfur Handling', screen: 'sulfur-handling', kind: 'pump', status: 'RUNNING', controllable: true, ratedPowerKw: 95, runHours: 3210, health: 95, designSpec: 'Steam-jacketed vertical submerged centrifugal pump, 45 t/h @ 12 bar' },
    { id: 'P-101B', tag: 'P-101B', name: 'Sulfur Transfer Pump B (Standby)', section: 'Sulfur Handling', screen: 'sulfur-handling', kind: 'pump', status: 'STANDBY', controllable: true, ratedPowerKw: 95, runHours: 2980, health: 98, designSpec: 'Redundant vertical sulfur feed pump, 45 t/h @ 12 bar' },
    { id: 'FV-101', tag: 'FV-101', name: 'Sulfur Feed Control Valve', section: 'Sulfur Handling', screen: 'sulfur-handling', kind: 'valve', status: 'RUNNING', controllable: true, position: 59.9, pidId: 'TIC-101', ratedPowerKw: 0, runHours: 6420, health: 97, designSpec: 'Steam-jacketed globe control valve, fail-closed (FC), Cv = 32' },

    // Section B: Sulfur Combustion
    { id: 'FL-201', tag: 'FL-201', name: 'Combustion Air Intake Filter', section: 'Sulfur Combustion', screen: 'sulfur-furnace', kind: 'filter', status: 'RUNNING', controllable: false, ratedPowerKw: 0, runHours: 4120, health: 94, designSpec: 'Dual-stage dry cartridge inlet filter, 260 kNm³/h rated capacity' },
    { id: 'BL-101', tag: 'BL-101', name: 'Main Combustion Air Blower', section: 'Sulfur Combustion', screen: 'sulfur-furnace', kind: 'blower', status: 'RUNNING', controllable: true, ratedPowerKw: 1850, runHours: 6415, health: 96, designSpec: 'Single-stage centrifugal compressor, 260 kNm³/h @ 48 kPa(g), IGV control' },
    { id: 'FV-201', tag: 'FV-201', name: 'Blower Inlet Guide Vane', section: 'Sulfur Combustion', screen: 'sulfur-furnace', kind: 'valve', status: 'RUNNING', controllable: true, position: 64.6, pidId: 'FIC-201', ratedPowerKw: 0, runHours: 6415, health: 96, designSpec: 'Actuated radial IGV damper modulated by FIC-201' },
    { id: 'E-100', tag: 'E-100', name: 'Air Drying & Preheater Unit', section: 'Sulfur Combustion', screen: 'sulfur-furnace', kind: 'exchanger', status: 'RUNNING', controllable: false, ratedPowerKw: 120, runHours: 6415, health: 97, designSpec: '98% acid drying tower + LP steam air preheater, 28 → 92 °C' },
    { id: 'R-101', tag: 'R-101', name: 'Horizontal Sulfur Furnace', section: 'Sulfur Combustion', screen: 'sulfur-furnace', kind: 'furnace', status: 'RUNNING', controllable: false, ratedPowerKw: 10, runHours: 6415, health: 95, designSpec: 'Refractory-lined carbon steel vessel, 4 atomizing sulfur guns, max 1,180 °C' },

    // Section C: Waste Heat Recovery
    { id: 'E-101', tag: 'E-101', name: 'Waste Heat Boiler (WHB)', section: 'Waste Heat Recovery', screen: 'whb', kind: 'boiler', status: 'RUNNING', controllable: false, ratedPowerKw: 0, runHours: 6415, health: 94, designSpec: 'Fire-tube process gas boiler, 1,055 → 420 °C, 46.8 MWth duty, gas bypass control' },
    { id: 'V-201', tag: 'V-201', name: 'HP Steam Drum', section: 'Waste Heat Recovery', screen: 'steam-generation', kind: 'drum', status: 'RUNNING', controllable: false, ratedPowerKw: 0, runHours: 6415, health: 99, designSpec: 'Natural circulation drum, design 52 bar(g), cyclone separators, PSV @ 48 bar' },
    { id: 'E-102', tag: 'E-102', name: 'Steam Superheater', section: 'Waste Heat Recovery', screen: 'steam-generation', kind: 'exchanger', status: 'RUNNING', controllable: false, ratedPowerKw: 0, runHours: 6415, health: 95, designSpec: 'Alloy steel finned-tube superheater, 256 → 430 °C @ 42 bar(g)' },
    { id: 'E-103', tag: 'E-103', name: 'Boiler Economizer', section: 'Waste Heat Recovery', screen: 'steam-generation', kind: 'exchanger', status: 'RUNNING', controllable: false, ratedPowerKw: 0, runHours: 6415, health: 96, designSpec: 'Cast-iron gilled-tube economizer, preheats BFW 105 → 228 °C' },
    { id: 'P-201A', tag: 'P-201A', name: 'Boiler Feedwater Pump A', section: 'Waste Heat Recovery', screen: 'steam-generation', kind: 'pump', status: 'RUNNING', controllable: true, ratedPowerKw: 340, runHours: 3560, health: 95, designSpec: 'Multi-stage horizontal centrifugal pump, 185 t/h @ 54 bar' },
    { id: 'P-201B', tag: 'P-201B', name: 'Boiler Feedwater Pump B (Standby)', section: 'Waste Heat Recovery', screen: 'steam-generation', kind: 'pump', status: 'STANDBY', controllable: true, ratedPowerKw: 340, runHours: 2855, health: 98, designSpec: 'Redundant HP BFW pump, auto-start capable on manual selection' },
    { id: 'LV-201', tag: 'LV-201', name: 'BFW Drum Level Control Valve', section: 'Waste Heat Recovery', screen: 'whb', kind: 'valve', status: 'RUNNING', controllable: true, position: 57.7, pidId: 'LIC-201', ratedPowerKw: 0, runHours: 6415, health: 97, designSpec: '3-element drum level control globe valve, Cv = 95' },
    { id: 'PV-301', tag: 'PV-301', name: 'Steam Pressure Trim / Dump Valve', section: 'Waste Heat Recovery', screen: 'steam-generation', kind: 'valve', status: 'RUNNING', controllable: true, position: 50.0, pidId: 'PIC-301', ratedPowerKw: 0, runHours: 6415, health: 96, designSpec: 'HP steam header pressure governor trim & condenser dump bypass' },

    // Section D: Catalytic Conversion
    { id: 'R-201', tag: 'R-201', name: '4-Bed Catalytic Converter', section: 'Catalytic Conversion', screen: 'converter', kind: 'converter', status: 'RUNNING', controllable: false, ratedPowerKw: 0, runHours: 6415, health: 97, designSpec: '3+1 DCDA stainless converter, 320 m³ V₂O₅ & Cs-promoted catalyst' },
    { id: 'E-201', tag: 'E-201', name: 'Hot Interpass Heat Exchanger', section: 'Catalytic Conversion', screen: 'converter', kind: 'exchanger', status: 'RUNNING', controllable: false, ratedPowerKw: 0, runHours: 6415, health: 95, designSpec: 'Shell-and-tube gas-gas exchanger cooling Bed 2/3 outlet gas' },
    { id: 'E-202', tag: 'E-202', name: 'Cold Interpass Heat Exchanger', section: 'Catalytic Conversion', screen: 'converter', kind: 'exchanger', status: 'RUNNING', controllable: false, ratedPowerKw: 0, runHours: 6415, health: 96, designSpec: 'Shell-and-tube exchanger reheating IPAT return gas to Bed 4' },

    // Section E: Double Absorption
    { id: 'T-301', tag: 'T-301', name: 'Intermediate Absorption Tower (IPAT)', section: 'Absorption System', screen: 'absorption', kind: 'tower', status: 'RUNNING', controllable: false, ratedPowerKw: 0, runHours: 6415, health: 98, designSpec: 'Brick-lined packed tower with ceramic saddles & candle mist eliminators' },
    { id: 'T-302', tag: 'T-302', name: 'Final Absorption Tower (FAT)', section: 'Absorption System', screen: 'absorption', kind: 'tower', status: 'RUNNING', controllable: false, ratedPowerKw: 0, runHours: 6415, health: 98, designSpec: 'Final SO₃ capture tower feeding 85 m stack (< 400 ppmv SO₂ target)' },
    { id: 'P-301A', tag: 'P-301A', name: 'IPAT Acid Circulation Pump A', section: 'Absorption System', screen: 'absorption', kind: 'pump', status: 'RUNNING', controllable: true, ratedPowerKw: 260, runHours: 3420, health: 94, designSpec: 'High-silicon alloy vertical pump, 1,800 m³/h @ 4.5 bar, 98.5% H₂SO₄' },
    { id: 'P-301B', tag: 'P-301B', name: 'IPAT Acid Circulation Pump B (Standby)', section: 'Absorption System', screen: 'absorption', kind: 'pump', status: 'STANDBY', controllable: true, ratedPowerKw: 260, runHours: 2995, health: 98, designSpec: 'Redundant vertical acid circulation pump, 1,800 m³/h' },
    { id: 'P-302A', tag: 'P-302A', name: 'FAT Acid Circulation Pump', section: 'Absorption System', screen: 'absorption', kind: 'pump', status: 'RUNNING', controllable: true, ratedPowerKw: 145, runHours: 6415, health: 96, designSpec: 'High-silicon alloy pump, 900 m³/h @ 4.2 bar' },
    { id: 'E-301', tag: 'E-301', name: 'IPAT Anodic Acid Cooler', section: 'Absorption System', screen: 'absorption', kind: 'exchanger', status: 'RUNNING', controllable: false, ratedPowerKw: 12, runHours: 6415, health: 95, designSpec: 'Anodically protected 316L shell-and-tube cooler, 26 MWth duty' },
    { id: 'E-302', tag: 'E-302', name: 'FAT Acid Cooler', section: 'Absorption System', screen: 'absorption', kind: 'exchanger', status: 'RUNNING', controllable: false, ratedPowerKw: 8, runHours: 6415, health: 96, designSpec: 'Alloy plate/shell cooler, 7 MWth duty' },
    { id: 'FV-401', tag: 'FV-401', name: 'IPAT Acid Flow Control Valve', section: 'Absorption System', screen: 'absorption', kind: 'valve', status: 'RUNNING', controllable: true, position: 63.9, pidId: 'FIC-401', ratedPowerKw: 0, runHours: 6415, health: 96, designSpec: 'PTFE-lined butterfly control valve modulated by FIC-401' },
    { id: 'FV-402', tag: 'FV-402', name: 'Dilution Water Control Valve', section: 'Absorption System', screen: 'absorption', kind: 'valve', status: 'RUNNING', controllable: true, position: 54.0, pidId: 'AIC-301', ratedPowerKw: 0, runHours: 6415, health: 97, designSpec: 'Hastelloy-C trim globe valve holding H₂SO₄ at 98.50 wt%' },

    // Section F: Acid Storage (4 Tanks) & Tanker Truck Loading (3 Bays)
    { id: 'TK-301', tag: 'TK-301', name: 'Product Acid Storage Tank 1', section: 'Acid Storage', screen: 'acid-storage', kind: 'tank', status: 'RUNNING', controllable: true, ratedPowerKw: 0, runHours: 6420, health: 99, designSpec: '3,000 t carbon steel API 650 tank #1 (98.5% H₂SO₄) with dry-air desiccant breather' },
    { id: 'TK-302', tag: 'TK-302', name: 'Product Acid Storage Tank 2', section: 'Acid Storage', screen: 'acid-storage', kind: 'tank', status: 'RUNNING', controllable: true, ratedPowerKw: 0, runHours: 6420, health: 98, designSpec: '3,000 t carbon steel API 650 tank #2 (98.5% H₂SO₄) with dry-air desiccant breather' },
    { id: 'TK-303', tag: 'TK-303', name: 'Product Acid Storage Tank 3', section: 'Acid Storage', screen: 'acid-storage', kind: 'tank', status: 'RUNNING', controllable: true, ratedPowerKw: 0, runHours: 6415, health: 99, designSpec: '3,000 t carbon steel API 650 tank #3 (98.5% H₂SO₄) with dry-air desiccant breather' },
    { id: 'TK-304', tag: 'TK-304', name: 'Product Acid Storage Tank 4', section: 'Acid Storage', screen: 'acid-storage', kind: 'tank', status: 'RUNNING', controllable: true, ratedPowerKw: 0, runHours: 6415, health: 98, designSpec: '3,000 t carbon steel API 650 tank #4 (98.5% H₂SO₄) with dry-air desiccant breather' },
    { id: 'P-401A', tag: 'P-401A', name: 'Product Transfer / Loading Pump', section: 'Acid Storage', screen: 'acid-storage', kind: 'pump', status: 'RUNNING', controllable: true, ratedPowerKw: 65, runHours: 2150, health: 97, designSpec: 'Magnetic-drive acid dispatch pump, 150 t/h header feeding 3 road-tanker loading bays' },
    { id: 'XV-401', tag: 'XV-401', name: 'Truck Loading Bay 1 Valve', section: 'Acid Storage', screen: 'acid-storage', kind: 'valve', status: 'RUNNING', controllable: true, position: 54.0, ratedPowerKw: 0, runHours: 2150, health: 98, designSpec: 'Bay 1 articulated loading arm & pneumatic shutoff valve (0–50 t/h to tanker truck)' },
    { id: 'XV-402', tag: 'XV-402', name: 'Truck Loading Bay 2 Valve', section: 'Acid Storage', screen: 'acid-storage', kind: 'valve', status: 'RUNNING', controllable: true, position: 52.0, ratedPowerKw: 0, runHours: 2120, health: 98, designSpec: 'Bay 2 articulated loading arm & pneumatic shutoff valve (0–50 t/h to tanker truck)' },
    { id: 'XV-403', tag: 'XV-403', name: 'Truck Loading Bay 3 Valve', section: 'Acid Storage', screen: 'acid-storage', kind: 'valve', status: 'RUNNING', controllable: true, position: 50.0, ratedPowerKw: 0, runHours: 2090, health: 98, designSpec: 'Bay 3 articulated loading arm & pneumatic shutoff valve (0–50 t/h to tanker truck)' },

    // Thermal Power Plant
    { id: 'TV-101', tag: 'TV-101', name: 'Turbine Governor Throttle Valve', section: 'Turbine & Generator', screen: 'turbine-generator', kind: 'valve', status: 'RUNNING', controllable: true, position: 71.0, pidId: 'SIC-501', ratedPowerKw: 0, runHours: 6400, health: 97, designSpec: 'Electro-hydraulic quick-closing stop & governor valve (< 0.2 s trip)' },
    { id: 'ST-101', tag: 'ST-101', name: 'Condensing Steam Turbine', section: 'Turbine & Generator', screen: 'turbine-generator', kind: 'turbine', status: 'RUNNING', controllable: true, ratedPowerKw: 0, runHours: 6400, health: 96, designSpec: 'Multi-stage impulse/reaction, 42 bar(g)/430 °C inlet, 35 MW max @ 3,000 RPM' },
    { id: 'GEN-101', tag: 'GEN-101', name: 'Synchronous Generator', section: 'Turbine & Generator', screen: 'turbine-generator', kind: 'generator', status: 'RUNNING', controllable: false, ratedPowerKw: -27850, runHours: 6400, health: 98, designSpec: '2-pole brushless synchronous, 38 MVA, 11 kV, 50 Hz, pf 0.85–0.95' },
    { id: 'CN-101', tag: 'CN-101', name: 'Surface Steam Condenser', section: 'Turbine & Generator', screen: 'turbine-generator', kind: 'condenser', status: 'RUNNING', controllable: false, ratedPowerKw: 45, runHours: 6400, health: 95, designSpec: 'Two-pass titanium-tube vacuum condenser, design 0.08 bar(a), 60 MWth' },
    { id: 'CW-101A', tag: 'CW-101A', name: 'Cooling Water Pump A', section: 'Turbine & Generator', screen: 'turbine-generator', kind: 'pump', status: 'RUNNING', controllable: true, ratedPowerKw: 310, runHours: 3620, health: 96, designSpec: 'Vertical mixed-flow CW pump, 3,100 m³/h @ 2.8 bar' },
    { id: 'CW-101B', tag: 'CW-101B', name: 'Cooling Water Pump B', section: 'Turbine & Generator', screen: 'turbine-generator', kind: 'pump', status: 'RUNNING', controllable: true, ratedPowerKw: 310, runHours: 3580, health: 97, designSpec: 'Parallel vertical CW pump, 3,100 m³/h @ 2.8 bar' },
    { id: 'V-501', tag: 'V-501', name: 'Thermal Deaerator', section: 'Steam Generation', screen: 'steam-generation', kind: 'deaerator', status: 'RUNNING', controllable: false, ratedPowerKw: 0, runHours: 6415, health: 98, designSpec: 'Tray-type deaerator, 1.2 bar(a) / 105 °C, O₂ < 7 ppb' },

    // Electrical Distribution
    { id: 'TR-101', tag: 'TR-101', name: 'Main Step-Up Transformer', section: 'Electrical Distribution', screen: 'electrical', kind: 'transformer', status: 'RUNNING', controllable: false, ratedPowerKw: 0, runHours: 6400, health: 99, designSpec: 'ONAN/ONAF 40 MVA, 11 kV / 132 kV, Dyn11, η = 99.1%' },
    { id: 'TR-102', tag: 'TR-102', name: 'Unit Auxiliary Transformer', section: 'Electrical Distribution', screen: 'electrical', kind: 'transformer', status: 'RUNNING', controllable: false, ratedPowerKw: 0, runHours: 6420, health: 99, designSpec: '8 MVA, 11 kV / 6.6 kV / 400 V plant auxiliary distribution' },
    { id: 'CB-101', tag: 'CB-101', name: '132 kV Grid Tie Breaker', section: 'Electrical Distribution', screen: 'electrical', kind: 'breaker', status: 'RUNNING', controllable: true, ratedPowerKw: 0, runHours: 6400, health: 99, designSpec: 'SF6 132 kV 2,000 A export circuit breaker (synchro-check)' },
    { id: 'CB-102', tag: 'CB-102', name: '11 kV Generator Breaker', section: 'Electrical Distribution', screen: 'electrical', kind: 'breaker', status: 'RUNNING', controllable: true, ratedPowerKw: 0, runHours: 6400, health: 99, designSpec: 'Vacuum 11 kV 2,500 A generator synchronization breaker' },
    { id: 'CB-104', tag: 'CB-104', name: '6.6 kV Acid Plant MCC Breaker', section: 'Electrical Distribution', screen: 'electrical', kind: 'breaker', status: 'RUNNING', controllable: true, ratedPowerKw: 0, runHours: 6420, health: 99, designSpec: '6.6 kV feeder breaker for BL-101 main blower, sulfur & acid circulation pumps' },
    { id: 'CB-105', tag: 'CB-105', name: '6.6 kV Power & Cooling MCC Breaker', section: 'Electrical Distribution', screen: 'electrical', kind: 'breaker', status: 'RUNNING', controllable: true, ratedPowerKw: 0, runHours: 6420, health: 99, designSpec: '6.6 kV feeder breaker for BFW pumps P-201A/B, CW pumps & CT-501 cooling tower fans' },
    { id: 'CB-106', tag: 'CB-106', name: '6.6 kV Water Treatment & Utils Breaker', section: 'Electrical Distribution', screen: 'electrical', kind: 'breaker', status: 'RUNNING', controllable: true, ratedPowerKw: 0, runHours: 6420, health: 99, designSpec: '6.6 kV / 400 V feeder for RO-601, DM pumps P-601/602, SCADA & instrument air' },
    { id: 'EDG-101', tag: 'EDG-101', name: 'Emergency Diesel Generator (2.5 MW)', section: 'Electrical Distribution', screen: 'electrical', kind: 'diesel_gen', status: 'STANDBY', controllable: true, ratedPowerKw: 0, runHours: 240, health: 99, designSpec: '2.5 MW / 3.1 MVA 6.6 kV standby diesel genset for black-start & safe ESD cooling' },

    // Water Treatment Plant (Clarifier, RO, Demineralizer & Cooling Tower)
    { id: 'TK-601', tag: 'TK-601', name: 'Raw Water Clarifier & Filter Tank', section: 'Water Treatment', screen: 'water-treatment', kind: 'tank', status: 'RUNNING', controllable: false, ratedPowerKw: 12, runHours: 6420, health: 97, designSpec: 'Flocculation clarifier + dual-media sand/anthracite filter, 200 m³/h capacity' },
    { id: 'P-601A', tag: 'P-601A', name: 'RO High-Pressure Feed Pump', section: 'Water Treatment', screen: 'water-treatment', kind: 'pump', status: 'RUNNING', controllable: true, ratedPowerKw: 185, runHours: 6180, health: 96, designSpec: 'VFD multi-stage duplex SS RO feed pump, 45 m³/h @ 16 bar(g)' },
    { id: 'RO-601', tag: 'RO-601', name: '2-Pass Reverse Osmosis Skid', section: 'Water Treatment', screen: 'water-treatment', kind: 'ro_skid', status: 'RUNNING', controllable: false, ratedPowerKw: 45, runHours: 6180, health: 95, designSpec: 'Thin-film composite spiral-wound RO membranes, 75% recovery, < 4 µS/cm permeate' },
    { id: 'MB-601', tag: 'MB-601', name: 'Mixed-Bed Ion Exchange Polisher', section: 'Water Treatment', screen: 'water-treatment', kind: 'filter', status: 'RUNNING', controllable: false, ratedPowerKw: 15, runHours: 6180, health: 97, designSpec: 'Strong acid cation + strong base anion resin vessel, < 0.2 µS/cm boiler-grade DM' },
    { id: 'TK-602', tag: 'TK-602', name: 'Demineralized Water Storage Tank', section: 'Water Treatment', screen: 'water-treatment', kind: 'tank', status: 'RUNNING', controllable: false, ratedPowerKw: 0, runHours: 6420, health: 99, designSpec: '1,200 m³ rubber-lined steel DM tank with N₂ blanket for BFW makeup & acid dilution' },
    { id: 'P-602A', tag: 'P-602A', name: 'DM Water Distribution Pump A', section: 'Water Treatment', screen: 'water-treatment', kind: 'pump', status: 'RUNNING', controllable: true, ratedPowerKw: 55, runHours: 3420, health: 96, designSpec: '316L centrifugal pump feeding Deaerator V-501 makeup & T-301 dilution water' },
    { id: 'P-602B', tag: 'P-602B', name: 'DM Water Distribution Pump B (Standby)', section: 'Water Treatment', screen: 'water-treatment', kind: 'pump', status: 'STANDBY', controllable: true, ratedPowerKw: 55, runHours: 2990, health: 98, designSpec: 'Redundant 316L DM transfer pump, 40 m³/h @ 5.5 bar' },
    { id: 'CT-501', tag: 'CT-501', name: 'Induced-Draft Cooling Tower', section: 'Water Treatment', screen: 'water-treatment', kind: 'cooling_tower', status: 'RUNNING', controllable: true, ratedPowerKw: 240, runHours: 6400, health: 96, designSpec: '4-cell FRP counter-flow cooling tower, 6,200 m³/h, 33.5 → 24.0 °C (65 MWth)' },

    // Electrical Utilization Substation (SS-200)
    { id: 'CB-200', tag: 'CB-200', name: '132 kV Utility Grid Intertie', section: 'Power Substation', screen: 'substation', kind: 'breaker', status: 'RUNNING', controllable: true, ratedPowerKw: 0, runHours: 6400, health: 99, designSpec: '132 kV SF6 utility grid intertie; OPEN = Islanded Microgrid operation' },
    { id: 'TR-201', tag: 'TR-201', name: 'Substation Main Transformer (132/33 kV)', section: 'Power Substation', screen: 'substation', kind: 'transformer', status: 'RUNNING', controllable: false, ratedPowerKw: 0, runHours: 6400, health: 98, designSpec: 'ONAF 30 MVA, 132 kV / 33 kV Dyn11 with OLTC & forced cooling fans' },
    { id: 'TR-202', tag: 'TR-202', name: 'Substation Dist. Transformer (132/11 kV)', section: 'Power Substation', screen: 'substation', kind: 'transformer', status: 'RUNNING', controllable: false, ratedPowerKw: 0, runHours: 6400, health: 99, designSpec: 'ONAN 20 MVA, 132 kV / 11 kV distribution transformer' },
    { id: 'CAP-201', tag: 'CAP-201', name: '33 kV Capacitor & Harmonic Bank', section: 'Power Substation', screen: 'substation', kind: 'capacitor', status: 'RUNNING', controllable: true, ratedPowerKw: 0, runHours: 6100, health: 98, designSpec: '6 MVAr switched power factor correction bank (raises cos φ from 0.86 to 0.96)' },
    { id: 'CB-201', tag: 'CB-201', name: 'Feeder 1: Phosphate Fertilizer Plant', section: 'Power Substation', screen: 'substation', kind: 'breaker', status: 'RUNNING', controllable: true, ratedPowerKw: 0, runHours: 6380, health: 98, designSpec: '33 kV vacuum breaker supplying H₂SO₄ consumer phosphate & DAP complex (0–18 MW)' },
    { id: 'CB-202', tag: 'CB-202', name: 'Feeder 2: Electrolysis & Desalination', section: 'Power Substation', screen: 'substation', kind: 'breaker', status: 'RUNNING', controllable: true, ratedPowerKw: 0, runHours: 6350, health: 97, designSpec: '33 kV breaker feeding RO water plant & chlor-alkali/electrolysis rectifiers (0–14 MW)' },
    { id: 'CB-203', tag: 'CB-203', name: 'Feeder 3: Municipal & Port Grid', section: 'Power Substation', screen: 'substation', kind: 'breaker', status: 'RUNNING', controllable: true, ratedPowerKw: 0, runHours: 6400, health: 99, designSpec: '11 kV outgoing feeder supplying regional port cranes & town distribution (0–10 MW)' },
    { id: 'CB-204', tag: 'CB-204', name: 'Feeder 4: BESS & Load Bank', section: 'Power Substation', screen: 'substation', kind: 'breaker', status: 'RUNNING', controllable: true, ratedPowerKw: 0, runHours: 5120, health: 99, designSpec: '11 kV breaker for industrial battery energy storage & resistive load bank (0–8 MW)' },
  ];

  const map: Record<string, EquipmentItem> = {};
  for (const item of list) map[item.id] = item;
  return map;
}

export function createInitialInstruments(pv: ProcessVariables): Record<string, InstrumentTag> {
  const tags: Array<Omit<InstrumentTag, 'alarmState' | 'history'>> = [
    // Temperature
    { tag: 'TT-100', name: 'Sulfur Storage Tank Temp', section: 'Sulfur Handling', category: 'Temperature', unit: '°C', decimals: 1, value: pv.sulfurTankTemp, minRange: 80, maxRange: 180, loLo: 118, lo: 125, hi: 152, hiHi: 160 },
    { tag: 'TT-101', name: 'Sulfur Furnace Outlet Temp', section: 'Sulfur Combustion', category: 'Temperature', unit: '°C', decimals: 1, value: pv.furnaceTemp, minRange: 0, maxRange: 1300, lo: 880, hi: 1110, hiHi: 1160 },
    { tag: 'TT-102', name: 'Sulfur Melter Temperature', section: 'Sulfur Handling', category: 'Temperature', unit: '°C', decimals: 1, value: pv.sulfurMeltTemp, minRange: 80, maxRange: 180, lo: 128, hi: 155 },
    { tag: 'TT-201', name: 'WHB Gas Outlet Temp', section: 'Waste Heat Recovery', category: 'Temperature', unit: '°C', decimals: 1, value: pv.whbGasOutTemp, minRange: 0, maxRange: 700, lo: 385, hi: 455, hiHi: 485 },
    { tag: 'TT-202', name: 'Main Steam Temperature', section: 'Steam Generation', category: 'Temperature', unit: '°C', decimals: 1, value: pv.mainSteamTempC, minRange: 0, maxRange: 520, lo: 380, hi: 455, hiHi: 475 },
    { tag: 'TT-301', name: 'Catalyst Bed 1 Outlet Temp', section: 'Catalytic Conversion', category: 'Temperature', unit: '°C', decimals: 1, value: pv.bed1OutTemp, minRange: 0, maxRange: 700, lo: 510, hi: 628, hiHi: 645 },
    { tag: 'TT-302', name: 'Catalyst Bed 2 Outlet Temp', section: 'Catalytic Conversion', category: 'Temperature', unit: '°C', decimals: 1, value: pv.bed2OutTemp, minRange: 0, maxRange: 650, hi: 560 },
    { tag: 'TT-303', name: 'Catalyst Bed 3 Outlet Temp', section: 'Catalytic Conversion', category: 'Temperature', unit: '°C', decimals: 1, value: pv.bed3OutTemp, minRange: 0, maxRange: 600, hi: 510 },
    { tag: 'TT-304', name: 'Catalyst Bed 4 Outlet Temp', section: 'Catalytic Conversion', category: 'Temperature', unit: '°C', decimals: 1, value: pv.bed4OutTemp, minRange: 0, maxRange: 550, hi: 475 },
    { tag: 'TT-401', name: 'IPAT Acid Outlet Temp', section: 'Absorption System', category: 'Temperature', unit: '°C', decimals: 1, value: pv.ipatAcidOutTemp, minRange: 20, maxRange: 150, hi: 118, hiHi: 128 },
    { tag: 'TT-501', name: 'Cooling Water Inlet Temp', section: 'Turbine & Generator', category: 'Temperature', unit: '°C', decimals: 1, value: pv.cwInletTempC, minRange: 5, maxRange: 50, hi: 32 },

    // Pressure
    { tag: 'PT-101', name: 'Furnace Pressure', section: 'Sulfur Combustion', category: 'Pressure', unit: 'kPa(g)', decimals: 1, value: pv.furnacePressureKpa, minRange: 0, maxRange: 65, lo: 15, hi: 46, hiHi: 52 },
    { tag: 'PT-201', name: 'Steam Drum Pressure', section: 'Waste Heat Recovery', category: 'Pressure', unit: 'bar(g)', decimals: 2, value: pv.steamDrumPressureBar, minRange: 0, maxRange: 60, lo: 34, hi: 46.5, hiHi: 49.0 },
    { tag: 'PT-301', name: 'Main Steam Pressure', section: 'Steam Generation', category: 'Pressure', unit: 'bar(g)', decimals: 2, value: pv.mainSteamPressureBar, minRange: 0, maxRange: 55, lo: 33, hi: 45.0, hiHi: 47.5 },
    { tag: 'PT-501', name: 'Condenser Vacuum Pressure', section: 'Turbine & Generator', category: 'Pressure', unit: 'bar(a)', decimals: 3, value: pv.condenserPressureBar, minRange: 0.03, maxRange: 0.35, hi: 0.12, hiHi: 0.17 },
    { tag: 'PDT-301', name: 'Converter Pressure Drop', section: 'Catalytic Conversion', category: 'Pressure', unit: 'kPa', decimals: 1, value: pv.converterDpKpa, minRange: 0, maxRange: 45, hi: 26, hiHi: 32 },

    // Flow
    { tag: 'FT-101', name: 'Molten Sulfur Feed Flow', section: 'Sulfur Handling', category: 'Flow', unit: 't/h', decimals: 2, value: pv.sulfurFlowTph, minRange: 0, maxRange: 45, lo: 10, hi: 34 },
    { tag: 'FT-201', name: 'Combustion Air Flow', section: 'Sulfur Combustion', category: 'Flow', unit: 'kNm³/h', decimals: 1, value: pv.airFlowKnm3h, minRange: 0, maxRange: 260, loLo: 95, lo: 125, hi: 215 },
    { tag: 'FT-301', name: 'Main Steam Flow', section: 'Waste Heat Recovery', category: 'Flow', unit: 't/h', decimals: 1, value: pv.steamFlowTph, minRange: 0, maxRange: 160, lo: 35, hi: 130 },
    { tag: 'FT-302', name: 'Boiler Feedwater Flow', section: 'Steam Generation', category: 'Flow', unit: 't/h', decimals: 1, value: pv.bfwFlowTph, minRange: 0, maxRange: 185, lo: 30, hi: 145 },
    { tag: 'FT-401', name: 'IPAT Acid Circulation Flow', section: 'Absorption System', category: 'Flow', unit: 'm³/h', decimals: 0, value: pv.ipatAcidFlowM3h, minRange: 0, maxRange: 1800, loLo: 600, lo: 880, hi: 1500 },
    { tag: 'FT-502', name: 'Cooling Water Flow', section: 'Turbine & Generator', category: 'Flow', unit: 'm³/h', decimals: 0, value: pv.cwFlowM3h, minRange: 0, maxRange: 6500, lo: 3200 },

    // Level
    { tag: 'LT-101', name: 'Sulfur Storage Tank Level', section: 'Sulfur Handling', category: 'Level', unit: '%', decimals: 1, value: pv.sulfurTankLevel, minRange: 0, maxRange: 100, loLo: 12, lo: 22, hi: 88, hiHi: 94 },
    { tag: 'LT-201', name: 'Steam Drum Level', section: 'Waste Heat Recovery', category: 'Level', unit: '%', decimals: 1, value: pv.steamDrumLevelPct, minRange: 0, maxRange: 100, loLo: 20, lo: 32, hi: 70, hiHi: 82 },
    { tag: 'LT-301', name: 'Acid Storage Tank Level', section: 'Acid Storage', category: 'Level', unit: '%', decimals: 1, value: pv.acidTankLevelPct, minRange: 0, maxRange: 100, lo: 12, hi: 82, hiHi: 92 },

    // Analyzer
    { tag: 'AT-101', name: 'Furnace SO₂ Concentration', section: 'Sulfur Combustion', category: 'Analyzer', unit: '% vol', decimals: 2, value: pv.so2ConcPct, minRange: 0, maxRange: 18, lo: 6.5, hi: 12.6, hiHi: 14.0 },
    { tag: 'AT-201', name: 'Converter SO₃ Concentration', section: 'Catalytic Conversion', category: 'Analyzer', unit: '% vol', decimals: 2, value: pv.so3ConcPct, minRange: 0, maxRange: 16, lo: 5.5, hi: 12.5 },
    { tag: 'AT-202', name: 'Overall SO₂ Conversion', section: 'Catalytic Conversion', category: 'Analyzer', unit: '%', decimals: 2, value: pv.overallConvPct, minRange: 0, maxRange: 100, lo: 98.8, loLo: 97.2 },
    { tag: 'AT-301', name: 'Product H₂SO₄ Concentration', section: 'Absorption System', category: 'Analyzer', unit: 'wt%', decimals: 2, value: pv.acidConcPct, minRange: 92, maxRange: 100, loLo: 97.4, lo: 98.0, hi: 99.1, hiHi: 99.5 },

    // Rotating & Power
    { tag: 'ST-501', name: 'Turbine Rotor Speed', section: 'Turbine & Generator', category: 'Speed', unit: 'RPM', decimals: 1, value: pv.turbineSpeedRpm, minRange: 0, maxRange: 3600, lo: 2940, hi: 3060, hiHi: 3180 },
    { tag: 'VT-501', name: 'Turbine Bearing Vibration', section: 'Turbine & Generator', category: 'Vibration', unit: 'mm/s', decimals: 2, value: pv.turbineVibrationMmS, minRange: 0, maxRange: 12, hi: 4.5, hiHi: 7.5 },
    { tag: 'WT-501', name: 'Generator Active Power', section: 'Electrical Distribution', category: 'Power', unit: 'MW', decimals: 2, value: pv.generatorPowerMw, minRange: 0, maxRange: 40, hi: 33.5 },
    { tag: 'WT-601', name: 'Substation Total Consumer Load', section: 'Power Substation', category: 'Power', unit: 'MW', decimals: 2, value: pv.substationLoadMw, minRange: 0, maxRange: 45, hi: 34.0 },
    { tag: 'IT-601', name: 'Substation 33 kV Bus Current', section: 'Power Substation', category: 'Power', unit: 'A', decimals: 0, value: pv.substationCurrent33KvA, minRange: 0, maxRange: 700, hi: 500, hiHi: 580 },
    { tag: 'TT-601', name: 'TR-201 Transformer Oil Temp', section: 'Power Substation', category: 'Temperature', unit: '°C', decimals: 1, value: pv.substationTr201OilTempC, minRange: 20, maxRange: 120, hi: 85, hiHi: 98 },
    { tag: 'ET-601', name: 'Substation 33 kV Bus Voltage', section: 'Power Substation', category: 'Power', unit: 'kV', decimals: 2, value: pv.substationBus33Kv, minRange: 24, maxRange: 38, loLo: 29.5, lo: 30.8, hi: 35.0 },

    // Water Treatment Plant
    { tag: 'FT-601', name: 'WTP Raw Water Intake Flow', section: 'Water Treatment', category: 'Flow', unit: 'm³/h', decimals: 1, value: pv.rawWaterFlowM3h, minRange: 0, maxRange: 220, lo: 45, hi: 195 },
    { tag: 'PT-602', name: 'RO High-Pressure Feed', section: 'Water Treatment', category: 'Pressure', unit: 'bar(g)', decimals: 1, value: pv.roFeedPressureBar, minRange: 0, maxRange: 25, lo: 8.5, hi: 20.5 },
    { tag: 'AT-601', name: 'DM Water Conductivity', section: 'Water Treatment', category: 'Analyzer', unit: 'µS/cm', decimals: 2, value: pv.dmWaterConductivityUsCm, minRange: 0, maxRange: 5, hi: 0.45, hiHi: 1.2 },
    { tag: 'LT-601', name: 'DM Water Tank Level', section: 'Water Treatment', category: 'Level', unit: '%', decimals: 1, value: pv.dmTankLevelPct, minRange: 0, maxRange: 100, loLo: 15, lo: 25, hi: 92 },
    { tag: 'TT-602', name: 'Cooling Tower Basin Temp', section: 'Water Treatment', category: 'Temperature', unit: '°C', decimals: 1, value: pv.coolingTowerBasinTempC, minRange: 10, maxRange: 45, hi: 30.5, hiHi: 34.0 },
  ];

  const map: Record<string, InstrumentTag> = {};
  for (const t of tags) {
    const jitter = (t.maxRange - t.minRange) * 0.002;
    map[t.tag] = {
      ...t,
      alarmState: 'NORMAL',
      history: makeSpark(t.value, jitter),
    };
  }
  return map;
}

function makePidHistory(sp: number, pv: number, op: number) {
  const arr: Array<{ t: number; sp: number; pv: number; op: number }> = [];
  for (let i = 0; i < 30; i++) {
    arr.push({
      t: i - 29,
      sp: Number(sp.toFixed(2)),
      pv: Number((pv + Math.sin(i * 0.4) * (sp * 0.0015)).toFixed(2)),
      op: Number((op + Math.cos(i * 0.4) * 0.25).toFixed(1)),
    });
  }
  return arr;
}

export function createInitialPids(pv: ProcessVariables): Record<string, PidController> {
  const list: PidController[] = [
    {
      id: 'TIC-101',
      name: 'Furnace Outlet Temperature',
      section: 'Sulfur Combustion',
      pvTag: 'TT-101',
      pvUnit: '°C',
      cvTag: 'FV-101',
      cvLabel: 'Sulfur Feed Valve',
      mode: 'AUTO',
      setpoint: 1055,
      minSp: 700,
      maxSp: 1180,
      kp: 1.4,
      ti: 18,
      td: 1.5,
      reverseActing: true,
      pv: pv.furnaceTemp,
      output: 59.9,
      integral: 59.9 / 1.4,
      prevError: 0,
      pTerm: 0,
      iTerm: 59.9,
      dTerm: 0,
      history: makePidHistory(1055, pv.furnaceTemp, 59.9),
    },
    {
      id: 'FIC-201',
      name: 'Combustion Air Flow',
      section: 'Sulfur Combustion',
      pvTag: 'FT-201',
      pvUnit: 'kNm³/h',
      cvTag: 'FV-201',
      cvLabel: 'Blower IGV Damper',
      mode: 'AUTO',
      setpoint: 168.0,
      minSp: 40,
      maxSp: 250,
      kp: 1.2,
      ti: 10,
      td: 0.4,
      reverseActing: true,
      pv: pv.airFlowKnm3h,
      output: 64.6,
      integral: 64.6 / 1.2,
      prevError: 0,
      pTerm: 0,
      iTerm: 64.6,
      dTerm: 0,
      history: makePidHistory(168.0, pv.airFlowKnm3h, 64.6),
    },
    {
      id: 'LIC-201',
      name: 'Steam Drum Level',
      section: 'Waste Heat Recovery',
      pvTag: 'LT-201',
      pvUnit: '%',
      cvTag: 'LV-201',
      cvLabel: 'BFW Control Valve',
      mode: 'AUTO',
      setpoint: 50.0,
      minSp: 15,
      maxSp: 85,
      kp: 2.2,
      ti: 22,
      td: 1.2,
      reverseActing: true,
      pv: pv.steamDrumLevelPct,
      output: 57.7,
      integral: 57.7 / 2.2,
      prevError: 0,
      pTerm: 0,
      iTerm: 57.7,
      dTerm: 0,
      history: makePidHistory(50.0, pv.steamDrumLevelPct, 57.7),
    },
    {
      id: 'PIC-301',
      name: 'Main Steam Header Pressure',
      section: 'Steam Generation',
      pvTag: 'PT-301',
      pvUnit: 'bar(g)',
      cvTag: 'PV-301',
      cvLabel: 'Header Trim / Bypass Valve',
      mode: 'AUTO',
      setpoint: 42.0,
      minSp: 20,
      maxSp: 48,
      kp: 1.8,
      ti: 16,
      td: 0.8,
      reverseActing: false, // Higher pressure -> open bypass/trim valve
      pv: pv.mainSteamPressureBar,
      output: 50.0,
      integral: 50.0 / 1.8,
      prevError: 0,
      pTerm: 0,
      iTerm: 50.0,
      dTerm: 0,
      history: makePidHistory(42.0, pv.mainSteamPressureBar, 50.0),
    },
    {
      id: 'SIC-501',
      name: 'Steam Turbine Speed',
      section: 'Turbine & Generator',
      pvTag: 'ST-501',
      pvUnit: 'RPM',
      cvTag: 'TV-101',
      cvLabel: 'Turbine Governor Valve',
      mode: 'AUTO',
      setpoint: 3000,
      minSp: 500,
      maxSp: 3300,
      kp: 3.0,
      ti: 8,
      td: 0.6,
      reverseActing: true,
      pv: pv.turbineSpeedRpm,
      output: 71.0,
      integral: 71.0 / 3.0,
      prevError: 0,
      pTerm: 0,
      iTerm: 71.0,
      dTerm: 0,
      history: makePidHistory(3000, pv.turbineSpeedRpm, 71.0),
    },
    {
      id: 'FIC-401',
      name: 'IPAT Acid Circulation Flow',
      section: 'Absorption System',
      pvTag: 'FT-401',
      pvUnit: 'm³/h',
      cvTag: 'FV-401',
      cvLabel: 'Acid Recirc Valve',
      mode: 'AUTO',
      setpoint: 1150,
      minSp: 400,
      maxSp: 1700,
      kp: 1.3,
      ti: 9,
      td: 0.2,
      reverseActing: true,
      pv: pv.ipatAcidFlowM3h,
      output: 63.9,
      integral: 63.9 / 1.3,
      prevError: 0,
      pTerm: 0,
      iTerm: 63.9,
      dTerm: 0,
      history: makePidHistory(1150, pv.ipatAcidFlowM3h, 63.9),
    },
    {
      id: 'AIC-301',
      name: 'Product Acid Concentration',
      section: 'Absorption System',
      pvTag: 'AT-301',
      pvUnit: 'wt%',
      cvTag: 'FV-402',
      cvLabel: 'Dilution Water Valve',
      mode: 'AUTO',
      setpoint: 98.5,
      minSp: 95.0,
      maxSp: 99.6,
      kp: 2.0,
      ti: 24,
      td: 0.5,
      reverseActing: false, // Higher acid concentration -> open dilution water valve
      pv: pv.acidConcPct,
      output: 54.0,
      integral: 54.0 / 2.0,
      prevError: 0,
      pTerm: 0,
      iTerm: 54.0,
      dTerm: 0,
      history: makePidHistory(98.5, pv.acidConcPct, 54.0),
    },
  ];

  const map: Record<string, PidController> = {};
  for (const p of list) map[p.id] = p;
  return map;
}

export function createInitialFaults(): FaultScenario[] {
  return [
    {
      id: 'FAULT_SULFUR_PUMP',
      name: 'Sulfur Pump P-101A Trip',
      section: 'Sulfur Handling',
      description: 'Trips primary sulfur pump P-101A. Start standby P-101B to restore feed before furnace cools.',
      active: false,
      severity: 'HIGH',
      targetTag: 'P-101A',
    },
    {
      id: 'FAULT_AIR_BLOWER_SURGE',
      name: 'Air Blower Surge (-38% Flow)',
      section: 'Sulfur Combustion',
      description: 'Restricts BL-101 intake causing low air flow, rising SO₂ %, and furnace overheating risk.',
      active: false,
      severity: 'CRITICAL',
      targetTag: 'BL-101',
    },
    {
      id: 'FAULT_BFW_PUMP',
      name: 'BFW Pump P-201A Failure',
      section: 'Waste Heat Recovery',
      description: 'Trips primary boiler feedwater pump. Drum level drops rapidly unless standby P-201B is started.',
      active: false,
      severity: 'CRITICAL',
      targetTag: 'P-201A',
    },
    {
      id: 'FAULT_CATALYST_FOULING',
      name: 'Catalyst Bed Fouling',
      section: 'Catalytic Conversion',
      description: 'Reduces V₂O₅ catalyst activity by 18% and increases converter ΔP by +11 kPa, lifting stack SO₂.',
      active: false,
      severity: 'MEDIUM',
      targetTag: 'R-201',
    },
    {
      id: 'FAULT_ACID_PUMP',
      name: 'IPAT Acid Pump P-301A Trip',
      section: 'Absorption System',
      description: 'Trips IPAT circulation pump. SO₃ absorption efficiency drops unless standby P-301B is started.',
      active: false,
      severity: 'HIGH',
      targetTag: 'P-301A',
    },
    {
      id: 'FAULT_CW_PUMP',
      name: 'Cooling Water Pump CW-101A Trip',
      section: 'Turbine & Generator',
      description: 'Halves condenser cooling flow, raising backpressure and acid cooler temperature, reducing MW.',
      active: false,
      severity: 'HIGH',
      targetTag: 'CW-101A',
    },
    {
      id: 'FAULT_CONDENSER_FOUL',
      name: 'Condenser Tube Scaling',
      section: 'Turbine & Generator',
      description: 'Degrades vacuum heat transfer (+0.065 bar backpressure), penalizing Rankine cycle efficiency.',
      active: false,
      severity: 'MEDIUM',
      targetTag: 'CN-101',
    },
    {
      id: 'FAULT_TURBINE_VIB',
      name: 'Turbine Bearing High Vibration',
      section: 'Turbine & Generator',
      description: 'Elevates rotor bearing vibration to ~6.8 mm/s RMS (near high-high 7.5 mm/s alarm threshold).',
      active: false,
      severity: 'CRITICAL',
      targetTag: 'ST-101',
    },
    {
      id: 'FAULT_TR201_COOLING',
      name: 'Substation TR-201 Cooling Fan Fault',
      section: 'Power Substation',
      description: 'Trips ONAF cooling fans on 30 MVA transformer TR-201, raising oil temperature toward 90+ °C.',
      active: false,
      severity: 'HIGH',
      targetTag: 'TR-201',
    },
    {
      id: 'FAULT_RO_FOULING',
      name: 'RO Membrane Scaling / Breakthrough',
      section: 'Water Treatment',
      description: 'Degrades RO-601 permeate flow (-35%), increases feed pressure (+3.8 bar) & raises DM conductivity above 0.8 µS/cm.',
      active: false,
      severity: 'HIGH',
      targetTag: 'RO-601',
    },
  ];
}

export function createInitialHistory(pv: ProcessVariables): HistoryPoint[] {
  const pts: HistoryPoint[] = [];
  for (let i = 0; i < 36; i++) {
    const t = i * 2;
    const s = Math.sin(i * 0.35);
    const c = Math.cos(i * 0.25);
    pts.push({
      simTimeSec: t,
      label: fmtTimeLabel(t),
      furnaceTemp: Number((pv.furnaceTemp + s * 2.1).toFixed(1)),
      whbOutTemp: Number((pv.whbGasOutTemp + c * 0.9).toFixed(1)),
      bed1Temp: Number((pv.bed1OutTemp + s * 1.4).toFixed(1)),
      bed4Temp: Number((pv.bed4OutTemp + c * 0.5).toFixed(1)),
      so2Conc: Number((pv.so2ConcPct + s * 0.05).toFixed(2)),
      overallConv: Number((pv.overallConvPct + c * 0.02).toFixed(2)),
      steamPressure: Number((pv.mainSteamPressureBar + s * 0.12).toFixed(2)),
      steamTemp: Number((pv.mainSteamTempC + c * 0.8).toFixed(1)),
      steamFlow: Number((pv.steamFlowTph + s * 0.6).toFixed(1)),
      drumLevel: Number((pv.steamDrumLevelPct + c * 0.4).toFixed(1)),
      turbineSpeed: Number((pv.turbineSpeedRpm + s * 0.8).toFixed(1)),
      powerMw: Number((pv.generatorPowerMw + s * 0.14).toFixed(2)),
      substationLoadMw: Number((pv.substationLoadMw + c * 0.18).toFixed(2)),
      roPermeateFlowM3h: Number((pv.roPermeateFlowM3h + s * 0.25).toFixed(1)),
      dmConductivity: Number((pv.dmWaterConductivityUsCm + c * 0.005).toFixed(2)),
      condenserPressure: Number((pv.condenserPressureBar + c * 0.001).toFixed(3)),
      acidConc: Number((pv.acidConcPct + s * 0.015).toFixed(2)),
      acidFlow: Number((pv.ipatAcidFlowM3h + c * 4).toFixed(0)),
      acidProdTpd: Number((pv.acidProdTpd + s * 5).toFixed(1)),
      sulfurFlow: Number((pv.sulfurFlowTph + s * 0.08).toFixed(2)),
      airFlow: Number((pv.airFlowKnm3h + c * 0.5).toFixed(1)),
    });
  }
  return pts;
}

export function createInitialState(): SimState {
  const pv = createInitialPV();
  return {
    runState: 'RUNNING',
    operatingMode: 'AUTO',
    sequenceMode: 'NORMAL',
    simSpeed: 1,
    simTimeSec: 72,
    pv,
    equipment: createInitialEquipment(),
    instruments: createInitialInstruments(pv),
    pids: createInitialPids(pv),
    alarms: [],
    faults: createInitialFaults(),
    history: createInitialHistory(pv),
    uptimeSec: 72,
    totalTicks: 0,
  };
}
