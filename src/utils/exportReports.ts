import { jsPDF } from 'jspdf';
import { SimState } from '../types/simulation';
import { MODEL_DOCUMENTATION } from '../simulation/constants';
import { fmt, fmtSimClock, fmtTimestampNow } from './format';

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportOperationalReportCSV(state: SimState) {
  const { pv, equipment, alarms, instruments } = state;
  const rows: string[][] = [
    ['SulfurPower DCDA Integrated Plant — Operational Report'],
    ['Generated At', fmtTimestampNow()],
    ['Simulation Elapsed', fmtSimClock(state.simTimeSec)],
    ['Operating Mode', state.operatingMode],
    ['Sequence State', state.sequenceMode],
    [],
    ['1. PRODUCTION & EFFICIENCY SUMMARY'],
    ['Metric', 'Value', 'Unit'],
    ['H2SO4 Production Rate (98.5% basis)', fmt(pv.acidProdTpd, 1), 't/day'],
    ['H2SO4 Hourly Production', fmt(pv.acidProdTph, 2), 't/h'],
    ['Daily Accumulated H2SO4', fmt(pv.dailyAcidProdTonnes, 1), 'tonnes'],
    ['Cumulative Total H2SO4', fmt(pv.totalAcidProdTonnes, 1), 'tonnes'],
    ['Sulfur Consumption Rate', fmt(pv.sulfurConsTpd, 1), 't/day'],
    ['Sulfur Feed Flow (FT-101)', fmt(pv.sulfurFlowTph, 2), 't/h'],
    ['Overall SO2 Conversion (AT-202)', fmt(pv.overallConvPct, 2), '%'],
    ['SO3 Absorption Efficiency', fmt(pv.absorptionEffPct, 2), '%'],
    ['Acid Concentration (AT-301)', fmt(pv.acidConcPct, 2), 'wt%'],
    ['Stack SO2 Emission', fmt(pv.stackSo2Ppm, 0), 'ppmv'],
    [],
    ['2. STEAM & THERMAL POWER BALANCE'],
    ['Metric', 'Value', 'Unit'],
    ['Total Chemical Energy Released', fmt(pv.totalChemicalInputMw, 2), 'MWth'],
    ['WHB Heat Recovery', fmt(pv.whbHeatMw, 2), 'MWth'],
    ['Superheater Duty', fmt(pv.superheaterHeatMw, 2), 'MWth'],
    ['Economizer Duty', fmt(pv.economizerHeatMw, 2), 'MWth'],
    ['Total Steam Cycle Heat Input', fmt(pv.steamHeatRecoveryMw, 2), 'MWth'],
    ['Main Steam Flow (FT-301)', fmt(pv.steamFlowTph, 1), 't/h'],
    ['Main Steam Pressure (PT-301)', fmt(pv.mainSteamPressureBar, 2), 'bar(g)'],
    ['Main Steam Temperature (TT-202)', fmt(pv.mainSteamTempC, 1), 'degC'],
    ['Specific Steam Ratio', fmt(pv.specificSteamTPerT, 3), 't/t H2SO4'],
    ['Generator Gross Output (WT-501)', fmt(pv.generatorPowerMw, 2), 'MWe'],
    ['Plant Auxiliary Consumption', fmt(pv.auxPowerMw, 2), 'MWe'],
    ['Net Grid Export', fmt(pv.netExportMw, 2), 'MWe'],
    ['Substation Consumer Load (WT-601)', fmt(pv.substationLoadMw, 2), 'MWe'],
    ['Utility Grid Exchange', fmt(pv.externalGridExchangeMw, 2), 'MWe'],
    ['Raw Water Intake (FT-601)', fmt(pv.rawWaterFlowM3h, 1), 'm3/h'],
    ['RO Permeate Output', fmt(pv.roPermeateFlowM3h, 1), 'm3/h'],
    ['DM Water Conductivity (AT-601)', fmt(pv.dmWaterConductivityUsCm, 2), 'uS/cm'],
    ['DM Tank Level (LT-601)', fmt(pv.dmTankLevelPct, 1), '%'],
    ['Cooling Tower Basin Temp (TT-602)', fmt(pv.coolingTowerBasinTempC, 1), 'degC'],
    ['Daily Electricity Generated', fmt(pv.dailyEnergyMwh, 2), 'MWh'],
    ['Daily Substation Delivered', fmt(pv.substationDailyMwh, 2), 'MWh'],
    ['Cumulative Electricity Generated', fmt(pv.energyGeneratedMwh, 1), 'MWh'],
    ['Specific Power Generation', fmt(pv.specificEnergyKwhPerT, 1), 'kWh/t H2SO4'],
    ['Rankine Thermal Efficiency', fmt(pv.rankineEffPct, 2), '%'],
    ['Combined Plant Energy Recovery', fmt(pv.energyRecoveryPct, 2), '%'],
    ['Overall Operational Availability', fmt(pv.plantAvailabilityPct, 2), '%'],
    [],
    ['3. INSTRUMENTATION SNAPSHOT'],
    ['Tag', 'Description', 'Section', 'Value', 'Unit', 'Status'],
    ...Object.values(instruments).map((inst) => [
      inst.tag,
      inst.name,
      inst.section,
      fmt(inst.value, inst.decimals),
      inst.unit,
      inst.alarmState,
    ]),
    [],
    ['4. EQUIPMENT AVAILABILITY'],
    ['Tag', 'Name', 'Section', 'Status', 'Health %', 'Run Hours'],
    ...Object.values(equipment).map((eq) => [
      eq.tag,
      eq.name,
      eq.section,
      eq.status,
      fmt(eq.health, 0),
      fmt(eq.runHours, 1),
    ]),
    [],
    ['5. ALARM HISTORY'],
    ['Timestamp', 'Priority', 'Tag', 'Message', 'Value', 'Limit', 'State', 'Acknowledged'],
    ...(alarms.length === 0
      ? [['No alarms recorded during this session']]
      : alarms.map((a) => [
          a.timestamp,
          a.priority,
          a.tag,
          a.message,
          a.valueText,
          a.limitText,
          a.active ? 'ACTIVE' : 'CLEARED',
          a.acknowledged ? 'YES' : 'NO',
        ])),
  ];

  const escapeCsv = (cell: string) =>
    cell.includes(',') || cell.includes('"') || cell.includes('\n')
      ? `"${cell.replace(/"/g, '""')}"`
      : cell;

  const csv = rows.map((r) => r.map(escapeCsv).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  triggerBlobDownload(blob, `sulfurpower-report-${stamp}.csv`);
}

export function exportOperationalReportPDF(state: SimState) {
  const { pv, equipment, alarms } = state;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  let y = 44;

  const checkPage = (needed = 40) => {
    if (y + needed > 790) {
      doc.addPage();
      y = 44;
    }
  };

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 74, 'F');
  doc.setTextColor(226, 232, 240);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('SulfurPower DCDA — Operational & Energy Balance Report', 36, 34);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Generated: ${fmtTimestampNow()}   |   Sim Elapsed: ${fmtSimClock(state.simTimeSec)}   |   Mode: ${state.operatingMode} / ${state.sequenceMode}`,
    36,
    54
  );

  y = 98;
  doc.setTextColor(15, 23, 42);

  const sectionTitle = (title: string) => {
    checkPage(48);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(14, 116, 144);
    doc.text(title, 36, y);
    y += 5;
    doc.setDrawColor(203, 213, 225);
    doc.line(36, y, pageW - 36, y);
    y += 14;
    doc.setTextColor(30, 41, 59);
  };

  const kvGrid = (pairs: Array<[string, string]>) => {
    doc.setFontSize(9);
    const colW = (pageW - 72) / 2;
    for (let i = 0; i < pairs.length; i += 2) {
      checkPage(18);
      const left = pairs[i];
      const right = pairs[i + 1];
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      doc.text(left[0], 36, y);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(left[1], 36 + colW - 16, y, { align: 'right' });

      if (right) {
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(71, 85, 105);
        doc.text(right[0], 36 + colW + 12, y);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(15, 23, 42);
        doc.text(right[1], pageW - 36, y, { align: 'right' });
      }
      y += 16;
    }
    y += 8;
  };

  sectionTitle('1. Sulfuric Acid Plant Production (DCDA)');
  kvGrid([
    ['Production Rate (98.5% H2SO4)', `${fmt(pv.acidProdTpd, 1)} t/day (${fmt(pv.acidProdTph, 1)} t/h)`],
    ['Sulfur Consumption Rate', `${fmt(pv.sulfurConsTpd, 1)} t/day (${fmt(pv.sulfurFlowTph, 2)} t/h)`],
    ['Daily Accumulated Production', `${fmt(pv.dailyAcidProdTonnes, 1)} t`],
    ['Cumulative Total Production', `${fmt(pv.totalAcidProdTonnes, 0)} t`],
    ['Overall SO2 Conversion', `${fmt(pv.overallConvPct, 2)} %`],
    ['SO3 Absorption Efficiency', `${fmt(pv.absorptionEffPct, 2)} %`],
    ['Product Acid Concentration', `${fmt(pv.acidConcPct, 2)} wt%`],
    ['Stack SO2 Concentration', `${fmt(pv.stackSo2Ppm, 0)} ppmv`],
    ['Furnace Outlet Temp (TT-101)', `${fmt(pv.furnaceTemp, 1)} °C`],
    ['Combustion Air Flow (FT-201)', `${fmt(pv.airFlowKnm3h, 1)} kNm³/h`],
  ]);

  sectionTitle('2. Steam Cycle & Thermal Power Generation');
  kvGrid([
    ['Main Steam Flow (FT-301)', `${fmt(pv.steamFlowTph, 1)} t/h`],
    ['Main Steam Pressure / Temp', `${fmt(pv.mainSteamPressureBar, 2)} bar(g) / ${fmt(pv.mainSteamTempC, 1)} °C`],
    ['Steam Drum Level (LT-201)', `${fmt(pv.steamDrumLevelPct, 1)} %`],
    ['Specific Steam Generation', `${fmt(pv.specificSteamTPerT, 2)} t/t H2SO4`],
    ['Turbine Speed / Efficiency', `${fmt(pv.turbineSpeedRpm, 0)} RPM / ${fmt(pv.turbineEffPct, 1)} %`],
    ['Condenser Pressure (PT-501)', `${fmt(pv.condenserPressureBar, 3)} bar(a)`],
    ['Gross Generator Output', `${fmt(pv.generatorPowerMw, 2)} MWe`],
    ['Plant Aux Load / Net Export', `${fmt(pv.auxPowerMw, 2)} / ${fmt(pv.netExportMw, 2)} MWe`],
    ['Substation Load (WT-601)', `${fmt(pv.substationLoadMw, 2)} MWe (PF ${fmt(pv.substationPowerFactor, 2)})`],
    ['Utility Grid Exchange', `${pv.externalGridExchangeMw >= 0 ? '+' : ''}${fmt(pv.externalGridExchangeMw, 2)} MWe`],
    ['Daily Gen / Delivered', `${fmt(pv.dailyEnergyMwh, 1)} / ${fmt(pv.substationDailyMwh, 1)} MWh`],
    ['Cumulative Electricity Gen', `${fmt(pv.energyGeneratedMwh, 0)} MWh`],
    ['Specific Electrical Yield', `${fmt(pv.specificEnergyKwhPerT, 1)} kWh/t H2SO4`],
  ]);

  sectionTitle('3. First-Law Energy Balance Summary');
  kvGrid([
    ['Combustion Heat (S → SO2)', `${fmt(pv.combustionHeatMw, 2)} MWth`],
    ['Conversion Heat (SO2 → SO3)', `${fmt(pv.conversionHeatMw, 2)} MWth`],
    ['Absorption Heat (SO3 → H2SO4)', `${fmt(pv.absorptionHeatMw, 2)} MWth`],
    ['Total Chemical Heat Input', `${fmt(pv.totalChemicalInputMw, 2)} MWth`],
    ['Waste Heat Boiler Duty', `${fmt(pv.whbHeatMw, 2)} MWth`],
    ['Superheater + Economizer', `${fmt(pv.superheaterHeatMw + pv.economizerHeatMw, 2)} MWth`],
    ['Energy Recovery to Steam', `${fmt(pv.energyRecoveryPct, 1)} %`],
    ['Rankine Thermal Efficiency', `${fmt(pv.rankineEffPct, 1)} %`],
    ['Condenser Rejection', `${fmt(pv.condenserHeatMw, 2)} MWth`],
    ['Plant Operational Availability', `${fmt(pv.plantAvailabilityPct, 1)} %`],
    ['Raw Intake / RO Permeate', `${fmt(pv.rawWaterFlowM3h, 1)} / ${fmt(pv.roPermeateFlowM3h, 1)} m³/h`],
    ['DM Cond (AT-601) / Tank', `${fmt(pv.dmWaterConductivityUsCm, 2)} µS/cm / ${fmt(pv.dmTankLevelPct, 1)}%`],
    ['CT-501 Basin Temp (TT-602)', `${fmt(pv.coolingTowerBasinTempC, 1)} °C`],
  ]);

  sectionTitle('4. Key Rotating & Critical Equipment Status');
  doc.setFontSize(8);
  const keyIds = ['P-101A', 'P-101B', 'BL-101', 'R-101', 'E-101', 'P-201A', 'P-201B', 'R-201', 'P-301A', 'P-301B', 'TK-301', 'TK-302', 'TK-303', 'TK-304', 'P-401A', 'XV-401', 'XV-402', 'XV-403', 'ST-101', 'GEN-101', 'CW-101A', 'CW-101B', 'RO-601', 'CT-501', 'CB-104', 'CB-105', 'CB-106', 'EDG-101', 'CB-200', 'TR-201', 'TR-202', 'CAP-201'];
  doc.setFont('helvetica', 'bold');
  doc.text('Tag', 36, y);
  doc.text('Equipment', 95, y);
  doc.text('Status', 320, y);
  doc.text('Health', 400, y);
  doc.text('Run Hours', 470, y);
  y += 12;
  doc.setFont('helvetica', 'normal');
  for (const id of keyIds) {
    const eq = equipment[id];
    if (!eq) continue;
    checkPage(14);
    doc.text(eq.tag, 36, y);
    doc.text(eq.name.slice(0, 38), 95, y);
    doc.text(eq.status, 320, y);
    doc.text(`${fmt(eq.health, 0)}%`, 400, y);
    doc.text(`${fmt(eq.runHours, 1)} h`, 470, y);
    y += 13;
  }
  y += 10;

  sectionTitle(`5. Alarm Log (${alarms.length} Recorded Events)`);
  doc.setFontSize(8);
  if (alarms.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.text('No alarms triggered during current simulation session.', 36, y);
    y += 16;
  } else {
    for (const a of alarms.slice(0, 20)) {
      checkPage(14);
      doc.setFont('helvetica', 'bold');
      doc.text(`[${a.priority}] ${a.tag}`, 36, y);
      doc.setFont('helvetica', 'normal');
      doc.text(`${a.message} (${a.valueText}) — ${a.active ? 'ACTIVE' : 'CLEARED'}`, 140, y);
      doc.text(a.timestamp.slice(11), pageW - 36, y, { align: 'right' });
      y += 13;
    }
  }
  y += 10;

  sectionTitle('6. Documented Mathematical Assumptions');
  doc.setFontSize(7.8);
  for (const item of MODEL_DOCUMENTATION) {
    checkPage(34);
    doc.setFont('helvetica', 'bold');
    doc.text(`${item.section} [${item.classification}]`, 36, y);
    y += 10;
    doc.setFont('helvetica', 'normal');
    const wrapped = doc.splitTextToSize(`${item.equation} — ${item.assumptions}`, pageW - 72);
    doc.text(wrapped, 36, y);
    y += wrapped.length * 10 + 5;
  }

  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  doc.save(`sulfurpower-report-${stamp}.pdf`);
}
