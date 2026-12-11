declare module '*.css';

interface ImportMetaEnv {
  /** online server origin (e.g. https://your-domain); unset = offline-only build (see src/net) */
  readonly VITE_API_BASE?: string;
}
interface ImportMeta { readonly env: ImportMetaEnv }

/** tester shortcuts on (vite dev, vitest, or a build with VITE_TESTER=1): see vite.config.ts and docs/TESTER_TH.md.
 *  Only ui/ code may read it: game/ and core/ are bundled into the server too, where it is not defined. */
declare const __TESTER__: boolean;
