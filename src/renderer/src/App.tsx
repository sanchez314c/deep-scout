import { useEffect, useRef, useState } from 'react'
import {
  Search,
  Sparkles,
  Clock,
  ExternalLink,
  CheckCircle,
  AlertTriangle,
  AlertCircle,
  Terminal,
  Square,
  RotateCcw,
  Download,
  Minus,
  Maximize2,
  X,
} from 'lucide-react'
import { useStore } from './store'
import type { LogEntry, ResearchReport } from '../../preload/types'

// ── Utility ──────────────────────────────────────────────────────────────────
export function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ')
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function formatTimestamp(ts: number): string {
  const d = new Date(ts)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`
}

// ── Titlebar ──────────────────────────────────────────────────────────────────
function Titlebar() {
  const [maximized, setMaximized] = useState(false)

  useEffect(() => {
    window.api.window.isMaximized().then(setMaximized)
    const unsub = window.api.window.onMaximizeChange(setMaximized)
    return unsub
  }, [])

  return (
    <div
      className="titlebar-glass"
      style={
        {
          height: 38,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingLeft: 14,
          paddingRight: 10,
          flexShrink: 0,
          position: 'relative',
          zIndex: 60,
          WebkitAppRegion: 'drag',
        } as React.CSSProperties
      }
    >
      {/* Left: branding */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, WebkitAppRegion: 'drag' } as React.CSSProperties}>
        <Search size={14} color="var(--accent-teal)" strokeWidth={2.5} />
        <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--accent-teal)', letterSpacing: '0.04em' }}>
          DeepScout
        </span>
        <span
          style={{
            fontSize: 11,
            color: 'var(--text-muted)',
            borderLeft: '1px solid var(--overlay-8)',
            paddingLeft: 8,
            marginLeft: 2,
          }}
        >
          Autonomous Research
        </span>
      </div>

      {/* Right: window controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
        <button className="window-ctrl-btn" onClick={() => window.api.window.minimize()} title="Minimize">
          <Minus size={12} />
        </button>
        <button
          className="window-ctrl-btn"
          onClick={() => window.api.window.maximize()}
          title={maximized ? 'Restore' : 'Maximize'}
        >
          <Maximize2 size={11} />
        </button>
        <button className="window-ctrl-btn window-close-btn" onClick={() => window.api.window.close()} title="Close">
          <X size={12} />
        </button>
      </div>
    </div>
  )
}

const PROVIDER_LABELS: Record<string, string> = {
  gemini: 'Gemini',
  xai: 'xAI Grok',
  zai: 'Z.AI GLM',
  minimax: 'MiniMax',
}

// ── StatusBar ─────────────────────────────────────────────────────────────────
function StatusBar({ provider }: { provider: string }) {
  return (
    <div
      className="statusbar-glass"
      style={{
        height: 26,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingLeft: 14,
        paddingRight: 14,
        flexShrink: 0,
      }}
    >
      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
        Provider: <span style={{ color: 'var(--text-secondary)' }}>{PROVIDER_LABELS[provider] ?? provider}</span>
      </span>
      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
        SearXNG: <span style={{ color: 'var(--text-secondary)' }}>localhost:36694</span>
      </span>
    </div>
  )
}

// ── InputView ─────────────────────────────────────────────────────────────────
const DURATION_OPTIONS = [
  { label: '5m', value: 300 },
  { label: '15m', value: 900 },
  { label: '30m', value: 1800 },
  { label: '1hr', value: 3600 },
]

function InputView() {
  const {
    question,
    duration,
    provider,
    model,
    availableModels,
    isLoadingModels,
    setQuestion,
    setDuration,
    setProvider,
    setModel,
    setAvailableModels,
    setIsLoadingModels,
    setView,
  } = useStore()

  // Load models when provider changes
  const loadModels = async (p: string) => {
    setIsLoadingModels(true)
    try {
      const models = await window.api.research.listModels(p as any)
      setAvailableModels(models)
    } catch {
      setAvailableModels([])
    } finally {
      setIsLoadingModels(false)
    }
  }

  // Load models on mount for default provider
  useEffect(() => {
    loadModels(provider)
  }, [])

  const handleProviderChange = (p: string) => {
    setProvider(p as any)
    loadModels(p)
  }

  const handleStart = async () => {
    if (!question.trim()) return
    const selectedModel = model || availableModels[0]?.id || ''
    if (!selectedModel) return
    try {
      await window.api.research.start({ question: question.trim(), duration, provider, model: selectedModel })
      setView('running')
    } catch (err) {
      console.error('Failed to start research:', err)
    }
  }

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 32px',
        overflow: 'hidden',
      }}
    >
      <div
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: 600,
          padding: '36px 36px 32px',
          display: 'flex',
          flexDirection: 'column',
          gap: 24,
        }}
      >
        {/* Header */}
        <div style={{ textAlign: 'center' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              marginBottom: 6,
            }}
          >
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: 'var(--accent-teal-dim)',
                border: '1px solid var(--accent-teal-glow)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Search size={16} color="var(--accent-teal)" />
            </div>
            <span
              style={{
                fontSize: 24,
                fontWeight: 800,
                color: 'var(--text-heading)',
                letterSpacing: '-0.02em',
              }}
            >
              DeepScout
            </span>
          </div>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>Autonomous Web Research Engine</p>
        </div>

        {/* Question textarea */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', letterSpacing: '0.04em' }}>
            RESEARCH QUESTION
          </label>
          <textarea
            rows={4}
            placeholder="What do you want researched?"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            style={{
              width: '100%',
              padding: '10px 12px',
              fontSize: 14,
              resize: 'vertical',
              boxSizing: 'border-box',
            }}
          />
        </div>

        {/* Duration pills */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', letterSpacing: '0.04em' }}>
            TIME BUDGET
          </label>
          <div style={{ display: 'flex', gap: 8 }}>
            {DURATION_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setDuration(opt.value)}
                style={{
                  flex: 1,
                  padding: '7px 0',
                  borderRadius: 'var(--radius-full)',
                  border: `1px solid ${duration === opt.value ? 'var(--accent-teal)' : 'var(--border-light)'}`,
                  background: duration === opt.value ? 'var(--accent-teal-dim)' : 'var(--overlay-4)',
                  color: duration === opt.value ? 'var(--accent-teal)' : 'var(--text-secondary)',
                  fontSize: 13,
                  fontWeight: duration === opt.value ? 700 : 500,
                  cursor: 'pointer',
                  letterSpacing: '0.02em',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Provider selector */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', letterSpacing: '0.04em' }}>
            AI PROVIDER
          </label>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {(['gemini', 'xai', 'zai', 'minimax'] as const).map((p) => (
              <button
                key={p}
                onClick={() => handleProviderChange(p)}
                style={{
                  flex: 1,
                  minWidth: 80,
                  padding: '7px 0',
                  borderRadius: 'var(--radius-full)',
                  border: `1px solid ${provider === p ? 'var(--accent-teal)' : 'var(--border-light)'}`,
                  background: provider === p ? 'var(--accent-teal-dim)' : 'var(--overlay-4)',
                  color: provider === p ? 'var(--accent-teal)' : 'var(--text-secondary)',
                  fontSize: 12,
                  fontWeight: provider === p ? 700 : 500,
                  cursor: 'pointer',
                  letterSpacing: '0.02em',
                }}
              >
                {PROVIDER_LABELS[p]}
              </button>
            ))}
          </div>
        </div>

        {/* Model selector */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', letterSpacing: '0.04em' }}>
            MODEL {isLoadingModels && <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>loading...</span>}
          </label>
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            disabled={isLoadingModels || availableModels.length === 0}
            style={{
              width: '100%',
              padding: '8px 12px',
              borderRadius: 8,
              border: '1px solid rgba(255,255,255,0.1)',
              background: '#1a1d25',
              color: '#e0e0e0',
              fontSize: 13,
              outline: 'none',
              cursor: 'pointer',
            }}
          >
            {availableModels.length === 0 && <option value="">No models available</option>}
            {availableModels.map((m) => (
              <option key={m.id} value={m.id} style={{ background: '#1a1d25', color: '#e0e0e0' }}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        {/* Start button */}
        <button
          onClick={handleStart}
          disabled={!question.trim() || !model}
          style={{
            width: '100%',
            padding: '13px 0',
            borderRadius: 'var(--radius-button)',
            border: 'none',
            background: question.trim() ? 'var(--gradient-button)' : 'var(--overlay-6)',
            color: question.trim() ? '#0a0b0e' : 'var(--text-muted)',
            fontSize: 14,
            fontWeight: 700,
            cursor: question.trim() ? 'pointer' : 'not-allowed',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            letterSpacing: '0.02em',
            boxShadow: question.trim() ? 'var(--shadow-glow)' : 'none',
            transition: 'all 200ms ease',
          }}
        >
          <Sparkles size={15} />
          Start Research
        </button>
      </div>
    </div>
  )
}

// ── Log icon helper ───────────────────────────────────────────────────────────
function LogIcon({ type }: { type: LogEntry['type'] }) {
  const size = 13
  switch (type) {
    case 'search':
      return <Search size={size} />
    case 'read':
      return <ExternalLink size={size} />
    case 'finding':
      return <CheckCircle size={size} />
    case 'gap':
      return <AlertTriangle size={size} />
    case 'error':
      return <AlertCircle size={size} />
    case 'system':
      return <Terminal size={size} />
    case 'synthesis':
      return <Sparkles size={size} />
    default:
      return <Terminal size={size} />
  }
}

// ── RunningView ───────────────────────────────────────────────────────────────
function RunningView() {
  const {
    question,
    duration,
    startTime,
    log,
    cycleCount,
    findingsCount,
    pagesRead,
    searchesCount,
  } = useStore()
  const logEndRef = useRef<HTMLDivElement>(null)
  const [elapsed, setElapsed] = useState(0)

  // Elapsed timer
  useEffect(() => {
    const base = startTime || Date.now()
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - base) / 1000))
    }, 1000)
    return () => clearInterval(interval)
  }, [startTime])

  // Auto-scroll log
  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [log])

  const progress = Math.min(elapsed / Math.max(duration, 1), 1)

  const handleStop = async () => {
    await window.api.research.stop()
  }

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        padding: '12px 16px 12px',
        gap: 10,
      }}
    >
      {/* Top bar */}
      <div
        className="glass-panel"
        style={{
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          flexShrink: 0,
        }}
      >
        {/* Question */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <span
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: 'var(--text-primary)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              display: 'block',
            }}
          >
            {question.length > 80 ? question.slice(0, 80) + '…' : question}
          </span>
        </div>

        {/* Timer */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            color: 'var(--text-secondary)',
            fontSize: 13,
            flexShrink: 0,
          }}
        >
          <Clock size={13} />
          <span style={{ fontVariantNumeric: 'tabular-nums' }}>
            {formatTime(elapsed)} / {formatTime(duration)}
          </span>
        </div>

        {/* Cycle badge */}
        <div
          style={{
            padding: '2px 10px',
            borderRadius: 'var(--radius-full)',
            background: 'var(--accent-teal-dim)',
            border: '1px solid var(--accent-teal-glow)',
            fontSize: 11,
            color: 'var(--accent-teal)',
            fontWeight: 700,
            flexShrink: 0,
          }}
        >
          Cycle {cycleCount}
        </div>

        {/* Stop button */}
        <button
          onClick={handleStop}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '5px 12px',
            borderRadius: 'var(--radius-button)',
            border: '1px solid var(--error)',
            background: 'rgba(239,68,68,0.10)',
            color: 'var(--error)',
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          <Square size={11} />
          Stop
        </button>
      </div>

      {/* Progress bar */}
      <div
        style={{
          height: 3,
          borderRadius: 2,
          background: 'var(--overlay-6)',
          flexShrink: 0,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${progress * 100}%`,
            background: 'var(--accent-teal)',
            borderRadius: 2,
            transition: 'width 1s linear',
            boxShadow: '0 0 8px var(--accent-teal-glow)',
          }}
        />
      </div>

      {/* Main split area */}
      <div style={{ flex: 1, display: 'flex', gap: 10, overflow: 'hidden', minHeight: 0 }}>
        {/* Log panel */}
        <div
          className="glass-panel"
          style={{
            flex: 1,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            minWidth: 0,
          }}
        >
          <div
            style={{
              padding: '8px 12px 6px',
              borderBottom: '1px solid var(--overlay-4)',
              fontSize: 11,
              fontWeight: 600,
              color: 'var(--text-muted)',
              letterSpacing: '0.06em',
              flexShrink: 0,
            }}
          >
            RESEARCH LOG
          </div>
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '8px 12px',
              fontFamily: "'JetBrains Mono', 'Fira Code', 'Consolas', monospace",
            }}
          >
            {log.length === 0 ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '100%',
                  color: 'var(--text-muted)',
                  fontSize: 13,
                  fontStyle: 'italic',
                }}
              >
                Waiting for research to begin...
              </div>
            ) : (
              log.map((entry, i) => (
                <div
                  key={i}
                  className={cn('log-entry', `log-${entry.type}`)}
                  style={{ display: 'flex', alignItems: 'flex-start', gap: 7 }}
                >
                  <span style={{ color: 'var(--text-muted)', flexShrink: 0, fontSize: 11, paddingTop: 2 }}>
                    {formatTimestamp(entry.timestamp)}
                  </span>
                  <span style={{ flexShrink: 0, paddingTop: 2, opacity: 0.8 }}>
                    <LogIcon type={entry.type} />
                  </span>
                  <span style={{ wordBreak: 'break-word' }}>{entry.message}</span>
                </div>
              ))
            )}
            <div ref={logEndRef} />
          </div>
        </div>

        {/* Stats sidebar */}
        <div
          style={{
            width: 200,
            flexShrink: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          {[
            { label: 'CYCLES', value: cycleCount },
            { label: 'SEARCHES', value: searchesCount },
            { label: 'PAGES READ', value: pagesRead },
            { label: 'FINDINGS', value: findingsCount },
          ].map((stat) => (
            <div key={stat.label} className="glass-panel" style={{ padding: '12px 14px' }}>
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  color: 'var(--text-muted)',
                  letterSpacing: '0.08em',
                  marginBottom: 4,
                }}
              >
                {stat.label}
              </div>
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 800,
                  color: 'var(--text-heading)',
                  lineHeight: 1,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {stat.value}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── ReportView ────────────────────────────────────────────────────────────────
function ConfidenceBadge({ level }: { level: 'high' | 'medium' | 'low' }) {
  const map = {
    high: { color: 'var(--success)', bg: 'rgba(16,185,129,0.12)', label: 'High' },
    medium: { color: '#f59e0b', bg: 'rgba(245,158,11,0.12)', label: 'Medium' },
    low: { color: 'var(--error)', bg: 'rgba(239,68,68,0.12)', label: 'Low' },
  }
  const s = map[level]
  return (
    <span
      style={{
        padding: '2px 8px',
        borderRadius: 'var(--radius-full)',
        fontSize: 11,
        fontWeight: 600,
        color: s.color,
        background: s.bg,
        border: `1px solid ${s.color}40`,
      }}
    >
      {s.label}
    </span>
  )
}

function ReportView() {
  const { report, reset } = useStore()

  if (!report) return null

  const handleExport = async () => {
    await window.api.research.exportReport(report)
  }

  const durationMins = Math.round(report.duration / 60)

  return (
    <div
      style={{
        flex: 1,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        padding: '12px 16px 12px',
        gap: 10,
      }}
    >
      {/* Header card */}
      <div className="glass-panel" style={{ padding: '16px 20px', flexShrink: 0 }}>
        <div style={{ marginBottom: 6 }}>
          <h1
            style={{
              margin: 0,
              fontSize: 18,
              fontWeight: 800,
              color: 'var(--text-heading)',
              letterSpacing: '-0.01em',
            }}
          >
            Research Report
          </h1>
          <p
            style={{
              margin: '4px 0 0',
              fontSize: 13,
              color: 'var(--accent-teal)',
              fontWeight: 500,
            }}
          >
            {report.question}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          {[
            { label: 'Duration', value: `${durationMins}m` },
            { label: 'Cycles', value: report.totalCycles },
            { label: 'Pages Read', value: report.totalPagesRead },
            { label: 'Findings', value: report.findings.length },
          ].map((s) => (
            <div key={s.label} style={{ display: 'flex', gap: 5, alignItems: 'baseline' }}>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{s.label}:</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{s.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Scrollable body */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0 }}>
        {/* Executive Summary */}
        <div
          className="glass-panel"
          style={{
            padding: '16px 20px',
            borderColor: 'var(--accent-teal-glow)',
            background: 'linear-gradient(135deg, rgba(0,212,170,0.04) 0%, var(--bg-panel) 100%)',
          }}
        >
          <h2
            style={{
              margin: '0 0 10px',
              fontSize: 12,
              fontWeight: 700,
              color: 'var(--accent-teal)',
              letterSpacing: '0.06em',
            }}
          >
            EXECUTIVE SUMMARY
          </h2>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--text-primary)', lineHeight: 1.7 }}>{report.summary}</p>
        </div>

        {/* Key Findings */}
        {report.findings.length > 0 && (
          <div className="glass-panel" style={{ padding: '16px 20px' }}>
            <h2
              style={{
                margin: '0 0 12px',
                fontSize: 12,
                fontWeight: 700,
                color: 'var(--text-muted)',
                letterSpacing: '0.06em',
              }}
            >
              KEY FINDINGS
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {report.findings.map((finding, i) => (
                <div
                  key={i}
                  style={{
                    background: 'var(--overlay-4)',
                    border: '1px solid var(--overlay-6)',
                    borderRadius: 'var(--radius-md)',
                    padding: '10px 14px',
                  }}
                >
                  <p style={{ margin: '0 0 8px', fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.6 }}>
                    {finding.fact}
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span
                      style={{
                        fontSize: 12,
                        color: 'var(--accent-teal)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <ExternalLink size={11} />
                      {finding.source}
                    </span>
                    <ConfidenceBadge level={finding.confidence} />
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: 'var(--radius-full)',
                        fontSize: 11,
                        color: 'var(--text-muted)',
                        background: 'var(--overlay-4)',
                        border: '1px solid var(--overlay-6)',
                      }}
                    >
                      Cycle {finding.cycle}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Sources */}
        {report.sources.length > 0 && (
          <div className="glass-panel" style={{ padding: '16px 20px' }}>
            <h2
              style={{
                margin: '0 0 10px',
                fontSize: 12,
                fontWeight: 700,
                color: 'var(--text-muted)',
                letterSpacing: '0.06em',
              }}
            >
              SOURCES
            </h2>
            <ol style={{ margin: 0, padding: '0 0 0 18px', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {report.sources.map((src, i) => (
                <li key={i}>
                  <div style={{ fontSize: 13, color: 'var(--text-primary)', marginBottom: 1 }}>{src.title}</div>
                  <div style={{ fontSize: 11, color: 'var(--accent-teal)', wordBreak: 'break-all' }}>{src.url}</div>
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* Open Questions */}
        {report.openQuestions.length > 0 && (
          <div className="glass-panel" style={{ padding: '16px 20px' }}>
            <h2
              style={{
                margin: '0 0 10px',
                fontSize: 12,
                fontWeight: 700,
                color: 'var(--text-muted)',
                letterSpacing: '0.06em',
              }}
            >
              OPEN QUESTIONS
            </h2>
            <ul style={{ margin: 0, padding: '0 0 0 18px', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {report.openQuestions.map((q, i) => (
                <li key={i} style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  {q}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Spacer */}
        <div style={{ height: 4 }} />
      </div>

      {/* Action buttons */}
      <div
        style={{
          display: 'flex',
          gap: 10,
          flexShrink: 0,
          paddingTop: 4,
        }}
      >
        <button
          onClick={handleExport}
          style={{
            flex: 1,
            padding: '10px 0',
            borderRadius: 'var(--radius-button)',
            border: '1px solid var(--border-light)',
            background: 'var(--overlay-6)',
            color: 'var(--text-secondary)',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 7,
          }}
        >
          <Download size={14} />
          Export as Markdown
        </button>
        <button
          onClick={reset}
          style={{
            flex: 1,
            padding: '10px 0',
            borderRadius: 'var(--radius-button)',
            border: 'none',
            background: 'var(--gradient-button)',
            color: '#0a0b0e',
            fontSize: 13,
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 7,
            boxShadow: 'var(--shadow-glow)',
          }}
        >
          <RotateCcw size={14} />
          New Research
        </button>
      </div>
    </div>
  )
}

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const { view, provider, addLogEntry, updateFromState, setReport } = useStore()

  // Wire IPC listeners on mount
  useEffect(() => {
    const unsubLog = window.api.research.onLog((entry) => {
      addLogEntry(entry)
    })

    const unsubState = window.api.research.onStateUpdate((state) => {
      updateFromState(state)
    })

    const unsubReport = window.api.research.onReportReady((report: ResearchReport) => {
      setReport(report)
    })

    return () => {
      unsubLog()
      unsubState()
      unsubReport()
    }
  }, [addLogEntry, updateFromState, setReport])

  return (
    <div className="app-container">
      <Titlebar />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}>
        {view === 'input' && <InputView />}
        {view === 'running' && <RunningView />}
        {view === 'report' && <ReportView />}
      </div>
      <StatusBar provider={provider} />
    </div>
  )
}
