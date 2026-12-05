export type Limit = { kind: string; percentUsed: number; resetsAt?: string }

export type Snapshot = {
  contextPercent?: number
  contextTokens?: number
  contextWindow: number
  limits: Limit[]
}

declare module 'claude-code' {
  interface PluginState {
    'usage-bars': { snapshot: Shaped<Snapshot>; isHidden: boolean }
  }
}
