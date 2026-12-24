import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  isStepCount,
  streamText,
  toUIMessageStream,
  tool,
  type UIMessage,
} from 'ai'
import { z } from 'zod'
import { analyzeSymbol, MarketError, normalizeRange, normalizeSymbol } from '@/lib/market'
import { RANGES } from '@/lib/types'

export const maxDuration = 60

const rangeSchema = z.enum(RANGES).describe('Lookback window for the analysis')
const symbolSchema = z
  .string()
  .min(1)
  .max(15)
  .describe('Ticker symbol, e.g. AAPL, SPY, BTC-USD, EURUSD=X')

async function compactAnalysis(symbol: string, range: string) {
  try {
    const data = await analyzeSymbol(symbol, range)
    return {
      symbol: data.symbol,
      name: data.name,
      currency: data.currency,
      range: data.range,
      asOf: new Date(data.asOf).toISOString().slice(0, 10),
      summary: data.summary,
      recentCloses: data.points.slice(-10).map((p) => ({
        date: new Date(p.time).toISOString().slice(0, 10),
        close: Number(p.close.toFixed(2)),
      })),
    }
  } catch (error) {
    return { symbol, error: error instanceof MarketError ? error.message : 'Unable to load market data.' }
  }
}

const tools = {
  analyzeSymbol: tool({
    description:
      'Fetch live price history and computed technical indicators (SMA 20/50/200, RSI, MACD, Bollinger Bands, volatility, drawdown, volume, signals) for one ticker.',
    inputSchema: z.object({ symbol: symbolSchema, range: rangeSchema }),
    execute: async ({ symbol, range }) => compactAnalysis(symbol, range),
  }),
  compareSymbols: tool({
    description: 'Fetch and compare indicator summaries for 2 to 5 tickers over the same window.',
    inputSchema: z.object({
      symbols: z.array(symbolSchema).min(2).max(5),
      range: rangeSchema,
    }),
    execute: async ({ symbols, range }) => ({
      range,
      results: await Promise.all(symbols.map((s) => compactAnalysis(s, range))),
    }),
  }),
}

const bodySchema = z.object({
  messages: z.array(z.custom<UIMessage>()).min(1).max(40),
  symbol: z.string().optional(),
  range: z.string().optional(),
})

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: 'Invalid request.' }, { status: 400 })

  let context = 'The user has not selected a ticker.'
  try {
    if (parsed.data.symbol) {
      context = `The user is currently viewing ${normalizeSymbol(parsed.data.symbol)} on the ${normalizeRange(parsed.data.range)} window.`
    }
  } catch {}

  const result = streamText({
    model: 'anthropic/claude-sonnet-5.6',
    system: `You are the analyst inside unuyahtrade, a market analysis dashboard. ${context}

Rules:
- Always call analyzeSymbol or compareSymbols before citing any price or indicator. Never invent numbers.
- When the user says "this", "it", or doesn't name a ticker, use the ticker they are viewing.
- Interpret indicators plainly: trend (moving averages), momentum (RSI, MACD), extension (Bollinger %B), risk (volatility, max drawdown), participation (volume).
- Present a balanced view: the bullish case, the bearish case, and key levels to watch (period high/low, moving averages, bands).
- Keep answers concise: short paragraphs and "- " bullet lists. Plain text only, no markdown headings, bold, or tables.
- You provide educational analysis, not financial advice. Do not tell the user to buy or sell; mention this briefly when they ask for a trade decision.`,
    messages: await convertToModelMessages(parsed.data.messages),
    tools,
    stopWhen: isStepCount(5),
  })

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream, onError: describeChatError }),
  })
}

function describeChatError(error: unknown): string {
  const message = error instanceof Error ? error.message : ''
  if (message.includes('credit card') || message.includes('customer_verification_required')) {
    return 'The AI Gateway needs a credit card on the Vercel team before it can run. Add one in the Vercel dashboard (AI Gateway tab), then try again.'
  }
  const status = (error as { statusCode?: number } | null)?.statusCode
  if (status === 429) return 'The AI service is busy right now. Please try again in a moment.'
  return 'The AI assistant is unavailable right now. Please try again.'
}
