import type { Summary, Tone } from '@/lib/types'

const toneText: Record<Tone, string> = {
  bullish: 'text-up',
  bearish: 'text-down',
  neutral: 'text-muted-foreground',
}

const toneMark: Record<Tone, string> = {
  bullish: '▲',
  bearish: '▼',
  neutral: '■',
}

export function SignalStrip({ summary }: { summary: Summary }) {
  return (
    <ul className="grid grid-cols-2 border-b border-border sm:grid-cols-3 xl:grid-cols-5" aria-label="Indicator signals">
      {summary.signals.map((s) => (
        <li key={s.id} className="flex flex-col gap-1 border-border p-3 not-last:border-r md:px-4" title={s.detail}>
          <span className="text-xs text-muted-foreground">{s.label}</span>
          <span className={`tabular flex items-center gap-1.5 font-mono text-sm font-medium ${toneText[s.tone]}`}>
            <span aria-hidden="true" className="text-[10px]">
              {toneMark[s.tone]}
            </span>
            {s.value}
            <span className="sr-only">({s.tone})</span>
          </span>
        </li>
      ))}
    </ul>
  )
}
