import React, { useEffect, useRef } from 'react'
import { StopCircle, Search, BookOpen, Lightbulb, AlertCircle, Activity, FileText } from 'lucide-react'
import { useResearchStore } from '../store/research'
import type { LogEntry } from '../../../preload/types'

function LogIcon({ type }: { type: LogEntry['type'] }): React.ReactElement {
  const size = 12
  switch (type) {
    case 'search': return <Search size={size} />
    case 'read': return <BookOpen size={size} />
    case 'finding': return <Lightbulb size={size} />
    case 'gap': return <AlertCircle size={size} />
    case 'synthesis': return <Activity size={size} />
    case 'error': return <AlertCircle size={size} />
    default: return <FileText size={size} />
  }
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

export default function ResearchView(): React.ReactElement {
  const logs = useResearchStore((s) => s.logs)
  const engineState = useResearchStore((s) => s.engineState)
  const setView = useResearchStore((s) => s.setView)
  const logEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [logs.length])

  async function handleStop(): Promise<void> {
    await window.api.research.stop()
  }

  const status = engineState?.status ?? 'running'
  const cycle = engineState?.cycleCount ?? 0
  const knowledgeCount = engineState?.knowledge.length ?? 0
  const gapsCount = engineState?.gaps.length ?? 0
  const queriesCount = engineState?.queriesUsed.length ?? 0

  const timeRemaining = engineState
    ? Math.max(0, engineState.timeLimit - (Date.now() - engineState.startTime))
    : 0
  const minutes = Math.floor(timeRemaining / 60000)
  const seconds = Math.floor((timeRemaining % 60000) / 1000)

  const isActive = status === 'running' || status === 'synthesizing'

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Status bar */}
      <div className="flex items-center justify-between px-5 py-3 flex-shrink-0" style={{ background: 'var(--bg-modal)', borderBottom: '1px solid var(--overlay-4)' }}>
        <div className="flex items-center gap-4">
          {/* Status indicator */}
          <div className="flex items-center gap-2">
            <div
              className="w-2 h-2 rounded-full"
              style={{
                background: status === 'running' ? 'var(--accent-teal)' :
                  status === 'synthesizing' ? '#a78bfa' :
                  status === 'complete' ? 'var(--success)' :
                  status === 'cancelled' ? 'var(--error)' : 'var(--text-muted)',
                boxShadow: isActive ? `0 0 8px currentColor` : 'none',
                animation: isActive ? 'pulse 2s infinite' : 'none'
              }}
            />
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              {status}
            </span>
          </div>

          {/* Stats */}
          <div className="flex items-center gap-3">
            <Stat label="Cycle" value={cycle} />
            <Stat label="Findings" value={knowledgeCount} />
            <Stat label="Gaps" value={gapsCount} />
            <Stat label="Queries" value={queriesCount} />
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Time remaining */}
          {isActive && (
            <div style={{ fontSize: 13, fontWeight: 600, color: timeRemaining < 30000 ? 'var(--error)' : 'var(--text-secondary)', fontVariantNumeric: 'tabular-nums' }}>
              {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
            </div>
          )}

          {/* View report button */}
          {(status === 'complete' || status === 'cancelled') && (
            <button
              onClick={() => setView('report')}
              style={{
                padding: '5px 14px',
                fontSize: 12,
                fontWeight: 600,
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--accent-teal)',
                background: 'var(--accent-teal-dim)',
                color: 'var(--accent-teal)',
                cursor: 'pointer'
              }}
            >
              View Report
            </button>
          )}

          {/* Stop button */}
          {isActive && (
            <button
              onClick={handleStop}
              className="flex items-center gap-1.5"
              style={{
                padding: '5px 12px',
                fontSize: 12,
                fontWeight: 500,
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-light)',
                background: 'var(--bg-tertiary)',
                color: 'var(--text-secondary)',
                cursor: 'pointer'
              }}
            >
              <StopCircle size={12} />
              Stop
            </button>
          )}
        </div>
      </div>

      {/* Log pane */}
      <div className="flex-1 overflow-y-auto px-5 py-3" style={{ fontFamily: 'ui-monospace, "Cascadia Code", "Fira Code", monospace' }}>
        {logs.length === 0 && (
          <div style={{ color: 'var(--text-dim)', fontSize: 13, paddingTop: 20, textAlign: 'center' }}>
            Initializing research engine...
          </div>
        )}
        {logs.map((entry, i) => (
          <div key={i} className={`log-entry log-${entry.type} flex items-start gap-2`}>
            <span style={{ color: 'var(--text-dim)', fontSize: 11, flexShrink: 0, paddingTop: 1, width: 64 }}>
              {formatTime(entry.timestamp)}
            </span>
            <span style={{ flexShrink: 0, paddingTop: 2 }}>
              <LogIcon type={entry.type} />
            </span>
            <span style={{ wordBreak: 'break-word' }}>{entry.message}</span>
          </div>
        ))}
        <div ref={logEndRef} />
      </div>

      {/* Knowledge preview */}
      {knowledgeCount > 0 && (
        <div className="flex-shrink-0 px-5 py-3" style={{ borderTop: '1px solid var(--overlay-4)', maxHeight: 160, overflowY: 'auto' }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>
            Recent Findings ({knowledgeCount})
          </div>
          {(engineState?.knowledge.slice(-5) ?? []).map((f, i) => (
            <div key={i} className="flex items-start gap-2 mb-1">
              <span style={{
                fontSize: 10,
                padding: '1px 6px',
                borderRadius: 3,
                background: f.confidence === 'high' ? 'rgba(16,185,129,0.12)' : f.confidence === 'medium' ? 'rgba(245,158,11,0.12)' : 'rgba(239,68,68,0.12)',
                color: f.confidence === 'high' ? 'var(--success)' : f.confidence === 'medium' ? '#f59e0b' : 'var(--error)',
                flexShrink: 0,
                fontWeight: 600
              }}>
                {f.confidence.toUpperCase()}
              </span>
              <span style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{f.fact}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: number }): React.ReactElement {
  return (
    <div className="flex items-center gap-1">
      <span style={{ fontSize: 11, color: 'var(--text-dim)' }}>{label}:</span>
      <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', fontVariantNumeric: 'tabular-nums' }}>{value}</span>
    </div>
  )
}
