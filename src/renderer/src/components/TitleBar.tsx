import React from 'react'
import { Minus, Square, X, Maximize2 } from 'lucide-react'
import { useResearchStore } from '../store/research'

export default function TitleBar(): React.ReactElement {
  const isMaximized = useResearchStore((s) => s.isMaximized)

  return (
    <div className="drag-handle titlebar-glass flex items-center justify-between px-4 flex-shrink-0" style={{ height: 48, zIndex: 60, position: 'relative' }}>
      {/* App identity */}
      <div className="flex items-center gap-2 no-drag">
        <div className="w-6 h-6 rounded flex items-center justify-center" style={{ background: 'var(--accent-teal-dim)', border: '1px solid var(--accent-teal-glow)' }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-teal)' }}>D</span>
        </div>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-heading)', letterSpacing: '0.02em' }}>
          DeepScout
        </span>
      </div>

      {/* Window controls */}
      <div className="flex items-center gap-1 no-drag">
        <button
          className="window-ctrl-btn"
          onClick={() => window.api.window.minimize()}
          title="Minimize"
        >
          <Minus size={11} />
        </button>
        <button
          className="window-ctrl-btn"
          onClick={() => window.api.window.maximize()}
          title={isMaximized ? 'Restore' : 'Maximize'}
        >
          {isMaximized ? <Square size={10} /> : <Maximize2 size={10} />}
        </button>
        <button
          className="window-ctrl-btn window-close-btn"
          onClick={() => window.api.window.close()}
          title="Close"
        >
          <X size={11} />
        </button>
      </div>
    </div>
  )
}
