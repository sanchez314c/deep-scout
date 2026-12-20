import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import type { LogEntry, ResearchReport, ResearchState, ProviderName, ModelInfo } from '../../preload/types'

interface DeepScoutStore {
  // UI view state
  view: 'input' | 'running' | 'report'

  // Config
  question: string
  duration: number // seconds
  provider: ProviderName
  model: string
  availableModels: ModelInfo[]
  isLoadingModels: boolean

  // Research state
  status: 'idle' | 'running' | 'synthesizing' | 'complete' | 'cancelled'
  startTime: number

  // Live data
  log: LogEntry[]
  cycleCount: number
  findingsCount: number
  pagesRead: number
  searchesCount: number

  // Report
  report: ResearchReport | null

  // Actions
  setQuestion: (q: string) => void
  setDuration: (d: number) => void
  setProvider: (p: ProviderName) => void
  setModel: (m: string) => void
  setAvailableModels: (models: ModelInfo[]) => void
  setIsLoadingModels: (v: boolean) => void
  setView: (v: 'input' | 'running' | 'report') => void
  addLogEntry: (entry: LogEntry) => void
  updateFromState: (state: ResearchState) => void
  setReport: (report: ResearchReport) => void
  reset: () => void
}

const initialState = {
  view: 'input' as const,
  question: '',
  duration: 900,
  provider: 'gemini' as ProviderName,
  model: '',
  availableModels: [] as ModelInfo[],
  isLoadingModels: false,
  status: 'idle' as const,
  startTime: 0,
  log: [] as LogEntry[],
  cycleCount: 0,
  findingsCount: 0,
  pagesRead: 0,
  searchesCount: 0,
  report: null as ResearchReport | null,
}

export const useStore = create<DeepScoutStore>()(
  devtools(
    (set, _get) => ({
      ...initialState,

      setQuestion: (q) => set({ question: q }),
      setDuration: (d) => set({ duration: d }),
      setProvider: (p) => set({ provider: p, model: '', availableModels: [] }),
      setModel: (m) => set({ model: m }),
      setAvailableModels: (models) => set({ availableModels: models, model: models[0]?.id ?? '' }),
      setIsLoadingModels: (v) => set({ isLoadingModels: v }),
      setView: (v) => set({ view: v }),

      addLogEntry: (entry) =>
        set((state) => {
          const newLog = [...state.log, entry].slice(-500)
          const pagesRead = entry.type === 'read' ? state.pagesRead + 1 : state.pagesRead
          return { log: newLog, pagesRead }
        }),

      updateFromState: (researchState) =>
        set({
          cycleCount: researchState.cycleCount,
          findingsCount: researchState.knowledge.length,
          searchesCount: researchState.queriesUsed.length,
          status: researchState.status,
          startTime: researchState.startTime,
        }),

      setReport: (report) => set({ report, view: 'report', status: 'complete' }),

      reset: () => set({ ...initialState }),
    }),
    { name: 'DeepScoutStore' },
  ),
)
