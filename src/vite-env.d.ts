/// <reference types="vite/client" />

declare module 'virtual:bundled-models' {
  export interface BundledModelEntry {
    slotId:
      | 'ironman'
      | 'captain'
      | 'thor'
      | 'loki'
      | 'ultron'
      | 'thanos'
      | 'doom'
      | 'gojira'
      | 'hela'
      | 'surtur';
    variant: 'base' | 'alt';
    url: string;
    fileName: string;
  }
  export const BUNDLED_MODELS: BundledModelEntry[];
}
