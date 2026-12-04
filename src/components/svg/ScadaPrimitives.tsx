import React from 'react';
import { EquipmentStatus } from '../../types/simulation';

/** Stream color constants following industrial PFD conventions */
export const STREAM_COLORS = {
  sulfur: '#EAB308',     // Molten sulfur (amber yellow)
  air: '#94A3B8',        // Combustion dry air (cool silver)
  hotGas: '#F97316',     // SO2 / SO3 hot process gas (thermal orange)
  warmGas: '#FB923C',    // Cooled process gas
  tailGas: '#64748B',    // Stack tail gas
  steam: '#7DD3FC',      // HP superheated steam (ice cyan)
  water: '#3B82F6',      // BFW / condensate / cooling water (steel blue)
  acid: '#DB2777',       // 98.5% H2SO4 (acid rose-magenta)
  electric: '#10B981',   // Electrical power bus (emerald)
};

export function statusStroke(status: EquipmentStatus): string {
  switch (status) {
    case 'RUNNING':
      return '#10B981';
    case 'FAULTED':
    case 'TRIPPED':
      return '#EF4444';
    case 'STANDBY':
      return '#38BDF8';
    default:
      return '#64748B';
  }
}

export function statusFill(status: EquipmentStatus): string {
  switch (status) {
    case 'RUNNING':
      return '#0F2922';
    case 'FAULTED':
    case 'TRIPPED':
      return '#3A1219';
    case 'STANDBY':
      return '#0F2333';
    default:
      return '#161E29';
  }
}

/** Animated industrial pipeline with directional overlay dashes */
export const PipeLine: React.FC<{
  d: string;
  color: string;
  active?: boolean;
  speed?: 'fast' | 'med' | 'slow';
  width?: number;
  label?: string;
  labelX?: number;
  labelY?: number;
}> = ({ d, color, active = true, speed = 'med', width = 4, label, labelX, labelY }) => {
  const animClass = !active
    ? 'pipe-flow-stopped'
    : speed === 'fast'
    ? 'pipe-flow-fast'
    : speed === 'slow'
    ? 'pipe-flow-slow'
    : 'pipe-flow-med';

  return (
    <g>
      {/* Base pipe body */}
      <path
        d={d}
        fill="none"
        stroke={active ? color : '#334155'}
        strokeOpacity={active ? 0.35 : 0.4}
        strokeWidth={width + 2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Core line */}
      <path
        d={d}
        fill="none"
        stroke={active ? color : '#475569'}
        strokeOpacity={active ? 0.85 : 0.5}
        strokeWidth={width * 0.55}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Animated stream pulses */}
      {active && (
        <path
          d={d}
          fill="none"
          stroke="#F8FAFC"
          strokeOpacity={0.65}
          strokeWidth={Math.max(1.5, width * 0.42)}
          strokeDasharray="6 26"
          strokeLinejoin="round"
          strokeLinecap="round"
          className={animClass}
        />
      )}
      {label && labelX !== undefined && labelY !== undefined && (
        <text
          x={labelX}
          y={labelY}
          textAnchor="middle"
          className="fill-slate-400 text-[9px] font-mono"
        >
          {label}
        </text>
      )}
    </g>
  );
};

/** Directional inline pipe arrow triangle */
export const FlowArrow: React.FC<{
  x: number;
  y: number;
  angle?: number;
  color: string;
}> = ({ x, y, angle = 0, color }) => (
  <polygon
    points="-5,-3.5 5,0 -5,3.5"
    fill={color}
    transform={`translate(${x},${y}) rotate(${angle})`}
  />
);

/** Crisp ISA-style live telemetry readout box */
export const TagReadout: React.FC<{
  x: number;
  y: number;
  tag: string;
  value: string;
  unit?: string;
  alarm?: boolean;
  accent?: string;
  width?: number;
}> = ({ x, y, tag, value, unit, alarm = false, accent = '#38BDF8', width = 76 }) => (
  <g transform={`translate(${x},${y})`}>
    <rect
      x={0}
      y={0}
      width={width}
      height={28}
      rx={2}
      fill={alarm ? '#350F16' : '#0B1017'}
      stroke={alarm ? '#EF4444' : '#2A394D'}
      strokeWidth={alarm ? 1.4 : 1}
    />
    <text
      x={4}
      y={10}
      fill={alarm ? '#FCA5A5' : '#94A3B8'}
      fontSize="8"
      fontFamily="IBM Plex Mono, monospace"
    >
      {tag}
    </text>
    <text
      x={width - 4}
      y={22}
      textAnchor="end"
      fill={alarm ? '#FECACA' : accent}
      fontSize="10"
      fontWeight="600"
      fontFamily="IBM Plex Mono, monospace"
    >
      {value}
      {unit ? ` ${unit}` : ''}
    </text>
  </g>
);

