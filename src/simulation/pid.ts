import { PidController } from '../types/simulation';

/**
 * Standard ISA Discrete PID Controller with:
 * - Anti-windup clamping
 * - Bumpless MANUAL -> AUTO initialization
 * - Filtered derivative kick suppression (derivative on error clamped)
 * - Direct or reverse acting polarity
 */
export function stepPidController(
  pid: PidController,
  pv: number,
  dt: number,
  simTimeSec: number,
  recordHistory: boolean
): PidController {
  const safeDt = Math.max(0.05, Math.min(dt, 5.0));
  const rawError = pid.setpoint - pv;
  // Normalize error by setpoint span so tuning constants stay readable and stable
  const span = Math.max(1e-3, pid.maxSp - pid.minSp);
  const normError = ((pid.reverseActing ? rawError : -rawError) / span) * 100;

  let output = pid.output;
  let integral = pid.integral;
  let pTerm = pid.pTerm;
  let iTerm = pid.iTerm;
  let dTerm = pid.dTerm;

  if (pid.mode === 'AUTO') {
    pTerm = pid.kp * normError;

    const ti = Math.max(0.5, pid.ti);
    const candidateIntegral = integral + (normError * safeDt) / ti;
    const candidateITerm = pid.kp * candidateIntegral;

    const deriv = (normError - pid.prevError) / safeDt;
    const rawD = pid.kp * pid.td * deriv;
    dTerm = Math.max(-20, Math.min(20, rawD));

    const unconstrained = pTerm + candidateITerm + dTerm;

    // Conditional integration anti-windup
    if (unconstrained > 100) {
      output = 100;
      if (normError < 0) {
        integral = candidateIntegral;
      }
    } else if (unconstrained < 0) {
      output = 0;
      if (normError > 0) {
        integral = candidateIntegral;
      }
    } else {
      output = unconstrained;
      integral = candidateIntegral;
    }

    iTerm = pid.kp * integral;
  } else {
    // Track output for bumpless transfer back to AUTO
    pTerm = pid.kp * normError;
    dTerm = 0;
    const safeKp = Math.max(0.05, Math.abs(pid.kp));
    integral = (output - pTerm) / safeKp;
    iTerm = output - pTerm;
  }

  let history = pid.history;
  if (recordHistory) {
    const next = {
      t: Math.round(simTimeSec),
      sp: Number(pid.setpoint.toFixed(2)),
      pv: Number(pv.toFixed(2)),
      op: Number(output.toFixed(1)),
    };
    history = history.length >= 60 ? [...history.slice(1), next] : [...history, next];
  }

  return {
    ...pid,
    pv,
    output: Math.max(0, Math.min(100, output)),
    integral,
    prevError: normError,
    pTerm,
    iTerm,
    dTerm,
    history,
  };
}
