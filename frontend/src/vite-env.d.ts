/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL base del backend. Definida en .env (VITE_API_URL). */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