/** ISA circular instrument bubble symbol */
export const InstrumentBubble: React.FC<{
  cx: number;
  cy: number;
  code: string;
  num: string;
  alarm?: boolean;
}> = ({ cx, cy, code, num, alarm }) => (
  <g>
    <circle
      cx={cx}
      cy={cy}
      r={13}
      fill={alarm ? '#3A1219' : '#0E151E'}
      stroke={alarm ? '#EF4444' : '#64748B'}
      strokeWidth={1.2}
    />
    <line x1={cx - 12} y1={cy} x2={cx + 12} y2={cy} stroke={alarm ? '#EF4444' : '#475569'} strokeWidth={0.8} />
    <text x={cx} y={cy - 3} textAnchor="middle" fontSize="7.5" fontWeight="600" fill="#E2E8F0" fontFamily="IBM Plex Mono, monospace">
      {code}
    </text>
    <text x={cx} y={cy + 8} textAnchor="middle" fontSize="7" fill="#94A3B8" fontFamily="IBM Plex Mono, monospace">
      {num}
    </text>
  </g>
);

/** Centrifugal Pump symbol (clickable) */
export const PumpSymbol: React.FC<{
  cx: number;
  cy: number;
  tag: string;
  status: EquipmentStatus;
  onClick: () => void;
  r?: number;
}> = ({ cx, cy, tag, status, onClick, r = 14 }) => {
  const stroke = statusStroke(status);
  const fill = statusFill(status);
  return (
    <g onClick={onClick} className="cursor-pointer group">
      <title>{`${tag} (${status}) — Click to open faceplate`}</title>
      {/* Base trapezoid */}
      <polygon
        points={`${cx - r * 0.7},${cy + r * 0.9} ${cx + r * 0.7},${cy + r * 0.9} ${cx + r * 0.45},${cy + r * 0.2} ${cx - r * 0.45},${cy + r * 0.2}`}
        fill="#1E293B"
        stroke={stroke}
        strokeWidth={1.2}
      />
      {/* Casing */}
      <circle cx={cx} cy={cy} r={r} fill={fill} stroke={stroke} strokeWidth={1.8} />
      {/* Discharge triangle */}
      <polygon
        points={`${cx - 5},${cy - 5} ${cx + 7},${cy} ${cx - 5},${cy + 5}`}
        fill={stroke}
      />
      <text
        x={cx}
        y={cy + r + 13}
        textAnchor="middle"
        fontSize="8.5"
        fontWeight="600"
        fill="#CBD5E1"
        fontFamily="IBM Plex Mono, monospace"
      >
        {tag}
      </text>
    </g>
  );
};

/** Actuated Control Valve symbol (bowtie + diaphragm actuator) */
export const ControlValveSymbol: React.FC<{
  cx: number;
  cy: number;
  tag: string;
  position: number;
  onClick: () => void;
  vertical?: boolean;
}> = ({ cx, cy, tag, position, onClick, vertical = false }) => {
  const isOpen = position > 2;
  const color = position < 2 ? '#EF4444' : position > 92 ? '#F59E0B' : '#38BDF8';
  return (
    <g onClick={onClick} className="cursor-pointer">
      <title>{`${tag}: ${position.toFixed(1)}% open — Click to adjust`}</title>
      <g transform={`translate(${cx},${cy}) rotate(${vertical ? 90 : 0})`}>
        {/* Bowtie body */}
        <polygon points="-11,-7 0,0 -11,7" fill={isOpen ? '#0F2333' : '#3A1219'} stroke={color} strokeWidth={1.5} />
        <polygon points="11,-7 0,0 11,7" fill={isOpen ? '#0F2333' : '#3A1219'} stroke={color} strokeWidth={1.5} />
        {/* Stem & Actuator dome */}
        <line x1={0} y1={0} x2={0} y2={-11} stroke={color} strokeWidth={1.4} />
        <path d="M -8,-11 A 8,6 0 0,1 8,-11 Z" fill="#131A24" stroke={color} strokeWidth={1.4} />
      </g>
      <text
        x={cx}
        y={cy + (vertical ? 19 : 18)}
        textAnchor="middle"
        fontSize="8"
        fontFamily="IBM Plex Mono, monospace"
        fill="#CBD5E1"
      >
        {tag}
      </text>
      <text
        x={cx}
        y={cy + (vertical ? 28 : 27)}
        textAnchor="middle"
        fontSize="7.5"
        fontFamily="IBM Plex Mono, monospace"
        fill={color}
      >
        {position.toFixed(0)}%
      </text>
    </g>
  );
};

