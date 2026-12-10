declare module '*.css';

interface ImportMetaEnv {
  /** online server origin (e.g. https://your-domain); unset = offline-only build (see src/net) */
  readonly VITE_API_BASE?: string;
}
interface ImportMeta { readonly env: ImportMetaEnv }
