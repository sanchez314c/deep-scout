import React, { useState } from 'react'
import { ArrowLeft, Download, ExternalLink, ChevronDown, ChevronRight } from 'lucide-react'
import { useResearchStore } from '../store/research'
import type { Finding } from '../../../preload/types'

function ConfidenceBadge({ confidence }: { confidence: Finding['confidence'] }): React.ReactElement {
  const colors = {
    high: { bg: 'rgba(16,185,129,0.12)', text: 'var(--success)' },
    medium: { bg: 'rgba(245,158,11,0.12)', text: '#f59e0b' },
    low: { bg: 'rgba(239,68,68,0.12)', text: 'var(--error)' }
  }
  const { bg, text } = colors[confidence]
  return (
    <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 3, background: bg, color: text, fontWeight: 700, flexShrink: 0 }}>
      {confidence.toUpperCase()}
    </span>
  )
}

function Section({ title, children, defaultOpen = true }: { title: string; children: React.ReactNode; defaultOpen?: boolean }): React.ReactElement {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="glass-panel mb-4" style={{ overflow: 'hidden' }}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center justify-between w-full px-5 py-4"
        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-heading)', fontSize: 14, fontWeight: 600 }}
      >
        {title}
        {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
      </button>
      {open && (
        <div className="px-5 pb-5">
          {children}
        </div>
      )}
    </div>
  )
}

export default function ReportView(): React.ReactElement {
  const report = useResearchStore((s) => s.report)
  const setView = useResearchStore((s) => s.setView)
  const clearSession = useResearchStore((s) => s.clearSession)

  if (!report) {
    return (
      <div className="flex items-center justify-center h-full">
        <p style={{ color: 'var(--text-dim)' }}>No report available.</p>
      </div>
    )
  }

  async function handleExport(): Promise<void> {
    if (!report) return
    const path = await window.api.research.exportReport(report)
    if (path) {
      console.log('Report exported to:', path)
    }
  }

  function handleNewSearch(): void {
    clearSession()
  }

  const highFindings = report.findings.filter((f) => f.confidence === 'high')
  const medFindings = report.findings.filter((f) => f.confidence === 'medium')
  const lowFindings = report.findings.filter((f) => f.confidence === 'low')

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Top bar */}
      <div className="flex items-center justify-between px-5 py-3 flex-shrink-0" style={{ background: 'var(--bg-modal)', borderBottom: '1px solid var(--overlay-4)' }}>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setView('research')}
            className="flex items-center gap-1.5"
            style={{ fontSize: 12, color: 'var(--text-secondary)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
          >
            <ArrowLeft size={13} />
            Log
          </button>
          <span style={{ fontSize: 11, color: 'var(--text-dim)' }}>|</span>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            {report.totalCycles} cycles · {report.totalSearches} searches · {report.totalPagesRead} pages · {report.duration}s
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleNewSearch}
            style={{
              padding: '5px 14px',
              fontSize: 12,
              fontWeight: 500,
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-light)',
              background: 'var(--bg-tertiary)',
              color: 'var(--text-secondary)',
              cursor: 'pointer'
            }}
          >
            New Search
          </button>
          <button
            onClick={handleExport}
            className="flex items-center gap-1.5"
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
            <Download size={12} />
            Export MD
          </button>
        </div>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto px-5 py-4">
        {/* Question */}
        <div className="mb-5">
          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>
            Research Question
          </div>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-heading)', margin: 0, lineHeight: 1.4 }}>
            {report.question}
          </h2>
        </div>

        {/* Summary */}
        <Section title="Summary">
          <p style={{ fontSize: 14, color: 'var(--text-primary)', lineHeight: 1.7, margin: 0, whiteSpace: 'pre-wrap' }}>
            {report.summary}
          </p>
        </Section>

        {/* Findings breakdown */}
        <Section title={`Findings (${report.findings.length})`}>
          {[
            { label: 'High Confidence', items: highFindings },
            { label: 'Medium Confidence', items: medFindings },
            { label: 'Low Confidence', items: lowFindings }
          ].filter((g) => g.items.length > 0).map((group) => (
            <div key={group.label} className="mb-4">
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
                {group.label}
              </div>
              {group.items.map((f, i) => (
                <div key={i} className="flex items-start gap-2 mb-2 p-3 rounded-lg" style={{ background: 'var(--bg-tertiary)' }}>
                  <ConfidenceBadge confidence={f.confidence} />
                  <div className="flex-1 min-w-0">
                    <p style={{ fontSize: 13, color: 'var(--text-primary)', margin: 0, lineHeight: 1.5 }}>{f.fact}</p>
                    {f.sourceUrl && (
                      <a
                        href={f.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 mt-1"
                        style={{ fontSize: 11, color: 'var(--text-dim)', textDecoration: 'none' }}
                      >
                        <ExternalLink size={10} />
                        {f.source}
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </Section>

        {/* Open questions */}
        {report.openQuestions.length > 0 && (
          <Section title="Open Questions" defaultOpen={false}>
            <ul style={{ margin: 0, padding: '0 0 0 18px' }}>
              {report.openQuestions.map((q, i) => (
                <li key={i} style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 6, lineHeight: 1.5 }}>{q}</li>
              ))}
            </ul>
          </Section>
        )}

        {/* Methodology */}
        <Section title="Methodology" defaultOpen={false}>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0 }}>
            {report.methodology}
          </p>
        </Section>

        {/* Sources */}
        {report.sources.length > 0 && (
          <Section title={`Sources (${report.sources.length})`} defaultOpen={false}>
            <div className="flex flex-col gap-1">
              {report.sources.map((s, i) => (
                <a
                  key={i}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2"
                  style={{ fontSize: 12, color: 'var(--accent-teal)', textDecoration: 'none', padding: '4px 0', borderBottom: '1px solid var(--overlay-3)' }}
                >
                  <ExternalLink size={11} />
                  {s.title || s.url}
                </a>
              ))}
            </div>
          </Section>
        )}
      </div>
    </div>
  )
}
