/** worker thread of the verification pool (pool.ts): runs one battle to its end per message */
import { parentPort } from 'node:worker_threads';
import { runToEnd } from './verify.js';
import type { BattleState } from './shared.js';

parentPort?.on('message', (m: { id: number; data: BattleState }) => {
  try {
    parentPort!.postMessage({ id: m.id, ok: true, value: runToEnd(m.data) });
  } catch (err) {
    parentPort!.postMessage({ id: m.id, ok: false, error: (err as Error).message });
  }
});
