export function fmt(val: number, decimals = 1): string {
  if (!Number.isFinite(val)) return '—';
  return val.toFixed(decimals);
}

export function fmtSimClock(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
}

export function fmtTimeLabel(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const hrs = Math.floor(s / 3600);
  const pad = (n: number) => String(n).padStart(2, '0');
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export function fmtTimestampNow(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
