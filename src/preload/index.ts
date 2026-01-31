import { contextBridge, ipcRenderer } from 'electron'
import type { IpcApi, ResearchConfig, ResearchReport, LogEntry, ResearchState, ProviderName, ModelInfo } from './types'

function invoke<T>(channel: string, ...args: unknown[]): Promise<T> {
  return ipcRenderer.invoke(channel, ...args) as Promise<T>
}

function onEvent<T>(channel: string, cb: (data: T) => void): () => void {
  const handler = (_event: Electron.IpcRendererEvent, data: T): void => cb(data)
  ipcRenderer.on(channel, handler)
  return () => ipcRenderer.removeListener(channel, handler)
}

const api: IpcApi = {
  window: {
    minimize: () => ipcRenderer.send('window:minimize'),
    maximize: () => ipcRenderer.send('window:maximize'),
    close: () => ipcRenderer.send('window:close'),
    isMaximized: () => invoke<boolean>('window:isMaximized'),
    onMaximizeChange: (cb) => onEvent<boolean>('window:maximizeChange', cb)
  },
  research: {
    start: (config: ResearchConfig) => invoke<void>('research:start', config),
    stop: () => invoke<void>('research:stop'),
    listModels: (provider: ProviderName) => invoke<ModelInfo[]>('research:listModels', provider),
    exportReport: (report: ResearchReport) => invoke<string>('research:exportReport', report),
    onLog: (cb: (entry: LogEntry) => void) => onEvent<LogEntry>('research:log', cb),
    onStateUpdate: (cb: (state: ResearchState) => void) =>
      onEvent<ResearchState>('research:stateUpdate', cb),
    onReportReady: (cb: (report: ResearchReport) => void) =>
      onEvent<ResearchReport>('research:reportReady', cb)
  }
}

contextBridge.exposeInMainWorld('api', api)
