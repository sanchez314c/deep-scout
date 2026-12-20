import type { TextGenerator } from './ai'
import { searchWeb } from './search'
import { fetchPageContent } from './fetcher'
import type { Finding, LogEntry, ResearchConfig, ResearchState, ResearchReport, SearchResult } from '../preload/types'

function stripCodeFences(text: string): string {
  return text
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/, '')
    .trim()
}

function parseJSON<T>(text: string, fallback: T): T {
  try {
    return JSON.parse(stripCodeFences(text)) as T
  } catch {
    // Try to extract a JSON array or object from the text
    const arrayMatch = text.match(/\[[\s\S]*\]/)
    if (arrayMatch) {
      try {
        return JSON.parse(arrayMatch[0]) as T
      } catch {
        /* fall through */
      }
    }
    const objectMatch = text.match(/\{[\s\S]*\}/)
    if (objectMatch) {
      try {
        return JSON.parse(objectMatch[0]) as T
      } catch {
        /* fall through */
      }
    }
    return fallback
  }
}

export class ResearchEngine {
  private state: ResearchState
  private cancelled = false
  private abortController = new AbortController()
  private sources: Map<string, string> = new Map()
  private totalSearches = 0
  private totalPagesRead = 0

  constructor(
    private ai: TextGenerator,
    private onLog: (entry: LogEntry) => void,
    private onStateUpdate: (state: ResearchState) => void,
  ) {
    this.state = {
      question: '',
      timeLimit: 0,
      startTime: 0,
      knowledge: [],
      gaps: [],
      queriesUsed: [],
      cycleCount: 0,
      status: 'idle',
    }
  }

  cancel(): void {
    this.cancelled = true
    this.abortController.abort()
    this.state.status = 'cancelled'
    this.log('system', 'Research cancelled by user.')
    this.pushState()
  }

  private get signal(): AbortSignal {
    return this.abortController.signal
  }

  private log(type: LogEntry['type'], message: string): void {
    this.onLog({ timestamp: Date.now(), type, message })
  }

  private pushState(): void {
    this.onStateUpdate({ ...this.state, knowledge: [...this.state.knowledge] })
  }

  private timeRemaining(): number {
    return this.state.timeLimit - (Date.now() - this.state.startTime)
  }

  private knowledgeSummary(): string {
    if (this.state.knowledge.length === 0) return 'No facts gathered yet.'
    return this.state.knowledge
      .slice(-20)
      .map((f, i) => `${i + 1}. [${f.confidence}] ${f.fact} (source: ${f.source})`)
      .join('\n')
  }

  private gapsSummary(): string {
    if (this.state.gaps.length === 0) return 'No gaps identified yet.'
    return this.state.gaps.map((g, i) => `${i + 1}. ${g}`).join('\n')
  }

