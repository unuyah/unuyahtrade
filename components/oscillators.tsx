'use client'

import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { AnalysisResult } from '@/lib/types'
import { formatDate, formatNumber } from '@/lib/format'

const axisTick = { fontSize: 11, fill: 'var(--color-muted-foreground)' }

export function Oscillators({ data }: { data: AnalysisResult }) {
  const { summary } = data
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <Panel title="RSI (14)" value={formatNumber(summary.rsi14, 1)} hint="Above 70 overbought, below 30 oversold">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data.points} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--color-border)" vertical={false} />
            <ReferenceArea y1={30} y2={70} fill="var(--color-foreground)" fillOpacity={0.04} />
            <ReferenceLine y={70} stroke="var(--color-down)" strokeDasharray="3 3" strokeOpacity={0.6} />
            <ReferenceLine y={30} stroke="var(--color-up)" strokeDasharray="3 3" strokeOpacity={0.6} />
            <XAxis dataKey="time" hide />
            <YAxis domain={[0, 100]} ticks={[30, 50, 70]} orientation="right" tick={axisTick} tickLine={false} axisLine={false} width={32} />
            <Tooltip content={<MiniTooltip keys={[['rsi', 'RSI']]} />} />
            <Line dataKey="rsi" stroke="var(--color-foreground)" strokeWidth={1.5} dot={false} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </Panel>

      <Panel
        title="MACD (12, 26, 9)"
        value={formatNumber(summary.macdHistogram, 3)}
        hint="Histogram above zero favors upside momentum"
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data.points} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--color-border)" vertical={false} />
            <ReferenceLine y={0} stroke="var(--color-border)" />
            <XAxis dataKey="time" hide />
            <YAxis orientation="right" tick={axisTick} tickLine={false} axisLine={false} width={40} tickFormatter={(v) => Number(v).toFixed(1)} />
            <Tooltip
              content={
                <MiniTooltip
                  keys={[
                    ['macd', 'MACD'],
                    ['macdSignal', 'Signal'],
                    ['macdHist', 'Hist'],
                  ]}
                />
              }
            />
            <Bar dataKey="macdHist" isAnimationActive={false}>
              {data.points.map((p) => (
                <Cell
                  key={p.time}
                  fill={(p.macdHist ?? 0) >= 0 ? 'var(--color-up)' : 'var(--color-down)'}
                  fillOpacity={0.55}
                />
              ))}
            </Bar>
            <Line dataKey="macd" stroke="var(--color-foreground)" strokeWidth={1.5} dot={false} isAnimationActive={false} />
            <Line
              dataKey="macdSignal"
              stroke="var(--color-foreground)"
              strokeOpacity={0.45}
              strokeDasharray="4 3"
              strokeWidth={1.25}
              dot={false}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </Panel>
    </div>
  )
}

function Panel({
  title,
  value,
  hint,
  children,
}: {
  title: string
  value: string
  hint: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4" aria-label={title}>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-medium">{title}</h2>
        <span className="tabular font-mono text-sm">{value}</span>
      </div>
      <p className="text-xs text-muted-foreground">{hint}</p>
      <div className="h-36 w-full">{children}</div>
    </section>
  )
}

type MiniTooltipProps = {
  active?: boolean
  payload?: Array<{ payload: AnalysisResult['points'][number] }>
  keys: [keyof AnalysisResult['points'][number], string][]
}

function MiniTooltip({ active, payload, keys }: MiniTooltipProps) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  return (
    <div className="rounded-md border border-border bg-card p-2 text-xs shadow-md">
      <p className="mb-1 font-medium">{formatDate(p.time, true)}</p>
      {keys.map(([k, label]) => (
        <p key={k} className="tabular flex justify-between gap-4 font-mono">
          <span className="font-sans text-muted-foreground">{label}</span>
          {formatNumber(p[k] as number | null, k === 'rsi' ? 1 : 3)}
        </p>
      ))}
    </div>
  )
}
