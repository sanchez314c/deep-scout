import React, { useState } from 'react'
import { Search, Clock, Zap } from 'lucide-react'
import { useResearchStore } from '../store/research'
import type { ResearchConfig } from '../../../preload/types'

const DURATION_OPTIONS = [
  { label: '2 min', value: 2 },
  { label: '5 min', value: 5 },
  { label: '10 min', value: 10 },
  { label: '15 min', value: 15 },
  { label: '30 min', value: 30 }
]

export default function HomeView(): React.ReactElement {
  const [question, setQuestion] = useState('')
  const [duration, setDuration] = useState(5)
  const [provider, setProvider] = useState<'gemini' | 'xai'>('gemini')
  const [starting, setStarting] = useState(false)
  const setView = useResearchStore((s) => s.setView)
  const clearSession = useResearchStore((s) => s.clearSession)

  async function handleStart(): Promise<void> {
    if (!question.trim() || starting) return
    setStarting(true)
    clearSession()

    const config: ResearchConfig = { question: question.trim(), duration, provider, model: 'default' }

    try {
      setView('research')
      await window.api.research.start(config)
    } catch (err) {
      console.error('Failed to start research:', err)
      setView('home')
    } finally {
      setStarting(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent): void {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      handleStart()
    }
  }

  return (
    <div className="flex flex-col items-center justify-center h-full px-8 gap-8">
      {/* Hero */}
      <div className="text-center">
        <div className="flex items-center justify-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'var(--accent-teal-dim)', border: '1px solid var(--accent-teal-glow)' }}>
            <Search size={20} style={{ color: 'var(--accent-teal)' }} />
          </div>
          <h1 style={{ fontSize: 28, fontWeight: 700, color: 'var(--text-heading)', margin: 0 }}>
            DeepScout
          </h1>
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14, margin: 0 }}>
          Autonomous web research. Ask a question, set a time budget, get a structured report.
        </p>
      </div>

      {/* Form card */}
      <div className="glass-panel w-full" style={{ maxWidth: 620, padding: 28 }}>
        {/* Question input */}
        <div className="mb-5">
          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: 8 }}>
            Research Question
          </label>
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="What is the current state of fusion energy development? Who are the leading companies and what milestones have they reached?"
            rows={3}
            style={{
              width: '100%',
              padding: '12px 14px',
              fontSize: 14,
              resize: 'vertical',
              boxSizing: 'border-box'
            }}
          />
          <p style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 4, marginBottom: 0 }}>
            Ctrl+Enter to start
          </p>
        </div>

        {/* Options row */}
        <div className="flex gap-4 mb-6">
          {/* Duration */}
          <div className="flex-1">
            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: 8 }}>
              <Clock size={11} style={{ display: 'inline', marginRight: 4 }} />
              Time Budget
            </label>
            <div className="flex gap-2 flex-wrap">
              {DURATION_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setDuration(opt.value)}
                  style={{
                    padding: '6px 12px',
                    fontSize: 12,
                    fontWeight: 500,
                    borderRadius: 'var(--radius-sm)',
                    border: `1px solid ${duration === opt.value ? 'var(--accent-teal)' : 'var(--border-light)'}`,
                    background: duration === opt.value ? 'var(--accent-teal-dim)' : 'var(--bg-input)',
                    color: duration === opt.value ? 'var(--accent-teal)' : 'var(--text-secondary)',
                    cursor: 'pointer'
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Provider */}
          <div style={{ minWidth: 140 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: 8 }}>
              <Zap size={11} style={{ display: 'inline', marginRight: 4 }} />
              AI Provider
            </label>
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value as 'gemini' | 'xai')}
              style={{ width: '100%', padding: '7px 10px', fontSize: 13 }}
            >
              <option value="gemini">Gemini 2.5 Flash</option>
              <option value="xai">Grok 3 Fast (xAI)</option>
            </select>
          </div>
        </div>

        {/* Start button */}
        <button
          onClick={handleStart}
          disabled={!question.trim() || starting}
          style={{
            width: '100%',
            padding: '12px 24px',
            fontSize: 14,
            fontWeight: 600,
            borderRadius: 'var(--radius-button)',
            border: 'none',
            background: question.trim() && !starting ? 'var(--gradient-button)' : 'var(--bg-tertiary)',
            color: question.trim() && !starting ? '#000' : 'var(--text-dim)',
            cursor: question.trim() && !starting ? 'pointer' : 'not-allowed',
            transition: 'all 150ms ease',
            letterSpacing: '0.02em'
          }}
        >
          {starting ? 'Starting...' : `Start Research (${duration} min)`}
        </button>
      </div>

      {/* Tips */}
      <div style={{ color: 'var(--text-dim)', fontSize: 12, textAlign: 'center', maxWidth: 460 }}>
        Searches via SearXNG at localhost:36694. API keys loaded from GOOGLE_API_KEY / XAI_API_KEY env vars.
      </div>
    </div>
  )
}
