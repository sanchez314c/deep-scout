import type { SearchResult } from '../preload/types'

export async function searchWeb(query: string): Promise<SearchResult[]> {
  const url = `http://localhost:36694/search?q=${encodeURIComponent(query)}&format=json&categories=general`
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 10_000)

  try {
    const response = await fetch(url, { signal: controller.signal })

    if (!response.ok) return []

    const data = (await response.json()) as {
      results?: Array<{
        title?: string
        url?: string
        content?: string
        score?: number
      }>
    }

    const results: SearchResult[] = []
    const seen = new Set<string>()

    for (const item of data.results ?? []) {
      const itemUrl = item.url ?? ''
      if (!itemUrl || seen.has(itemUrl)) continue
      seen.add(itemUrl)

      results.push({
        title: item.title ?? '',
        url: itemUrl,
        snippet: item.content ?? '',
        score: item.score ?? 0,
      })

      if (results.length >= 20) break
    }

    return results
  } catch {
    return []
  } finally {
    clearTimeout(timer)
  }
}
