import React, { useState } from 'react';
import { SimProvider, useSim } from './simulation/store';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { AlarmBanner } from './components/layout/AlarmBanner';
import { TrainingFaultBar } from './components/layout/TrainingFaultBar';
import { EquipmentFaceplate } from './components/layout/EquipmentFaceplate';
import { PlantOverviewScreen } from './components/screens/PlantOverviewScreen';
import { ProcessSectionScreen } from './components/screens/ProcessSectionScreen';
import { InstrumentationScreen } from './components/screens/InstrumentationScreen';
import { PidControlScreen } from './components/screens/PidControlScreen';
import { AlarmManagementScreen } from './components/screens/AlarmManagementScreen';
import { HistoricalTrendsScreen } from './components/screens/HistoricalTrendsScreen';
import { ProductionReportsScreen } from './components/screens/ProductionReportsScreen';
import { EnergyBalanceScreen } from './components/screens/EnergyBalanceScreen';
import { SubstationScreen } from './components/screens/SubstationScreen';

const ScadaShell: React.FC = () => {
  const { activeScreen } = useSim();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const renderScreen = () => {
    switch (activeScreen) {
      case 'overview':
        return <PlantOverviewScreen />;
      case 'sulfur-handling':
      case 'sulfur-furnace':
      case 'whb':
      case 'converter':
      case 'absorption':
      case 'acid-storage':
      case 'steam-generation':
      case 'turbine-generator':
      case 'water-treatment':
      case 'electrical':
        return <ProcessSectionScreen screen={activeScreen} />;
      case 'substation':
        return <SubstationScreen />;
      case 'instrumentation':
        return <InstrumentationScreen />;
      case 'pid-control':
        return <PidControlScreen />;
      case 'alarms':
        return <AlarmManagementScreen />;
      case 'trends':
        return <HistoricalTrendsScreen />;
      case 'reports':
        return <ProductionReportsScreen />;
      case 'energy-balance':
        return <EnergyBalanceScreen />;
      default:
        return <PlantOverviewScreen />;
    }
  };

  return (
    <div className="min-h-screen flex bg-[#0B0F14] text-[#E2E8F0]">
      <Sidebar openMobile={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <AlarmBanner />
        <TrainingFaultBar />
        <main className="flex-1 p-3 lg:p-4 overflow-y-auto">
          {renderScreen()}
        </main>
      </div>
      <EquipmentFaceplate />
    </div>
  );
};

export function App() {
  return (
    <SimProvider>
      <ScadaShell />
    </SimProvider>
  );
}

export default App;
