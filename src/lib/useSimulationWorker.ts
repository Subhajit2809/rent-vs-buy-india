import { useRef, useCallback } from 'react';
import { runMonteCarloSimulation } from './monteCarloSimulation';
import type { CalculatorInputs, SimulationResult } from './types';

/**
 * Runs the Monte Carlo simulation in a Web Worker when available,
 * falling back to main-thread execution otherwise.
 */
export function useSimulationWorker() {
  const workerRef = useRef<Worker | null>(null);
  const supportsWorker = useRef<boolean>(typeof Worker !== 'undefined');

  const run = useCallback(
    (inputs: CalculatorInputs): Promise<SimulationResult> => {
      // ── Web Worker path ──────────────────────────────────────────────
      if (supportsWorker.current) {
        return new Promise((resolve) => {
          try {
            // Terminate any previous worker to avoid stale results
            workerRef.current?.terminate();

            const worker = new Worker(
              new URL('./simulation.worker.ts', import.meta.url),
            );
            workerRef.current = worker;

            worker.onmessage = (e: MessageEvent<SimulationResult>) => {
              resolve(e.data);
              worker.terminate();
              workerRef.current = null;
            };

            worker.onerror = (err) => {
              console.warn('Worker error, falling back to main thread:', err.message);
              worker.terminate();
              workerRef.current = null;
              // Fallback
              supportsWorker.current = false;
              resolve(runMonteCarloSimulation(inputs));
            };

            worker.postMessage({ inputs });
          } catch {
            // Worker creation failed — disable for future calls
            supportsWorker.current = false;
            resolve(runMonteCarloSimulation(inputs));
          }
        });
      }

      // ── Main-thread fallback ─────────────────────────────────────────
      return Promise.resolve(runMonteCarloSimulation(inputs));
    },
    [],
  );

  const terminate = useCallback(() => {
    workerRef.current?.terminate();
    workerRef.current = null;
  }, []);

  return { run, terminate };
}
