/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string
  readonly VITE_PUBLIC_URL?: string
  readonly VITE_PINATA_3D?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
