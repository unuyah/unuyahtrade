import 'server-only'
import { annualizedVolatility, bollinger, macd, maxDrawdown, rsi, sma } from './indicators'
import {
  RANGES,
  type AnalysisResult,
  type ChartPoint,
  type RangeKey,
  type Signal,
  type Summary,
} from './types'

const SYMBOL_PATTERN = /^[A-Z0-9.\-=^]{1,15}$/

const RANGE_CONFIG: Record<RangeKey, { fetchRange: string; interval: '1d' | '1wk'; days: number }> = {
  '1M': { fetchRange: '1y', interval: '1d', days: 31 },
  '3M': { fetchRange: '1y', interval: '1d', days: 92 },
  '6M': { fetchRange: '2y', interval: '1d', days: 183 },
  '1Y': { fetchRange: '2y', interval: '1d', days: 365 },
  '5Y': { fetchRange: '10y', interval: '1wk', days: 1826 },
}

export class MarketError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message)
  }
}

export function normalizeSymbol(input: unknown): string {
  const symbol = String(input ?? '').trim().toUpperCase()
  if (!SYMBOL_PATTERN.test(symbol)) throw new MarketError('Invalid ticker symbol.', 400)
  return symbol
}

export function normalizeRange(input: unknown): RangeKey {
  return (RANGES as readonly string[]).includes(String(input)) ? (input as RangeKey) : '6M'
}

type YahooChart = {
  chart: {
    result?: Array<{
      meta: {
        symbol: string
        currency?: string
        shortName?: string
        longName?: string
        fullExchangeName?: string
        instrumentType?: string
        regularMarketPrice?: number
        fiftyTwoWeekHigh?: number
        fiftyTwoWeekLow?: number
      }
      timestamp?: number[]
      indicators: {
        quote: Array<{
          open: (number | null)[]
          high: (number | null)[]
          low: (number | null)[]
          close: (number | null)[]
          volume: (number | null)[]
        }>
      }
    }>
    error?: { description?: string } | null
  }
}

