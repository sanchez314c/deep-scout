export async function fetchPageContent(url: string): Promise<string | null> {
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 8_000)

    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
      }
    })
    clearTimeout(timer)

    if (!response.ok) return null

    const contentType = response.headers.get('content-type') ?? ''
    if (!contentType.includes('text/html')) return null

    let html = await response.text()

    // Strip script, style, nav, footer, header blocks
    html = html.replace(/<script[\s\S]*?<\/script>/gi, '')
    html = html.replace(/<style[\s\S]*?<\/style>/gi, '')
    html = html.replace(/<nav[\s\S]*?<\/nav>/gi, '')
    html = html.replace(/<footer[\s\S]*?<\/footer>/gi, '')
    html = html.replace(/<header[\s\S]*?<\/header>/gi, '')

    // Strip all remaining HTML tags
    let text = html.replace(/<[^>]+>/g, ' ')

    // Decode HTML entities
    text = text
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&nbsp;/g, ' ')
      .replace(/&#\d+;/g, ' ')
      .replace(/&[a-z]+;/g, ' ')

    // Collapse whitespace
    text = text.replace(/\s+/g, ' ').trim()

    // Truncate to 6000 chars
    if (text.length > 6000) text = text.slice(0, 6000)

    return text || null
  } catch {
    return null
  }
}
