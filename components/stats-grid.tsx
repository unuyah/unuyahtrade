import type { AnalysisResult } from '@/lib/types'
import { formatCompact, formatNumber, formatPrice } from '@/lib/format'

export function StatsGrid({ data }: { data: AnalysisResult }) {
  const s = data.summary
  const c = data.currency
  const groups: { title: string; rows: [string, string][] }[] = [
    {
      title: 'Levels',
      rows: [
        [`${data.range} high`, formatPrice(s.periodHigh, c)],
        [`${data.range} low`, formatPrice(s.periodLow, c)],
        ['52-week high', formatPrice(s.fiftyTwoWeekHigh, c)],
        ['52-week low', formatPrice(s.fiftyTwoWeekLow, c)],
      ],
    },
    {
      title: 'Moving averages',
      rows: [
        ['SMA 20', formatPrice(s.sma20, c)],
        ['SMA 50', formatPrice(s.sma50, c)],
        ['SMA 200', formatPrice(s.sma200, c)],
        ['Bollinger range', `${formatNumber(s.bollingerLower)} – ${formatNumber(s.bollingerUpper)}`],
      ],
    },
    {
      title: 'Risk',
      rows: [
        ['Volatility (ann.)', s.volatilityPct == null ? '—' : `${s.volatilityPct}%`],
        ['Max drawdown', `${s.maxDrawdownPct}%`],
        ['Avg volume (20)', formatCompact(s.avgVolume20)],
        ['Last volume', formatCompact(s.lastVolume)],
      ],
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {groups.map((g) => (
        <section key={g.title} className="rounded-lg border border-border bg-card p-4" aria-label={g.title}>
          <h2 className="mb-3 text-sm font-medium">{g.title}</h2>
          <dl className="flex flex-col gap-2">
            {g.rows.map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-3 text-sm">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="tabular font-mono">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  )
}
