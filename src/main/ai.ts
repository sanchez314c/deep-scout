import { GoogleGenAI } from '@google/genai'
import OpenAI from 'openai'
import type { ProviderName, ModelInfo } from '../preload/types'

export interface AIResponse {
  text: string
}

export interface TextGenerator {
  generateText(
    systemPrompt: string,
    userPrompt: string,
    opts?: { temperature?: number; signal?: AbortSignal },
  ): Promise<AIResponse>
}

// ─── Gemini ─────────────────────────────────────────────────────────────────

class GeminiGenerator implements TextGenerator {
  private client: GoogleGenAI
  private model: string

  constructor(model: string) {
    const apiKey = process.env.GOOGLE_API_KEY
    if (!apiKey) throw new Error('GOOGLE_API_KEY not set')
    this.client = new GoogleGenAI({ apiKey })
    this.model = model
  }

  async generateText(
    systemPrompt: string,
    userPrompt: string,
    opts?: { temperature?: number; signal?: AbortSignal },
  ): Promise<AIResponse> {
    const response = await this.client.models.generateContent({
      model: this.model,
      contents: userPrompt,
      config: {
        systemInstruction: systemPrompt,
        temperature: opts?.temperature ?? 0.7,
        abortSignal: opts?.signal,
      },
    })
    return { text: response.text ?? '' }
  }
}

// ─── OpenAI-compatible (xAI, Z.AI, MiniMax) ────────────────────────────────

class OpenAICompatibleGenerator implements TextGenerator {
  private client: OpenAI
  private model: string

  constructor(apiKey: string, baseURL: string, model: string) {
    this.client = new OpenAI({ apiKey, baseURL })
    this.model = model
  }

  async generateText(
    systemPrompt: string,
    userPrompt: string,
    opts?: { temperature?: number; signal?: AbortSignal },
  ): Promise<AIResponse> {
    const response = await this.client.chat.completions.create(
      {
        model: this.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: opts?.temperature ?? 0.7,
      },
      { signal: opts?.signal },
    )
    let text = response.choices[0]?.message?.content ?? ''
    text = text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim()
    return { text }
  }
}

// ─── Provider configs ───────────────────────────────────────────────────────

interface ProviderConfig {
  label: string
  envKey: string
  baseURL: string
  listModelsURL?: string
  isGemini?: boolean
}

const PROVIDERS: Record<ProviderName, ProviderConfig> = {
  gemini: {
    label: 'Gemini',
    envKey: 'GOOGLE_API_KEY',
    baseURL: 'https://generativelanguage.googleapis.com/v1beta',
    isGemini: true,
  },
  xai: {
    label: 'xAI Grok',
    envKey: 'XAI_API_KEY',
    baseURL: 'https://api.x.ai/v1',
  },
  zai: {
    label: 'Z.AI GLM',
    envKey: 'ZAI_API_KEY',
    baseURL: 'https://api.z.ai/api/coding/paas/v4',
  },
  minimax: {
    label: 'MiniMax',
    envKey: 'MINIMAX_API_KEY',
    baseURL: 'https://api.minimax.io/v1',
  },
}

// ─── List models from provider API ──────────────────────────────────────────

