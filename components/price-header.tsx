import type { AnalysisResult } from '@/lib/types'
import { formatDate, formatPct, formatPrice } from '@/lib/format'

export function PriceHeader({ data }: { data: AnalysisResult }) {
  const { summary } = data
  const up = summary.periodChangePct >= 0

  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border p-4 md:p-5">
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex items-center gap-2">
          <h1 className="font-mono text-sm font-semibold">{data.symbol}</h1>
          <span className="truncate text-sm text-muted-foreground">{data.name}</span>
        </div>
        <div className="flex flex-wrap items-baseline gap-3">
          <span className="tabular font-mono text-4xl font-medium tracking-tight md:text-5xl">
            {formatPrice(summary.price, data.currency)}
          </span>
          <span className={`tabular font-mono text-sm font-medium ${up ? 'text-up' : 'text-down'}`}>
            {formatPct(summary.periodChangePct)} <span className="text-muted-foreground">{data.range}</span>
          </span>
          <span
            className={`tabular font-mono text-sm ${summary.dayChangePct >= 0 ? 'text-up' : 'text-down'}`}
          >
            {formatPct(summary.dayChangePct)} <span className="text-muted-foreground">last bar</span>
          </span>
        </div>
      </div>
      <div className="flex flex-col items-start gap-1 md:items-end">
        <BiasBadge bias={summary.bias} />
        <span className="text-xs text-muted-foreground">
          {data.exchange ? `${data.exchange} · ` : ''}as of {formatDate(data.asOf, true)}
        </span>
      </div>
    </div>
  )
}

function BiasBadge({ bias }: { bias: AnalysisResult['summary']['bias'] }) {
  const styles = {
    bullish: 'bg-up text-primary-foreground',
    bearish: 'bg-down text-primary-foreground',
    neutral: 'bg-muted text-foreground border border-border',
  }
  return (
    <span className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium uppercase tracking-wide ${styles[bias]}`}>
      Technical bias: {bias}
    </span>
  )
}
