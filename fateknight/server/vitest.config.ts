import { defineConfig } from 'vitest/config';
// battle re-simulations and the escrow property test are CPU-bound: a loaded CI runner needs more than vitest's 5 s default
export default defineConfig({ test: { include: ['tests/**/*.test.ts'], environment: 'node', testTimeout: 30_000 } });
