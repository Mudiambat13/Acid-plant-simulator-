import React from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BatteryCharging,
  Building2,
  Cylinder,
  Droplets,
  FileText,
  Flame,
  Gauge,
  Layers,
  LayoutDashboard,
  Sliders,
  Thermometer,
  Waves,
  Wind,
  X,
  Zap,
  Database,
} from 'lucide-react';
import { ScreenId } from '../../types/simulation';
import { useSim } from '../../simulation/store';

export interface NavItem {
  id: ScreenId;
  label: string;
  code: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_GROUPS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: 'Overview',
    items: [
      { id: 'overview', label: 'Plant Overview', code: '01', icon: LayoutDashboard },
    ],
  },
  {
    title: 'Sulfuric Acid DCDA',
    items: [
      { id: 'sulfur-handling', label: 'Sulfur Handling', code: '02', icon: Cylinder },
      { id: 'sulfur-furnace', label: 'Sulfur Furnace', code: '03', icon: Flame },
      { id: 'whb', label: 'Waste Heat Boiler', code: '04', icon: Thermometer },
      { id: 'converter', label: 'Catalytic Converter', code: '05', icon: Layers },
      { id: 'absorption', label: 'Absorption System', code: '06', icon: Droplets },
      { id: 'acid-storage', label: 'Acid Storage', code: '07', icon: Database },
    ],
  },
  {
    title: 'Water & Power Cycle',
    items: [
      { id: 'water-treatment', label: 'Water Treatment', code: '08', icon: Waves },
      { id: 'steam-generation', label: 'Steam Generation', code: '09', icon: Wind },
      { id: 'turbine-generator', label: 'Turbine & Generator', code: '10', icon: BatteryCharging },
      { id: 'electrical', label: 'Electrical Distribution', code: '11', icon: Zap },
      { id: 'substation', label: 'Power Substation', code: '12', icon: Building2 },
    ],
  },
  {
    title: 'Control & Analytics',
    items: [
      { id: 'instrumentation', label: 'Instrumentation', code: '13', icon: Gauge },
      { id: 'pid-control', label: 'PID Control', code: '14', icon: Sliders },
      { id: 'alarms', label: 'Alarm Management', code: '15', icon: AlertTriangle },
      { id: 'trends', label: 'Historical Trends', code: '16', icon: Activity },
      { id: 'reports', label: 'Production Reports', code: '17', icon: FileText },
      { id: 'energy-balance', label: 'Energy Balance', code: '18', icon: BarChart3 },
    ],
  },
];

export const SCREEN_META: Record<ScreenId, { title: string; subtitle: string }> = {
  overview: { title: 'Plant Overview', subtitle: 'Integrated DCDA sulfuric acid, water treatment, Rankine power & SS-200 mimic' },
  'sulfur-handling': { title: 'Sulfur Handling', subtitle: 'Section A · Storage, melting, filtration & feed pumps' },
  'sulfur-furnace': { title: 'Sulfur Furnace', subtitle: 'Section B · Dry air blower, preheater & combustion S + O₂ → SO₂' },
  whb: { title: 'Waste Heat Boiler', subtitle: 'Section C · Primary fire-tube process gas cooling & heat capture' },
  converter: { title: 'Catalytic Converter', subtitle: 'Section D · 4-bed V₂O₅ / Cs DCDA conversion 2SO₂ + O₂ ⇌ 2SO₃' },
  absorption: { title: 'Absorption System', subtitle: 'Section E · Intermediate & final towers, acid coolers & dilution' },
  'acid-storage': { title: 'Acid Storage', subtitle: 'Section F · 4 × 3,000 t H₂SO₄ tanks & 3 tanker truck loading bays' },
  'water-treatment': { title: 'Water Treatment', subtitle: 'Clarifier, 2-pass RO, mixed-bed DM polisher & CT-501 cooling tower' },
  'steam-generation': { title: 'Steam Generation', subtitle: 'HP steam drum, economizer, superheater, deaerator & BFW pumps' },
  'turbine-generator': { title: 'Turbine & Generator', subtitle: 'Condensing steam turbine, Rankine expansion, condenser & CW loop' },
  electrical: { title: 'Electrical Distribution', subtitle: '11 kV gen bus, 6.6 kV plant MCCs, EDG-101 standby & 132 kV export' },
  substation: { title: 'Power Substation', subtitle: 'SS-200 · 132 kV / 33 kV / 11 kV industrial & municipal consumer station' },
  instrumentation: { title: 'Instrumentation', subtitle: 'ISA tag directory, live process values, alarm limits & trends' },
  'pid-control': { title: 'PID Control', subtitle: 'Configurable industrial feedback loops with AUTO/MANUAL control' },
  alarms: { title: 'Alarm Management', subtitle: 'ISA-18.2 prioritized alarm console, acknowledgement & history' },
  trends: { title: 'Historical Trends', subtitle: 'Multi-pen process data recorder & live trend inspection' },
  reports: { title: 'Production Reports', subtitle: 'Shift summary, steam & sulfur balance, CSV and PDF export' },
  'energy-balance': { title: 'Energy Balance', subtitle: 'First-law enthalpy balance, Sankey flow & model documentation' },
};

