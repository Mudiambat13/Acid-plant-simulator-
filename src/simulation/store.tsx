import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  OperatingMode,
  PidController,
  ScreenId,
  SequenceMode,
  SimState,
} from '../types/simulation';
import { createInitialState } from './initialState';
import { stepSimulation } from './engine';
import { fmtTimestampNow } from '../utils/format';

interface SimContextValue {
  state: SimState;
  activeScreen: ScreenId;
  setActiveScreen: (screen: ScreenId) => void;
  selectedEquipmentId: string | null;
  setSelectedEquipmentId: (id: string | null) => void;

  // Simulation controls
  toggleRunPause: () => void;
  stopSimulation: () => void;
  resetSimulation: () => void;
  setSimSpeed: (speed: number) => void;
  setOperatingMode: (mode: OperatingMode) => void;
  setSequenceMode: (seq: SequenceMode) => void;
  triggerESD: () => void;
  resetESD: () => void;

  // Equipment controls
  toggleEquipment: (id: string) => void;
  setEquipmentStatus: (id: string, status: 'RUNNING' | 'STOPPED' | 'STANDBY') => void;
  setValvePosition: (id: string, position: number) => void;
  resetEquipmentFault: (id: string) => void;

  // PID controls
  updatePid: (id: string, patch: Partial<Pick<PidController, 'setpoint' | 'kp' | 'ti' | 'td' | 'mode' | 'output'>>) => void;

  // Alarm controls
  ackAlarm: (id: string) => void;
  ackAllAlarms: () => void;
  clearResolvedAlarms: () => void;

  // Training faults & process parameters
  toggleFault: (faultId: string) => void;
  clearAllFaults: () => void;
  setDisturbance: (patch: {
    ambientCwTempBiasC?: number;
    sulfurFeedCoilTempSp?: number;
    sulfurFeedSupplyTph?: number;
    acidLoadingTargetTph?: number;
    substationTargetPhosphateMw?: number;
    substationTargetElectrolysisMw?: number;
    substationTargetTownGridMw?: number;
    substationTargetLoadBankMw?: number;
    roTargetRatePct?: number;
  }) => void;
}

const SimContext = createContext<SimContextValue | null>(null);