/** Vertical Storage Tank with animated liquid level fill */
export const TankSymbol: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  levelPct: number;
  liquidColor: string;
  tag: string;
  label: string;
  status: EquipmentStatus;
  onClick: () => void;
}> = ({ x, y, w, h, levelPct, liquidColor, tag, label, status, onClick }) => {
  const clamped = Math.max(0, Math.min(100, levelPct));
  const fillH = ((h - 14) * clamped) / 100;
  const fillY = y + h - 4 - fillH;
  const stroke = status === 'FAULTED' ? '#EF4444' : '#475569';

  return (
    <g onClick={onClick} className="cursor-pointer">
      <title>{`${tag} ${label} (${clamped.toFixed(1)}%) — Click for faceplate`}</title>
      {/* Roof */}
      <path
        d={`M ${x},${y + 10} Q ${x + w / 2},${y - 4} ${x + w},${y + 10}`}
        fill="#192230"
        stroke={stroke}
        strokeWidth={1.6}
      />
      {/* Body */}
      <rect x={x} y={y + 10} width={w} height={h - 10} fill="#101720" stroke={stroke} strokeWidth={1.6} />
      {/* Liquid fill */}
      <rect
        x={x + 2}
        y={fillY}
        width={w - 4}
        height={Math.max(0, fillH)}
        fill={liquidColor}
        fillOpacity={0.55}
      />
      {/* Meniscus line */}
      {clamped > 1 && (
        <line
          x1={x + 2}
          y1={fillY}
          x2={x + w - 2}
          y2={fillY}
          stroke={liquidColor}
          strokeWidth={1.6}
        />
      )}
      {/* Level tick marks */}
      {[25, 50, 75].map((pct) => {
        const ty = y + h - 4 - ((h - 14) * pct) / 100;
        return <line key={pct} x1={x + w - 6} y1={ty} x2={x + w} y2={ty} stroke="#64748B" strokeWidth={0.8} />;
      })}
      {/* Percentage text */}
      <text
        x={x + w / 2}
        y={y + h / 2 + 5}
        textAnchor="middle"
        fontSize="11"
        fontWeight="700"
        fill="#F8FAFC"
        fontFamily="IBM Plex Mono, monospace"
      >
        {clamped.toFixed(0)}%
      </text>
      <text
        x={x + w / 2}
        y={y + h + 13}
        textAnchor="middle"
        fontSize="9"
        fontWeight="600"
        fill="#E2E8F0"
        fontFamily="IBM Plex Mono, monospace"
      >
        {tag}
      </text>
      <text
        x={x + w / 2}
        y={y + h + 23}
        textAnchor="middle"
        fontSize="8"
        fill="#94A3B8"
      >
        {label}
      </text>
    </g>
  );
};

/** Shell-and-tube Heat Exchanger symbol */
export const HeatExchangerSymbol: React.FC<{
  cx: number;
  cy: number;
  r?: number;
  tag: string;
  label?: string;
  accent?: string;
  onClick: () => void;
}> = ({ cx, cy, r = 18, tag, label, accent = '#38BDF8', onClick }) => (
  <g onClick={onClick} className="cursor-pointer">
    <title>{`${tag} ${label ?? ''} — Click for faceplate`}</title>
    <circle cx={cx} cy={cy} r={r} fill="#131B26" stroke={accent} strokeWidth={1.6} />
    <polyline
      points={`${cx - r + 4},${cy} ${cx - r / 3},${cy - r / 2.2} ${cx + r / 3},${cy + r / 2.2} ${cx + r - 4},${cy}`}
      fill="none"
      stroke={accent}
      strokeWidth={1.5}
      strokeLinejoin="round"
    />
    <text x={cx} y={cy + r + 12} textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#E2E8F0" fontFamily="IBM Plex Mono, monospace">
      {tag}
    </text>
    {label && (
      <text x={cx} y={cy + r + 21} textAnchor="middle" fontSize="7.5" fill="#94A3B8">
        {label}
      </text>
    )}
  </g>
);
