'use client'

import { useState } from 'react'
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { AnalysisResult } from '@/lib/types'
import { formatCompact, formatDate, formatPrice } from '@/lib/format'

type Overlay = 'sma20' | 'sma50' | 'bands' | 'volume'

const OVERLAYS: { id: Overlay; label: string }[] = [
  { id: 'sma20', label: 'SMA 20' },
  { id: 'sma50', label: 'SMA 50' },
  { id: 'bands', label: 'Bollinger' },
  { id: 'volume', label: 'Volume' },
]

export function PriceChart({ data }: { data: AnalysisResult }) {
  const [active, setActive] = useState<Record<Overlay, boolean>>({
    sma20: true,
    sma50: true,
    bands: true,
    volume: true,
  })
  const up = data.summary.periodChangePct >= 0
  const color = up ? 'var(--color-up)' : 'var(--color-down)'
  const points = data.points.map((p) => ({
    ...p,
    band: p.bbUpper != null && p.bbLower != null ? [p.bbLower, p.bbUpper] : null,
  }))
  const maxVolume = Math.max(...data.points.map((p) => p.volume))

  return (
    <div className="flex flex-col gap-3 p-4 md:p-5">
      <div className="flex flex-wrap items-center gap-2" aria-label="Chart overlays">
        {OVERLAYS.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={active[o.id]}
            onClick={() => setActive((prev) => ({ ...prev, [o.id]: !prev[o.id] }))}
            className="flex items-center gap-2 rounded-md border border-border px-2.5 py-1 text-xs text-muted-foreground transition-colors aria-pressed:text-foreground"
          >
            <LegendMark overlay={o.id} />
            {o.label}
          </button>
        ))}
      </div>

      <div className="h-[340px] w-full md:h-[400px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--color-border)" vertical={false} />
            <XAxis
              dataKey="time"
              tickFormatter={(t) => formatDate(t, data.range === '5Y')}
              tick={{ fontSize: 11, fill: 'var(--color-muted-foreground)' }}
              tickLine={false}
              axisLine={false}
              minTickGap={48}
            />
            <YAxis
              yAxisId="price"
              orientation="right"
              domain={['auto', 'auto']}
              tickFormatter={(v) => formatCompact(v)}
              tick={{ fontSize: 11, fill: 'var(--color-muted-foreground)' }}
              tickLine={false}
              axisLine={false}
              width={56}
            />
            <YAxis yAxisId="volume" hide domain={[0, maxVolume * 4]} />
            <Tooltip content={<PriceTooltip currency={data.currency} />} />
            {active.volume && (
              <Bar yAxisId="volume" dataKey="volume" fill="var(--color-foreground)" fillOpacity={0.08} isAnimationActive={false} />
            )}
            {active.bands && (
              <Area
                yAxisId="price"
                dataKey="band"
                stroke="var(--color-foreground)"
                strokeOpacity={0.15}
                fill="var(--color-foreground)"
                fillOpacity={0.05}
                isAnimationActive={false}
                connectNulls
              />
            )}
            {active.sma50 && (
              <Line
                yAxisId="price"
                dataKey="sma50"
                stroke="var(--color-foreground)"
                strokeOpacity={0.45}
                strokeDasharray="2 3"
                strokeWidth={1.25}
                dot={false}
                isAnimationActive={false}
              />
            )}
            {active.sma20 && (
              <Line
                yAxisId="price"
                dataKey="sma20"
                stroke="var(--color-foreground)"
                strokeOpacity={0.6}
                strokeDasharray="6 3"
                strokeWidth={1.25}
                dot={false}
                isAnimationActive={false}
              />
            )}
            <Line
              yAxisId="price"
              dataKey="close"
              stroke={color}
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function LegendMark({ overlay }: { overlay: Overlay }) {
  if (overlay === 'bands' || overlay === 'volume') {
    return <span aria-hidden="true" className="size-2.5 rounded-sm bg-foreground/15" />
  }
  return (
    <span
      aria-hidden="true"
      className={`w-4 border-t-2 border-foreground/60 ${overlay === 'sma20' ? 'border-dashed' : 'border-dotted'}`}
    />
  )
}

type TooltipProps = {
  active?: boolean
  payload?: Array<{ payload: AnalysisResult['points'][number] }>
  currency: string
}

function PriceTooltip({ active, payload, currency }: TooltipProps) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  const rows: [string, string][] = [
    ['Open', formatPrice(p.open, currency)],
    ['High', formatPrice(p.high, currency)],
    ['Low', formatPrice(p.low, currency)],
    ['Close', formatPrice(p.close, currency)],
    ['SMA 20', formatPrice(p.sma20, currency)],
    ['SMA 50', formatPrice(p.sma50, currency)],
    ['Volume', formatCompact(p.volume)],
  ]
  return (
    <div className="rounded-md border border-border bg-card p-2.5 text-xs shadow-md">
      <p className="mb-1.5 font-medium">{formatDate(p.time, true)}</p>
      <dl className="grid grid-cols-[auto_auto] gap-x-4 gap-y-0.5">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="tabular text-right font-mono">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
