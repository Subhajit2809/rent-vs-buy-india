import { runMonteCarloSimulation } from './monteCarloSimulation';
import type { CalculatorInputs } from './types';

interface WorkerMessage {
  inputs: CalculatorInputs;
  seed?: number;
}

self.onmessage = (e: MessageEvent<WorkerMessage>) => {
  const { inputs, seed } = e.data;
  const result = runMonteCarloSimulation(inputs, seed);
  self.postMessage(result);
};