interface SidebarProps {
  openMobile: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ openMobile, onCloseMobile }) => {
  const { state, activeScreen, setActiveScreen } = useSim();
  const activeAlarms = state.alarms.filter((a) => a.active);
  const unackCount = activeAlarms.filter((a) => !a.acknowledged).length;
  const activeFaults = state.faults.filter((f) => f.active).length;

  const content = (
    <aside className="flex flex-col h-full w-60 bg-[#0F151D] border-r border-[#243042] select-none">
      {/* Brand Header */}
      <div className="flex items-center justify-between h-12 px-4 border-b border-[#243042] shrink-0">
        <button
          type="button"
          onClick={() => {
            setActiveScreen('overview');
            onCloseMobile();
          }}
          className="text-left text-sm font-semibold tracking-tight text-slate-100 hover:text-sky-300 transition-colors whitespace-nowrap"
        >
          SulfurPower DCDA
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1 text-slate-400 hover:text-slate-100"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <div className="px-2.5 pb-1.5 text-[11px] font-medium text-slate-500">
              {group.title}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeScreen === item.id;
                const showAlarmCount = item.id === 'alarms' && activeAlarms.length > 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveScreen(item.id);
                      onCloseMobile();
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded text-xs transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#192636] text-sky-300 font-medium border border-sky-500/35'
                        : 'text-slate-300 hover:bg-[#151E29] hover:text-slate-100 border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-sky-400' : 'text-slate-500'}`} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {showAlarmCount ? (
                      <span
                        className={`font-mono tabular-nums text-[11px] font-semibold ${
                          unackCount > 0 ? 'text-rose-400 alarm-unack-flash' : 'text-amber-400'
                        }`}
                      >
                        {activeAlarms.length}
                      </span>
                    ) : (
                      <span className="font-mono tabular-nums text-[10px] text-slate-600 shrink-0">
                        {item.code}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Quiet Plant Summary Footer */}
      <div className="px-4 py-2.5 border-t border-[#243042] text-[11px] text-slate-400 font-mono tabular-nums space-y-1 shrink-0 bg-[#0C1117]">
        <div className="flex items-center justify-between">
          <span className="text-slate-500">H₂SO₄ Rate</span>
          <span className="text-slate-200">{state.pv.acidProdTpd.toFixed(0)} t/d</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-500">Power Gross</span>
          <span className="text-emerald-400">{state.pv.generatorPowerMw.toFixed(2)} MW</span>
        </div>
        {activeFaults > 0 && (
          <div className="flex items-center justify-between text-amber-400 pt-0.5">
            <span>Active Faults</span>
            <span>{activeFaults}</span>
          </div>
        )}
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <div className="hidden lg:block shrink-0 h-screen sticky top-0">{content}</div>

      {/* Mobile slide-over sidebar */}
      {openMobile && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
};