async function fetchChart(symbol: string, fetchRange: string, interval: string) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=${fetchRange}&interval=${interval}`
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; unuyahtrade/1.0)' },
  })
  if (res.status === 404) throw new MarketError(`No market data found for ${symbol}.`, 404)
  if (!res.ok) throw new MarketError('Market data provider is unavailable. Try again shortly.', 502)
  const data = (await res.json()) as YahooChart
  const result = data.chart.result?.[0]
  if (!result || !result.timestamp?.length) throw new MarketError(`No market data found for ${symbol}.`, 404)
  return result
}

const round = (v: number | null | undefined, digits = 2) =>
  v == null || !Number.isFinite(v) ? null : Number(v.toFixed(digits))

export async function analyzeSymbol(rawSymbol: unknown, rawRange: unknown): Promise<AnalysisResult> {
  const symbol = normalizeSymbol(rawSymbol)
  const range = normalizeRange(rawRange)
  const config = RANGE_CONFIG[range]
  const result = await fetchChart(symbol, config.fetchRange, config.interval)

  const quote = result.indicators.quote[0]
  const rows = (result.timestamp ?? [])
    .map((t, i) => ({
      time: t * 1000,
      open: quote.open[i],
      high: quote.high[i],
      low: quote.low[i],
      close: quote.close[i],
      volume: quote.volume[i] ?? 0,
    }))
    .filter((r): r is { time: number; open: number; high: number; low: number; close: number; volume: number } =>
      [r.open, r.high, r.low, r.close].every((v) => typeof v === 'number' && Number.isFinite(v)),
    )

  if (rows.length < 30) throw new MarketError(`Not enough price history for ${symbol}.`, 422)

  const closes = rows.map((r) => r.close)
  const sma20 = sma(closes, 20)
  const sma50 = sma(closes, 50)
  const sma200 = sma(closes, 200)
  const rsi14 = rsi(closes, 14)
  const macdResult = macd(closes)
  const bands = bollinger(closes, 20, 2)

  const cutoff = rows[rows.length - 1].time - config.days * 86_400_000
  const start = Math.max(0, rows.findIndex((r) => r.time >= cutoff))

  const points: ChartPoint[] = rows.slice(start).map((r, j) => {
    const i = start + j
    return {
      time: r.time,
      open: r.open,
      high: r.high,
      low: r.low,
      close: r.close,
      volume: r.volume,
      sma20: sma20[i],
      sma50: sma50[i],
      bbUpper: bands.upper[i],
      bbLower: bands.lower[i],
      rsi: rsi14[i],
      macd: macdResult.line[i],
      macdSignal: macdResult.signal[i],
      macdHist: macdResult.histogram[i],
    }
  })

  const last = rows.length - 1
  const windowCloses = points.map((p) => p.close)
  const price = result.meta.regularMarketPrice ?? closes[last]
  const firstClose = windowCloses[0]
  const periodHigh = Math.max(...points.map((p) => p.high))
  const periodLow = Math.min(...points.map((p) => p.low))
  const recentVolumes = rows.slice(-20).map((r) => r.volume)
  const avgVolume = recentVolumes.reduce((a, b) => a + b, 0) / recentVolumes.length
  const bbWidth = (bands.upper[last] ?? 0) - (bands.lower[last] ?? 0)
  const percentB = bbWidth > 0 ? (closes[last] - (bands.lower[last] as number)) / bbWidth : null

  const summary: Summary = {
    price: round(price) as number,
    periodChangePct: round(((price - firstClose) / firstClose) * 100) as number,
    dayChangePct: round(((closes[last] - closes[last - 1]) / closes[last - 1]) * 100) as number,
    periodHigh: round(periodHigh) as number,
    periodLow: round(periodLow) as number,
    fiftyTwoWeekHigh: round(result.meta.fiftyTwoWeekHigh),
    fiftyTwoWeekLow: round(result.meta.fiftyTwoWeekLow),
    sma20: round(sma20[last]),
    sma50: round(sma50[last]),
    sma200: round(sma200[last]),
    rsi14: round(rsi14[last], 1),
    macd: round(macdResult.line[last], 3),
    macdSignal: round(macdResult.signal[last], 3),
    macdHistogram: round(macdResult.histogram[last], 3),
    bollingerUpper: round(bands.upper[last]),
    bollingerLower: round(bands.lower[last]),
    percentB: round(percentB, 2),
    volatilityPct: round(
      (annualizedVolatility(windowCloses, config.interval === '1wk' ? 52 : 252) ?? 0) * 100,
      1,
    ),
    maxDrawdownPct: round(maxDrawdown(windowCloses) * 100, 1) as number,
    avgVolume20: Math.round(avgVolume),
    lastVolume: rows[last].volume,
    signals: [],
    bias: 'neutral',
  }

  summary.signals = buildSignals(summary, closes[last])
  const score = summary.signals.reduce(
    (acc, s) => acc + (s.tone === 'bullish' ? 1 : s.tone === 'bearish' ? -1 : 0),
    0,
  )
  summary.bias = score >= 2 ? 'bullish' : score <= -2 ? 'bearish' : 'neutral'

  return {
    symbol,
    name: result.meta.longName ?? result.meta.shortName ?? symbol,
    currency: result.meta.currency ?? 'USD',
    exchange: result.meta.fullExchangeName ?? '',
    instrumentType: result.meta.instrumentType ?? '',
    range,
    interval: config.interval,
    asOf: rows[last].time,
    points,
    summary,
  }
}

function buildSignals(s: Summary, close: number): Signal[] {
  const signals: Signal[] = []

  if (s.sma50 != null) {
    if (s.sma200 != null) {
      const golden = s.sma50 > s.sma200
      signals.push({
        id: 'trend',
        label: 'Trend',
        value: golden ? 'Above 200D' : 'Below 200D',
        tone: golden && close > s.sma50 ? 'bullish' : !golden && close < s.sma50 ? 'bearish' : 'neutral',
        detail: `50-day SMA ${s.sma50} vs 200-day SMA ${s.sma200}; price ${close.toFixed(2)}.`,
      })
    } else {
      signals.push({
        id: 'trend',
        label: 'Trend',
        value: close > s.sma50 ? 'Above 50D' : 'Below 50D',
        tone: close > s.sma50 ? 'bullish' : 'bearish',
        detail: `Price ${close.toFixed(2)} vs 50-period SMA ${s.sma50}.`,
      })
    }
  }

  if (s.rsi14 != null) {
    signals.push({
      id: 'rsi',
      label: 'RSI 14',
      value: String(s.rsi14),
      tone: s.rsi14 >= 70 ? 'bearish' : s.rsi14 <= 30 ? 'bullish' : s.rsi14 >= 50 ? 'bullish' : 'bearish',
      detail:
        s.rsi14 >= 70
          ? 'Overbought territory; momentum is stretched.'
          : s.rsi14 <= 30
            ? 'Oversold territory; selling may be exhausted.'
            : s.rsi14 >= 50
              ? 'Momentum leaning positive.'
              : 'Momentum leaning negative.',
    })
  }

  if (s.macdHistogram != null) {
    signals.push({
      id: 'macd',
      label: 'MACD',
      value: s.macdHistogram >= 0 ? 'Above signal' : 'Below signal',
      tone: s.macdHistogram >= 0 ? 'bullish' : 'bearish',
      detail: `MACD ${s.macd} vs signal ${s.macdSignal} (histogram ${s.macdHistogram}).`,
    })
  }

  if (s.percentB != null) {
    signals.push({
      id: 'bollinger',
      label: 'Bollinger %B',
      value: s.percentB.toFixed(2),
      tone: s.percentB > 1 ? 'bearish' : s.percentB < 0 ? 'bullish' : 'neutral',
      detail:
        s.percentB > 1
          ? 'Closed above the upper band; extended.'
          : s.percentB < 0
            ? 'Closed below the lower band; extended to the downside.'
            : 'Trading inside the bands.',
    })
  }

  if (s.avgVolume20 > 0) {
    const ratio = s.lastVolume / s.avgVolume20
    signals.push({
      id: 'volume',
      label: 'Volume',
      value: `${ratio.toFixed(2)}x avg`,
      tone: 'neutral',
      detail: `Last session volume is ${ratio.toFixed(2)}x the 20-period average.`,
    })
  }

  return signals
}