export async function listModels(provider: ProviderName): Promise<ModelInfo[]> {
  if (!Object.prototype.hasOwnProperty.call(PROVIDERS, provider)) {
    throw new Error(`Unknown provider: ${provider}`)
  }
  const config = PROVIDERS[provider]
  const apiKey = process.env[config.envKey]

  // No API key -- return defaults
  if (!apiKey) {
    console.warn(`[ai] No ${config.envKey} in environment, using default models for ${provider}`)
    return getDefaultModels(provider)
  }

  // For providers without reliable /models endpoint, just return defaults
  if (provider === 'zai' || provider === 'minimax') {
    return getDefaultModels(provider)
  }

  try {
    if (config.isGemini) {
      const client = new GoogleGenAI({ apiKey })
      const models: ModelInfo[] = []
      const pager = await client.models.list()
      for await (const model of pager) {
        const name = model.name ?? ''
        const displayName = model.displayName ?? name
        if (name && name.includes('gemini')) {
          models.push({ id: name.replace('models/', ''), name: displayName })
        }
      }
      if (models.length > 0) return models.sort((a, b) => a.name.localeCompare(b.name))
      return getDefaultModels(provider)
    }

    // OpenAI-compatible /models endpoint (xAI)
    const resp = await fetch(`${config.baseURL}/models`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(10000),
    })
    if (!resp.ok) return getDefaultModels(provider)
    const data = await resp.json()
    const models = (data.data ?? data.models ?? []) as Array<{ id: string; name?: string }>
    if (models.length > 0) {
      return models.map((m) => ({ id: m.id, name: m.name || m.id })).sort((a, b) => a.name.localeCompare(b.name))
    }
    return getDefaultModels(provider)
  } catch (err) {
    console.warn(`[ai] Model listing failed for ${provider}:`, err)
    return getDefaultModels(provider)
  }
}

function getDefaultModels(provider: ProviderName): ModelInfo[] {
  switch (provider) {
    case 'gemini':
      return [
        { id: 'gemini-2.5-flash-preview-05-20', name: 'Gemini 2.5 Flash (Preview)' },
        { id: 'gemini-2.5-pro-preview-05-06', name: 'Gemini 2.5 Pro (Preview)' },
        { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash' },
      ]
    case 'xai':
      return [
        { id: 'grok-3-fast', name: 'Grok 3 Fast' },
        { id: 'grok-3', name: 'Grok 3' },
        { id: 'grok-3-mini-fast', name: 'Grok 3 Mini Fast' },
        { id: 'grok-3-mini', name: 'Grok 3 Mini' },
        { id: 'grok-4-0709', name: 'Grok 4' },
      ]
    case 'zai':
      return [
        { id: 'glm-5.1', name: 'GLM-5.1' },
        { id: 'glm-5-turbo', name: 'GLM-5 Turbo' },
        { id: 'glm-5', name: 'GLM-5' },
        { id: 'glm-4.7', name: 'GLM-4.7' },
        { id: 'glm-4.6', name: 'GLM-4.6' },
        { id: 'glm-4.5-air', name: 'GLM-4.5 Air' },
        { id: 'glm-4.5', name: 'GLM-4.5' },
      ]
    case 'minimax':
      return [
        { id: 'MiniMax-M2.7', name: 'MiniMax M2.7 (Latest, Reasoning, Free)' },
        { id: 'MiniMax-M2.5', name: 'MiniMax M2.5 (Reasoning, Free)' },
        { id: 'MiniMax-M2.1', name: 'MiniMax M2.1 (Reasoning, Free)' },
        { id: 'MiniMax-M2', name: 'MiniMax M2 (Reasoning, Free)' },
        { id: 'MiniMax-M2.7-highspeed', name: 'MiniMax M2.7 Highspeed (Plan Required)' },
        { id: 'MiniMax-M2.5-highspeed', name: 'MiniMax M2.5 Highspeed (Plan Required)' },
        { id: 'MiniMax-Text-01', name: 'MiniMax Text 01 (Credits Required)' },
        { id: 'MiniMax-M1', name: 'MiniMax M1 (Credits Required)' },
        { id: 'MiniMax-Reasoning-01', name: 'MiniMax Reasoning 01 (Credits Required)' },
      ]
  }
}

// ─── Create generator ───────────────────────────────────────────────────────

export function createGenerator(provider: ProviderName, model: string): TextGenerator {
  if (!Object.prototype.hasOwnProperty.call(PROVIDERS, provider)) {
    throw new Error(`Unknown provider: ${provider}`)
  }
  const config = PROVIDERS[provider]
  const apiKey = process.env[config.envKey]
  if (!apiKey) throw new Error(`${config.envKey} not set in environment`)

  if (config.isGemini) {
    return new GeminiGenerator(model)
  }

  return new OpenAICompatibleGenerator(apiKey, config.baseURL, model)
}

export { PROVIDERS }
