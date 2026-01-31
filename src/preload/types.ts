export interface Finding {
  fact: string
  source: string
  sourceUrl: string
  confidence: 'high' | 'medium' | 'low'
  cycle: number
}

export interface LogEntry {
  timestamp: number
  type: 'search' | 'read' | 'finding' | 'gap' | 'synthesis' | 'error' | 'system'
  message: string
}

export interface ResearchReport {
  question: string
  summary: string
  findings: Finding[]
  sources: Array<{ url: string; title: string }>
  openQuestions: string[]
  methodology: string
  totalCycles: number
  totalSearches: number
  totalPagesRead: number
  duration: number
}

export interface ResearchState {
  question: string
  timeLimit: number
  startTime: number
  knowledge: Finding[]
  gaps: string[]
  queriesUsed: string[]
  cycleCount: number
  status: 'idle' | 'running' | 'synthesizing' | 'complete' | 'cancelled'
}

export type ProviderName = 'gemini' | 'xai' | 'zai' | 'minimax'

export interface ModelInfo {
  id: string
  name: string
}

export interface ResearchConfig {
  question: string
  duration: number
  provider: ProviderName
  model: string
}

export interface SearchResult {
  title: string
  url: string
  snippet: string
  score: number
}

export interface IpcApi {
  window: {
    minimize: () => void
    maximize: () => void
    close: () => void
    isMaximized: () => Promise<boolean>
    onMaximizeChange: (cb: (maximized: boolean) => void) => () => void
  }
  research: {
    start: (config: ResearchConfig) => Promise<void>
    stop: () => Promise<void>
    listModels: (provider: ProviderName) => Promise<ModelInfo[]>
    exportReport: (report: ResearchReport) => Promise<string>
    onLog: (cb: (entry: LogEntry) => void) => () => void
    onStateUpdate: (cb: (state: ResearchState) => void) => () => void
    onReportReady: (cb: (report: ResearchReport) => void) => () => void
  }
}

declare global {
  interface Window {
    api: IpcApi
  }
}