  private async generateSearchQuery(): Promise<string> {
    const systemPrompt =
      'You are a research strategist. Given the question, known facts, gaps, and previously used queries, generate ONE new search query. Output ONLY the query text.'
    const userPrompt = `Research Question: ${this.state.question}

Known Facts:
${this.knowledgeSummary()}

Identified Gaps:
${this.gapsSummary()}

Previously Used Queries:
${this.state.queriesUsed.slice(-10).join('\n') || 'None yet'}

Generate one new, specific search query that would fill the most important gap.`

    const response = await this.ai.generateText(systemPrompt, userPrompt, { temperature: 0.6, signal: this.signal })
    return response.text.trim().replace(/^["']|["']$/g, '')
  }

  private async selectResultsToRead(results: SearchResult[]): Promise<number[]> {
    const systemPrompt = 'Select the 3 most relevant results. Return ONLY a JSON array of indices. Example: [0, 2, 5]'
    const userPrompt = `Research Question: ${this.state.question}

Search Results:
${results.map((r, i) => `[${i}] ${r.title}\n    URL: ${r.url}\n    ${r.snippet.slice(0, 200)}`).join('\n\n')}

Return a JSON array of the 3 best indices.`

    try {
      const response = await this.ai.generateText(systemPrompt, userPrompt, { temperature: 0.3, signal: this.signal })
      const indices = parseJSON<number[]>(response.text, [0, 1, 2])
      return indices.filter((i) => typeof i === 'number' && i >= 0 && i < results.length).slice(0, 3)
    } catch {
      return [0, 1, 2].filter((i) => i < results.length)
    }
  }

  private async extractFindings(pageText: string, url: string, title: string, cycle: number): Promise<Finding[]> {
    const systemPrompt =
      'Extract key facts relevant to the question. Return a JSON array of {fact, confidence}. Only factual claims. confidence must be "high", "medium", or "low".'
    const userPrompt = `Research Question: ${this.state.question}

Page Content from: ${title} (${url})
---
${pageText.slice(0, 3000)}
---

Return a JSON array of findings. Each finding: {"fact": "...", "confidence": "high"|"medium"|"low"}`

    try {
      const response = await this.ai.generateText(systemPrompt, userPrompt, { temperature: 0.3, signal: this.signal })
      const raw = parseJSON<Array<{ fact: string; confidence: string }>>(response.text, [])
      return raw
        .filter((item) => item.fact && typeof item.fact === 'string')
        .map((item) => ({
          fact: item.fact,
          source: title || url,
          sourceUrl: url,
          confidence: (['high', 'medium', 'low'].includes(item.confidence)
            ? item.confidence
            : 'medium') as Finding['confidence'],
          cycle,
        }))
    } catch {
      return []
    }
  }

  private async identifyGaps(): Promise<string[]> {
    const systemPrompt = 'What important aspects remain unexplored? Return a JSON array of strings.'
    const userPrompt = `Research Question: ${this.state.question}

Facts gathered so far:
${this.knowledgeSummary()}

What important aspects of the question are still not answered or need more investigation? Return a JSON array of gap descriptions.`

    try {
      const response = await this.ai.generateText(systemPrompt, userPrompt, { temperature: 0.5, signal: this.signal })
      const gaps = parseJSON<string[]>(response.text, [])
      return gaps.filter((g) => typeof g === 'string' && g.trim().length > 0).slice(0, 8)
    } catch {
      return []
    }
  }

  private compressOldKnowledge(): void {
    if (this.state.knowledge.length <= 40) return
    // Keep the last 15, compress the rest into a synthetic finding
    const old = this.state.knowledge.slice(0, this.state.knowledge.length - 15)
    const recent = this.state.knowledge.slice(this.state.knowledge.length - 15)

    const summary = old.map((f) => f.fact).join('; ')
    const compressedFinding: Finding = {
      fact: `[Summarized earlier findings] ${summary.slice(0, 800)}`,
      source: 'Research synthesis',
      sourceUrl: '',
      confidence: 'medium',
      cycle: 0,
    }

    this.state.knowledge = [compressedFinding, ...recent]
    this.log('system', `Compressed ${old.length} older findings to manage context size.`)
  }

  private async synthesize(duration: number): Promise<ResearchReport> {
    this.state.status = 'synthesizing'
    this.log('synthesis', 'Synthesizing all findings into final report...')
    this.pushState()

    const systemPrompt =
      'Write a comprehensive research report. Return JSON with fields: summary (string), methodology (string), openQuestions (string array).'
    const userPrompt = `Research Question: ${this.state.question}

All Findings (${this.state.knowledge.length} total):
${this.state.knowledge.map((f, i) => `${i + 1}. [${f.confidence}] ${f.fact}\n   Source: ${f.source} | ${f.sourceUrl}`).join('\n')}

Total cycles: ${this.state.cycleCount}
Total searches: ${this.totalSearches}
Total pages read: ${this.totalPagesRead}

Write a thorough, well-organized research report answering the question based on these findings. Return JSON:
{
  "summary": "Detailed answer to the research question...",
  "methodology": "Description of how the research was conducted...",
  "openQuestions": ["Question 1", "Question 2", ...]
}`

    let summary = 'Research complete. See findings below.'
    let methodology = `Conducted ${this.state.cycleCount} research cycles with ${this.totalSearches} searches and ${this.totalPagesRead} pages read.`
    let openQuestions: string[] = []

    try {
      const response = await this.ai.generateText(systemPrompt, userPrompt, { temperature: 0.6, signal: this.signal })
      const parsed = parseJSON<{
        summary?: string
        methodology?: string
        openQuestions?: string[]
      }>(response.text, {})
      if (parsed.summary) summary = parsed.summary
      if (parsed.methodology) methodology = parsed.methodology
      if (Array.isArray(parsed.openQuestions)) openQuestions = parsed.openQuestions
    } catch (err) {
      this.log('error', `Synthesis AI call failed: ${String(err)}`)
    }

    const sourcesArr = Array.from(this.sources.entries()).map(([url, title]) => ({ url, title }))

    return {
      question: this.state.question,
      summary,
      findings: [...this.state.knowledge],
      sources: sourcesArr,
      openQuestions,
      methodology,
      totalCycles: this.state.cycleCount,
      totalSearches: this.totalSearches,
      totalPagesRead: this.totalPagesRead,
      duration,
    }
  }

  async run(config: ResearchConfig): Promise<ResearchReport> {
    const startTime = Date.now()

    this.state = {
      question: config.question,
      timeLimit: config.duration * 1000, // duration is in seconds from the UI
      startTime,
      knowledge: [],
      gaps: [],
      queriesUsed: [],
      cycleCount: 0,
      status: 'running',
    }
    this.cancelled = false
    this.abortController = new AbortController()
    this.sources = new Map()
    this.totalSearches = 0
    this.totalPagesRead = 0

    this.log('system', `Research started: "${config.question}" | Budget: ${Math.round(config.duration / 60)}m`)
    this.pushState()

    // Main research loop
    let consecutiveDupes = 0
    while (this.timeRemaining() > 5000 && !this.cancelled) {
      this.state.cycleCount++
      this.log(
        'system',
        `--- Cycle ${this.state.cycleCount} | ${Math.round(this.timeRemaining() / 1000)}s remaining ---`,
      )

      // Step 1: Generate search query
      let query: string
      try {
        query = await this.generateSearchQuery()
        this.log('search', `Searching: "${query}"`)
      } catch (err) {
        this.log('error', `Failed to generate query: ${String(err)}`)
        continue
      }

      if (this.cancelled) break

      // Avoid repeating queries with stall protection
      if (this.state.queriesUsed.includes(query)) {
        consecutiveDupes++
        if (consecutiveDupes >= 5) {
          this.log('system', 'Too many duplicate queries. Research stalled, ending early.')
          break
        }
        this.log('system', 'Duplicate query detected, skipping.')
        continue
      }
      this.state.queriesUsed.push(query)
      consecutiveDupes = 0

      // Step 2: Search
      let results: SearchResult[]
      try {
        results = await searchWeb(query)
        this.totalSearches++
        this.log('search', `Found ${results.length} results for "${query}"`)
      } catch (err) {
        this.log('error', `Search failed: ${String(err)}`)
        continue
      }

      if (this.cancelled) break
      if (results.length === 0) {
        this.log('system', 'No results returned, trying next cycle.')
        continue
      }

      // Step 3: AI picks top results to read
      let indicesToRead: number[]
      try {
        indicesToRead = await this.selectResultsToRead(results)
      } catch {
        indicesToRead = [0, 1, 2].filter((i) => i < results.length)
      }

      if (this.cancelled) break

      // Step 4 & 5: Fetch pages and extract findings
      for (const idx of indicesToRead) {
        if (this.cancelled) break
        if (this.timeRemaining() < 3000) break

        const result = results[idx]
        if (!result) continue

        this.log('read', `Reading: ${result.url}`)
        let pageText: string | null
        try {
          pageText = await fetchPageContent(result.url)
        } catch (err) {
          this.log('error', `Fetch failed for ${result.url}: ${String(err)}`)
          continue
        }

        if (!pageText) {
          this.log('system', `No content extracted from ${result.url}`)
          continue
        }

        this.totalPagesRead++
        this.sources.set(result.url, result.title || result.url)

        let findings: Finding[] = []
        try {
          findings = await this.extractFindings(pageText, result.url, result.title, this.state.cycleCount)
          for (const f of findings) {
            this.log('finding', `[${f.confidence}] ${f.fact}`)
          }
        } catch (err) {
          this.log('error', `Finding extraction failed: ${String(err)}`)
        }

        this.state.knowledge.push(...findings)
        this.compressOldKnowledge()
        this.pushState()
      }

      if (this.cancelled) break

      // Step 6: Identify gaps
      if (this.timeRemaining() > 8000) {
        try {
          const gaps = await this.identifyGaps()
          this.state.gaps = gaps
          for (const gap of gaps) {
            this.log('gap', `Gap: ${gap}`)
          }
        } catch (err) {
          this.log('error', `Gap identification failed: ${String(err)}`)
        }
      }

      this.pushState()
    }

    if (this.cancelled) {
      this.log('system', 'Research was cancelled. Generating partial report...')
    } else {
      this.log('system', 'Time budget exhausted. Generating final report...')
    }

    const duration = Math.round((Date.now() - startTime) / 1000)
    const report = await this.synthesize(duration)

    this.state.status = this.cancelled ? 'cancelled' : 'complete'
    this.pushState()

    this.log('synthesis', `Report ready. ${report.findings.length} findings from ${report.sources.length} sources.`)

    return report
  }
}