export const SimProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<SimState>(() => createInitialState());
  const [activeScreen, setActiveScreen] = useState<ScreenId>('overview');
  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string | null>(null);

  useEffect(() => {
    const intervalMs = 450;
    const timer = window.setInterval(() => {
      setState((prev) => {
        if (prev.runState !== 'RUNNING') return prev;
        return stepSimulation(prev, intervalMs / 1000);
      });
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, []);

  const toggleRunPause = useCallback(() => {
    setState((prev) => ({
      ...prev,
      runState: prev.runState === 'RUNNING' ? 'PAUSED' : 'RUNNING',
    }));
  }, []);

  const stopSimulation = useCallback(() => {
    setState((prev) => ({
      ...prev,
      runState: 'STOPPED',
    }));
  }, []);

  const resetSimulation = useCallback(() => {
    setState(createInitialState());
  }, []);

  const setSimSpeed = useCallback((speed: number) => {
    setState((prev) => ({ ...prev, simSpeed: speed }));
  }, []);

  const setOperatingMode = useCallback((mode: OperatingMode) => {
    setState((prev) => {
      const nextPids = { ...prev.pids };
      if (mode === 'MANUAL') {
        for (const k of Object.keys(nextPids)) {
          nextPids[k] = { ...nextPids[k], mode: 'MANUAL' };
        }
      } else if (mode === 'AUTO' && prev.sequenceMode !== 'ESD') {
        for (const k of Object.keys(nextPids)) {
          nextPids[k] = { ...nextPids[k], mode: 'AUTO' };
        }
      }
      return { ...prev, operatingMode: mode, pids: nextPids };
    });
  }, []);

  const setSequenceMode = useCallback((seq: SequenceMode) => {
    setState((prev) => {
      if (seq === 'STARTUP') {
        // Bring plant from cold/standby warm condition to demonstrate startup sequence
        const nextPids = { ...prev.pids };
        nextPids['FIC-201'] = { ...nextPids['FIC-201'], mode: 'AUTO', setpoint: 75 };
        nextPids['TIC-101'] = { ...nextPids['TIC-101'], mode: 'MANUAL', output: 0, setpoint: 720 };
        nextPids['SIC-501'] = { ...nextPids['SIC-501'], mode: 'MANUAL', output: 0, setpoint: 3000 };
        const nextEq = { ...prev.equipment };
        nextEq['BL-101'] = { ...nextEq['BL-101'], status: 'RUNNING' };
        nextEq['P-101A'] = { ...nextEq['P-101A'], status: 'RUNNING' };
        nextEq['P-201A'] = { ...nextEq['P-201A'], status: 'RUNNING' };
        nextEq['P-301A'] = { ...nextEq['P-301A'], status: 'RUNNING' };
        nextEq['P-302A'] = { ...nextEq['P-302A'], status: 'RUNNING' };
        nextEq['CW-101A'] = { ...nextEq['CW-101A'], status: 'RUNNING' };
        nextEq['CW-101B'] = { ...nextEq['CW-101B'], status: 'RUNNING' };
        nextEq['ST-101'] = { ...nextEq['ST-101'], status: 'STOPPED' };
        nextEq['GEN-101'] = { ...nextEq['GEN-101'], status: 'STOPPED' };
        nextEq['CB-102'] = { ...nextEq['CB-102'], status: 'STOPPED' };
        return {
          ...prev,
          runState: 'RUNNING',
          sequenceMode: 'STARTUP',
          operatingMode: prev.operatingMode === 'MANUAL' ? 'AUTO' : prev.operatingMode,
          pids: nextPids,
          equipment: nextEq,
          pv: {
            ...prev.pv,
            airFlowKnm3h: 62,
            sulfurFlowTph: 0,
            furnaceTemp: 410,
            whbGasOutTemp: 310,
            steamDrumPressureBar: 18.5,
            mainSteamPressureBar: 17.8,
            steamFlowTph: 14,
            turbineSpeedRpm: 0,
            generatorPowerMw: 0,
            startupStep: 1,
            startupLabel: 'Stage 1/5: Air Blower Ramp & Purge',
          },
        };
      }
      if (seq === 'NORMAL') {
        const nextPids = { ...prev.pids };
        nextPids['TIC-101'] = { ...nextPids['TIC-101'], mode: 'AUTO', setpoint: 1055 };
        nextPids['FIC-201'] = { ...nextPids['FIC-201'], mode: 'AUTO', setpoint: 168 };
        nextPids['LIC-201'] = { ...nextPids['LIC-201'], mode: 'AUTO', setpoint: 50 };
        nextPids['PIC-301'] = { ...nextPids['PIC-301'], mode: 'AUTO', setpoint: 42 };
        nextPids['SIC-501'] = { ...nextPids['SIC-501'], mode: 'AUTO', setpoint: 3000 };
        nextPids['FIC-401'] = { ...nextPids['FIC-401'], mode: 'AUTO', setpoint: 1150 };
        nextPids['AIC-301'] = { ...nextPids['AIC-301'], mode: 'AUTO', setpoint: 98.5 };
        const nextEq = { ...prev.equipment };
        if (nextEq['ST-101'].status !== 'RUNNING') nextEq['ST-101'] = { ...nextEq['ST-101'], status: 'RUNNING' };
        if (nextEq['CB-102'].status !== 'RUNNING') nextEq['CB-102'] = { ...nextEq['CB-102'], status: 'RUNNING' };
        return {
          ...prev,
          runState: 'RUNNING',
          sequenceMode: 'NORMAL',
          pids: nextPids,
          equipment: nextEq,
        };
      }
      return { ...prev, runState: 'RUNNING', sequenceMode: seq };
    });
  }, []);

  const triggerESD = useCallback(() => {
    setState((prev) => ({
      ...prev,
      runState: 'RUNNING',
      sequenceMode: 'ESD',
    }));
  }, []);

  const resetESD = useCallback(() => {
    setSequenceMode('STARTUP');
  }, [setSequenceMode]);

  const toggleEquipment = useCallback((id: string) => {
    setState((prev) => {
      const eq = prev.equipment[id];
      if (!eq || !eq.controllable || eq.status === 'FAULTED') return prev;
      const nextStatus = eq.status === 'RUNNING' ? 'STOPPED' : 'RUNNING';
      return {
        ...prev,
        equipment: {
          ...prev.equipment,
          [id]: { ...eq, status: nextStatus },
        },
      };
    });
  }, []);

  const setEquipmentStatus = useCallback((id: string, status: 'RUNNING' | 'STOPPED' | 'STANDBY') => {
    setState((prev) => {
      const eq = prev.equipment[id];
      if (!eq || eq.status === 'FAULTED') return prev;
      return {
        ...prev,
        equipment: {
          ...prev.equipment,
          [id]: { ...eq, status },
        },
      };
    });
  }, []);

  const setValvePosition = useCallback((id: string, position: number) => {
    const clamped = Math.max(0, Math.min(100, position));
    setState((prev) => {
      const eq = prev.equipment[id];
      if (!eq) return prev;
      const nextPids = { ...prev.pids };
      if (eq.pidId && nextPids[eq.pidId]) {
        nextPids[eq.pidId] = {
          ...nextPids[eq.pidId],
          mode: 'MANUAL',
          output: clamped,
        };
      }
      return {
        ...prev,
        equipment: {
          ...prev.equipment,
          [id]: { ...eq, position: clamped },
        },
        pids: nextPids,
      };
    });
  }, []);

  const resetEquipmentFault = useCallback((id: string) => {
    setState((prev) => {
      const eq = prev.equipment[id];
      if (!eq) return prev;
      const nextFaults = prev.faults.map((f) =>
        f.targetTag === id ? { ...f, active: false } : f
      );
      return {
        ...prev,
        faults: nextFaults,
        equipment: {
          ...prev.equipment,
          [id]: {
            ...eq,
            status: 'STOPPED',
            faultReason: undefined,
            health: Math.max(eq.health, 92),
          },
        },
      };
    });
  }, []);

  const updatePid = useCallback(
    (id: string, patch: Partial<Pick<PidController, 'setpoint' | 'kp' | 'ti' | 'td' | 'mode' | 'output'>>) => {
      setState((prev) => {
        const pid = prev.pids[id];
        if (!pid) return prev;
        const updated: PidController = {
          ...pid,
          ...patch,
          setpoint:
            patch.setpoint !== undefined
              ? Math.max(pid.minSp, Math.min(pid.maxSp, patch.setpoint))
              : pid.setpoint,
          kp: patch.kp !== undefined ? Math.max(0.05, Math.min(20, patch.kp)) : pid.kp,
          ti: patch.ti !== undefined ? Math.max(0.5, Math.min(300, patch.ti)) : pid.ti,
          td: patch.td !== undefined ? Math.max(0, Math.min(60, patch.td)) : pid.td,
          output:
            patch.output !== undefined
              ? Math.max(0, Math.min(100, patch.output))
              : pid.output,
        };
        const nextEq = { ...prev.equipment };
        if (patch.output !== undefined && nextEq[pid.cvTag]) {
          nextEq[pid.cvTag] = { ...nextEq[pid.cvTag], position: updated.output };
        }
        return {
          ...prev,
          pids: { ...prev.pids, [id]: updated },
          equipment: nextEq,
        };
      });
    },
    []
  );

  const ackAlarm = useCallback((id: string) => {
    const now = fmtTimestampNow();
    setState((prev) => ({
      ...prev,
      alarms: prev.alarms.map((a) =>
        a.id === id ? { ...a, acknowledged: true, ackTimestamp: now } : a
      ),
    }));
  }, []);

  const ackAllAlarms = useCallback(() => {
    const now = fmtTimestampNow();
    setState((prev) => ({
      ...prev,
      alarms: prev.alarms.map((a) =>
        a.acknowledged ? a : { ...a, acknowledged: true, ackTimestamp: now }
      ),
    }));
  }, []);

  const clearResolvedAlarms = useCallback(() => {
    setState((prev) => ({
      ...prev,
      alarms: prev.alarms.filter((a) => a.active),
    }));
  }, []);

  const toggleFault = useCallback((faultId: string) => {
    setState((prev) => {
      const target = prev.faults.find((f) => f.id === faultId);
      if (!target) return prev;
      const activate = !target.active;
      const nextFaults = prev.faults.map((f) =>
        f.id === faultId ? { ...f, active: activate } : f
      );
      const nextEq = { ...prev.equipment };

      const applyTrip = (eqId: string, reason: string) => {
        if (!nextEq[eqId]) return;
        nextEq[eqId] = activate
          ? { ...nextEq[eqId], status: 'FAULTED', faultReason: reason, health: 42 }
          : { ...nextEq[eqId], status: 'RUNNING', faultReason: undefined, health: 95 };
      };

      if (faultId === 'FAULT_SULFUR_PUMP') applyTrip('P-101A', 'Motor overload trip');
      if (faultId === 'FAULT_BFW_PUMP') applyTrip('P-201A', 'Seal failure / trip');
      if (faultId === 'FAULT_ACID_PUMP') applyTrip('P-301A', 'Shaft bearing trip');
      if (faultId === 'FAULT_CW_PUMP') applyTrip('CW-101A', 'Breaker trip');

      if (faultId === 'FAULT_CATALYST_FOULING') {
        nextEq['R-201'] = {
          ...nextEq['R-201'],
          health: activate ? 68 : 97,
          faultReason: activate ? 'Dust fouling on Bed 1 screen' : undefined,
        };
      }
      if (faultId === 'FAULT_CONDENSER_FOUL') {
        nextEq['CN-101'] = {
          ...nextEq['CN-101'],
          health: activate ? 64 : 95,
          faultReason: activate ? 'Tube-side mineral scaling' : undefined,
        };
      }
      if (faultId === 'FAULT_TURBINE_VIB') {
        nextEq['ST-101'] = {
          ...nextEq['ST-101'],
          health: activate ? 58 : 96,
          faultReason: activate ? 'High DE bearing vibration' : undefined,
        };
      }
      if (faultId === 'FAULT_TR201_COOLING') {
        nextEq['TR-201'] = {
          ...nextEq['TR-201'],
          health: activate ? 66 : 98,
          faultReason: activate ? 'ONAF forced cooling fan group trip' : undefined,
        };
      }
      if (faultId === 'FAULT_RO_FOULING') {
        nextEq['RO-601'] = {
          ...nextEq['RO-601'],
          health: activate ? 62 : 95,
          faultReason: activate ? 'RO membrane scaling & salt breakthrough' : undefined,
        };
      }

      return {
        ...prev,
        faults: nextFaults,
        equipment: nextEq,
      };
    });
  }, []);

  const clearAllFaults = useCallback(() => {
    setState((prev) => {
      const nextEq = { ...prev.equipment };
      for (const id of ['P-101A', 'P-201A', 'P-301A', 'CW-101A']) {
        if (nextEq[id]?.status === 'FAULTED') {
          nextEq[id] = { ...nextEq[id], status: 'RUNNING', faultReason: undefined, health: 96 };
        }
      }
      for (const id of ['R-201', 'CN-101', 'ST-101', 'TR-201', 'RO-601']) {
        if (nextEq[id]) {
          nextEq[id] = { ...nextEq[id], faultReason: undefined, health: 96 };
        }
      }
      return {
        ...prev,
        faults: prev.faults.map((f) => ({ ...f, active: false })),
        equipment: nextEq,
      };
    });
  }, []);

  const setDisturbance = useCallback(
    (patch: {
      ambientCwTempBiasC?: number;
      sulfurFeedCoilTempSp?: number;
      sulfurFeedSupplyTph?: number;
      acidLoadingTargetTph?: number;
      substationTargetPhosphateMw?: number;
      substationTargetElectrolysisMw?: number;
      substationTargetTownGridMw?: number;
      substationTargetLoadBankMw?: number;
      roTargetRatePct?: number;
    }) => {
      setState((prev) => ({
        ...prev,
        pv: { ...prev.pv, ...patch },
      }));
    },
    []
  );

  return (
    <SimContext.Provider
      value={{
        state,
        activeScreen,
        setActiveScreen,
        selectedEquipmentId,
        setSelectedEquipmentId,
        toggleRunPause,
        stopSimulation,
        resetSimulation,
        setSimSpeed,
        setOperatingMode,
        setSequenceMode,
        triggerESD,
        resetESD,
        toggleEquipment,
        setEquipmentStatus,
        setValvePosition,
        resetEquipmentFault,
        updatePid,
        ackAlarm,
        ackAllAlarms,
        clearResolvedAlarms,
        toggleFault,
        clearAllFaults,
        setDisturbance,
      }}
    >
      {children}
    </SimContext.Provider>
  );
};

export function useSim(): SimContextValue {
  const ctx = useContext(SimContext);
  if (!ctx) throw new Error('useSim must be used within SimProvider');
  return ctx;
}
