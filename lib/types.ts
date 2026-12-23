export const RANGES = ['1M', '3M', '6M', '1Y', '5Y'] as const
export type RangeKey = (typeof RANGES)[number]

export type Tone = 'bullish' | 'bearish' | 'neutral'

export type Signal = {
  id: string
  label: string
  value: string
  tone: Tone
  detail: string
}

export type ChartPoint = {
  time: number
  open: number
  high: number
  low: number
  close: number
  volume: number
  sma20: number | null
  sma50: number | null
  bbUpper: number | null
  bbLower: number | null
  rsi: number | null
  macd: number | null
  macdSignal: number | null
  macdHist: number | null
}

export type Summary = {
  price: number
  periodChangePct: number
  dayChangePct: number
  periodHigh: number
  periodLow: number
  fiftyTwoWeekHigh: number | null
  fiftyTwoWeekLow: number | null
  sma20: number | null
  sma50: number | null
  sma200: number | null
  rsi14: number | null
  macd: number | null
  macdSignal: number | null
  macdHistogram: number | null
  bollingerUpper: number | null
  bollingerLower: number | null
  percentB: number | null
  volatilityPct: number | null
  maxDrawdownPct: number
  avgVolume20: number
  lastVolume: number
  signals: Signal[]
  bias: Tone
}

export type AnalysisResult = {
  symbol: string
  name: string
  currency: string
  exchange: string
  instrumentType: string
  range: RangeKey
  interval: '1d' | '1wk'
  asOf: number
  points: ChartPoint[]
  summary: Summary
}
