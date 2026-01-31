import { create } from 'zustand'
import type { LogEntry, ResearchReport, ResearchState } from '../../../preload/types'

interface ResearchStore {
  // State from engine
  engineState: ResearchState | null
  logs: LogEntry[]
  report: ResearchReport | null

  // UI state
  isMaximized: boolean
  activeView: 'home' | 'research' | 'report'

  // Actions
  setEngineState: (state: ResearchState) => void
  addLog: (entry: LogEntry) => void
  setReport: (report: ResearchReport) => void
  clearSession: () => void
  setMaximized: (v: boolean) => void
  setView: (v: 'home' | 'research' | 'report') => void
}

export const useResearchStore = create<ResearchStore>((set) => ({
  engineState: null,
  logs: [],
  report: null,
  isMaximized: false,
  activeView: 'home',

  setEngineState: (state) => set({ engineState: state }),

  addLog: (entry) =>
    set((s) => ({
      logs: [...s.logs.slice(-500), entry] // keep last 500 entries
    })),

  setReport: (report) => set({ report, activeView: 'report' }),

  clearSession: () =>
    set({
      engineState: null,
      logs: [],
      report: null,
      activeView: 'home'
    }),

  setMaximized: (v) => set({ isMaximized: v }),
  setView: (v) => set({ activeView: v })
}))
