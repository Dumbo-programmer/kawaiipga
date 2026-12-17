import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  clockFabric,
  coordKey,
  evaluateFabric,
  formatBlockId,
  LUT_PRESETS,
} from '../fpga/logic';
import { buildPresetFabric } from '../fpga/presets';
import { addRouteToFabric, removeRouteFromFabric } from '../fpga/router';
import type {
  Bit,
  BlockType,
  EvaluationResult,
  FabricState,
  PinRef,
  PresetName,
} from '../fpga/types';

const STORAGE_KEY = 'fpga_explorable_state_v1';

interface FpgaContextValue {
  fabric: FabricState;
  evaluation: EvaluationResult;
  selectedBlockId: string | null;
  setSelectedBlockId: (id: string | null) => void;
  routeError: string | null;
  clearRouteError: () => void;
  setPreset: (preset: PresetName) => void;
  toggleInput: (row: number, col: number) => void;
  placeBlock: (row: number, col: number, type: BlockType, label?: string) => void;
  clearBlock: (row: number, col: number) => void;
  updateLutBit: (row: number, col: number, bitIndex: number) => void;
  setLutBits: (row: number, col: number, bits: [Bit, Bit, Bit, Bit]) => void;
  toggleBlockFF: (row: number, col: number) => void;
  connectPins: (from: PinRef, to: PinRef) => boolean;
  removeRoute: (routeId: string) => void;
  stepClock: () => void;
  replaceFabric: (next: FabricState) => void;
}

const FpgaContext = createContext<FpgaContextValue | null>(null);

function loadInitialFabric(): FabricState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FabricState;
      if (parsed && parsed.gridSize === 8 && parsed.blocks && Array.isArray(parsed.routes)) {
        return evaluateFabric(parsed).nextState;
      }
    }
  } catch {
    // Ignore malformed localStorage
  }
  return buildPresetFabric('HALF_ADDER');
}

