import { ipcMain, dialog, BrowserWindow } from 'electron'
import { writeFile } from 'fs/promises'
import { createGenerator, listModels as listProviderModels } from './ai'
import { ResearchEngine } from './researcher'
import type { ResearchConfig, ResearchReport, ProviderName, ModelInfo } from '../preload/types'

let activeEngine: ResearchEngine | null = null

export function registerIpcHandlers(mainWindow: BrowserWindow): void {
  // --- Window Controls ---
  ipcMain.on('window:minimize', () => mainWindow.minimize())
  ipcMain.on('window:maximize', () => {
    if (mainWindow.isMaximized()) mainWindow.unmaximize()
    else mainWindow.maximize()
  })
  ipcMain.on('window:close', () => mainWindow.close())
  ipcMain.handle('window:isMaximized', () => mainWindow.isMaximized())

  // --- Research Controls ---
  ipcMain.handle('research:start', async (_event, config: ResearchConfig) => {
    if (activeEngine) {
      activeEngine.cancel()
      activeEngine = null
    }

    let generator
    try {
      generator = createGenerator(config.provider, config.model)
    } catch (err) {
      mainWindow.webContents.send('research:log', {
        timestamp: Date.now(),
        type: 'error',
        message: `Failed to initialize AI provider "${config.provider}": ${String(err)}`,
      })
      throw err
    }

    const engine = new ResearchEngine(
      generator,
      (entry) => {
        if (!mainWindow.isDestroyed()) {
          mainWindow.webContents.send('research:log', entry)
        }
      },
      (state) => {
        if (!mainWindow.isDestroyed()) {
          mainWindow.webContents.send('research:stateUpdate', state)
        }
      },
    )

    activeEngine = engine

    engine
      .run(config)
      .then((report) => {
        if (activeEngine !== engine) return
        activeEngine = null
        if (!mainWindow.isDestroyed()) {
          mainWindow.webContents.send('research:reportReady', report)
        }
      })
      .catch((err) => {
        if (activeEngine !== engine) return
        activeEngine = null
        if (!mainWindow.isDestroyed()) {
          mainWindow.webContents.send('research:log', {
            timestamp: Date.now(),
            type: 'error',
            message: `Research engine crashed: ${String(err)}`,
          })
        }
      })
  })

  ipcMain.handle('research:listModels', async (_event, provider: ProviderName): Promise<ModelInfo[]> => {
    return listProviderModels(provider)
  })

  ipcMain.handle('research:stop', async () => {
    if (activeEngine) {
      activeEngine.cancel()
      activeEngine = null
    }
  })

  ipcMain.handle('research:exportReport', async (_event, report: ResearchReport) => {
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Export Research Report',
      defaultPath: `research-report-${Date.now()}.md`,
      filters: [
        { name: 'Markdown', extensions: ['md'] },
        { name: 'Text', extensions: ['txt'] },
      ],
    })

    if (result.canceled || !result.filePath) return ''

    const markdown = buildMarkdownReport(report)
    await writeFile(result.filePath, markdown, 'utf-8')
    return result.filePath
  })
}

function buildMarkdownReport(report: ResearchReport): string {
  const lines: string[] = []

  lines.push(`# DeepScout Research Report`)
  lines.push(``)
  lines.push(`**Question:** ${report.question}`)
  lines.push(
    `**Duration:** ${report.duration}s | **Cycles:** ${report.totalCycles} | **Searches:** ${report.totalSearches} | **Pages Read:** ${report.totalPagesRead}`,
  )
  lines.push(``)
  lines.push(`---`)
  lines.push(``)
  lines.push(`## Summary`)
  lines.push(``)
  lines.push(report.summary)
  lines.push(``)
  lines.push(`## Methodology`)
  lines.push(``)
  lines.push(report.methodology)
  lines.push(``)

  if (report.openQuestions.length > 0) {
    lines.push(`## Open Questions`)
    lines.push(``)
    for (const q of report.openQuestions) {
      lines.push(`- ${q}`)
    }
    lines.push(``)
  }

  if (report.findings.length > 0) {
    lines.push(`## Findings (${report.findings.length})`)
    lines.push(``)
    for (const f of report.findings) {
      lines.push(`- **[${f.confidence}]** ${f.fact}`)
      if (f.sourceUrl) lines.push(`  - Source: [${f.source}](${f.sourceUrl})`)
    }
    lines.push(``)
  }

  if (report.sources.length > 0) {
    lines.push(`## Sources (${report.sources.length})`)
    lines.push(``)
    for (const s of report.sources) {
      lines.push(`- [${s.title || s.url}](${s.url})`)
    }
    lines.push(``)
  }

  return lines.join('\n')
}