export const FpgaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [rawFabric, setRawFabric] = useState<FabricState>(loadInitialFabric);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(() => {
    const initial = loadInitialFabric();
    const active = Object.values(initial.blocks).find((b) => b.type === 'LUT');
    return active?.id ?? null;
  });
  const [routeError, setRouteError] = useState<string | null>(null);

  const evaluation = useMemo(() => evaluateFabric(rawFabric), [rawFabric]);
  const fabric = evaluation.nextState;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fabric));
    } catch {
      // Ignore storage quota errors
    }
  }, [fabric]);

  const clearRouteError = useCallback(() => setRouteError(null), []);

  const setPreset = useCallback((preset: PresetName) => {
    const next = buildPresetFabric(preset);
    setRawFabric(next);
    setRouteError(null);
    const firstLut = Object.values(next.blocks).find((b) => b.type === 'LUT');
    setSelectedBlockId(firstLut?.id ?? null);
  }, []);

  const toggleInput = useCallback((row: number, col: number) => {
    setRawFabric((prev) => {
      const key = coordKey(row, col);
      const block = prev.blocks[key];
      if (!block || block.type !== 'INPUT') return prev;
      const nextVal: Bit = block.inputValue === 1 ? 0 : 1;
      return {
        ...prev,
        blocks: {
          ...prev.blocks,
          [key]: {
            ...block,
            inputValue: nextVal,
            outputValue: nextVal,
          },
        },
      };
    });
  }, []);

  const placeBlock = useCallback(
    (row: number, col: number, type: BlockType, customLabel?: string) => {
      setRawFabric((prev) => {
        const key = coordKey(row, col);
        const existing = prev.blocks[key];
        const newId = formatBlockId(row, col, type);
        const remainingRoutes = existing
          ? prev.routes.filter((r) => r.from.blockId !== existing.id && r.to.blockId !== existing.id)
          : prev.routes;

        let defaultBits: [Bit, Bit, Bit, Bit] = [0, 1, 1, 0];
        if (type === 'AND') defaultBits = [...LUT_PRESETS.AND];
        if (type === 'XOR') defaultBits = [...LUT_PRESETS.XOR];
        if (type === 'INV') defaultBits = [...LUT_PRESETS.INV_A];

        const countOfType = Object.values(prev.blocks).filter((b) => b.type === type).length + 1;
        const label =
          customLabel ??
          (type === 'INPUT'
            ? `IN_${countOfType}`
            : type === 'OUTPUT'
              ? `OUT_${countOfType}`
              : `${type}_${row}${col}`);

        return {
          ...prev,
          preset: 'CUSTOM',
          routes: remainingRoutes,
          blocks: {
            ...prev.blocks,
            [key]: {
              id: newId,
              row,
              col,
              type,
              label,
              lutBits: defaultBits,
              useFlipFlop: type === 'FF',
              ffState: 0,
              inputValue: 0,
              lastInputs: { a: 0, b: 0 },
              outputValue: 0,
              active: type !== 'EMPTY',
            },
          },
        };
      });
      setSelectedBlockId(formatBlockId(row, col, type));
      setRouteError(null);
    },
    [],
  );

  const clearBlock = useCallback((row: number, col: number) => {
    setRawFabric((prev) => {
      const key = coordKey(row, col);
      const existing = prev.blocks[key];
      if (!existing) return prev;
      const emptyId = formatBlockId(row, col, 'EMPTY');
      return {
        ...prev,
        preset: 'CUSTOM',
        routes: prev.routes.filter(
          (r) => r.from.blockId !== existing.id && r.to.blockId !== existing.id,
        ),
        blocks: {
          ...prev.blocks,
          [key]: {
            id: emptyId,
            row,
            col,
            type: 'EMPTY',
            label: emptyId,
            lutBits: [0, 0, 0, 0],
            useFlipFlop: false,
            ffState: 0,
            inputValue: 0,
            lastInputs: { a: 0, b: 0 },
            outputValue: 0,
            active: false,
          },
        },
      };
    });
    setRouteError(null);
  }, []);

  const updateLutBit = useCallback((row: number, col: number, bitIndex: number) => {
    setRawFabric((prev) => {
      const key = coordKey(row, col);
      const block = prev.blocks[key];
      if (!block) return prev;
      const nextBits = [...block.lutBits] as [Bit, Bit, Bit, Bit];
      nextBits[bitIndex] = nextBits[bitIndex] === 1 ? 0 : 1;
      return {
        ...prev,
        preset: 'CUSTOM',
        blocks: {
          ...prev.blocks,
          [key]: {
            ...block,
            lutBits: nextBits,
          },
        },
      };
    });
  }, []);

  const setLutBits = useCallback((row: number, col: number, bits: [Bit, Bit, Bit, Bit]) => {
    setRawFabric((prev) => {
      const key = coordKey(row, col);
      const block = prev.blocks[key];
      if (!block) return prev;
      return {
        ...prev,
        preset: 'CUSTOM',
        blocks: {
          ...prev.blocks,
          [key]: {
            ...block,
            lutBits: [...bits] as [Bit, Bit, Bit, Bit],
          },
        },
      };
    });
  }, []);

  const toggleBlockFF = useCallback((row: number, col: number) => {
    setRawFabric((prev) => {
      const key = coordKey(row, col);
      const block = prev.blocks[key];
      if (!block) return prev;
      return {
        ...prev,
        preset: 'CUSTOM',
        blocks: {
          ...prev.blocks,
          [key]: {
            ...block,
            useFlipFlop: !block.useFlipFlop,
          },
        },
      };
    });
  }, []);

  const connectPins = useCallback((from: PinRef, to: PinRef): boolean => {
    let ok = false;
    setRawFabric((prev) => {
      const res = addRouteToFabric(prev, from, to);
      if (!res.validation.valid) {
        setRouteError(res.validation.reason ?? 'Invalid routing connection.');
        ok = false;
        return prev;
      }
      setRouteError(null);
      ok = true;
      return res.state;
    });
    return ok;
  }, []);

  const removeRoute = useCallback((routeId: string) => {
    setRawFabric((prev) => removeRouteFromFabric(prev, routeId));
    setRouteError(null);
  }, []);

  const stepClock = useCallback(() => {
    setRawFabric((prev) => clockFabric(prev).nextState);
  }, []);

  const replaceFabric = useCallback((next: FabricState) => {
    const evalNext = evaluateFabric(next).nextState;
    setRawFabric(evalNext);
    setRouteError(null);
    const firstActive = Object.values(evalNext.blocks).find((b) => b.type === 'LUT' || b.type === 'FF');
    setSelectedBlockId(firstActive?.id ?? null);
  }, []);

  return (
    <FpgaContext.Provider
      value={{
        fabric,
        evaluation,
        selectedBlockId,
        setSelectedBlockId,
        routeError,
        clearRouteError,
        setPreset,
        toggleInput,
        placeBlock,
        clearBlock,
        updateLutBit,
        setLutBits,
        toggleBlockFF,
        connectPins,
        removeRoute,
        stepClock,
        replaceFabric,
      }}
    >
      {children}
    </FpgaContext.Provider>
  );
};

export function useFpga(): FpgaContextValue {
  const ctx = useContext(FpgaContext);
  if (!ctx) throw new Error('useFpga must be used inside FpgaProvider');
  return ctx;
}
