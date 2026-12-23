'use client'

import { useState } from 'react'
import { Search } from 'lucide-react'
import { RANGES, type RangeKey } from '@/lib/types'

const QUICK_PICKS = ['AAPL', 'NVDA', 'MSFT', 'TSLA', 'SPY', 'QQQ', 'BTC-USD', 'ETH-USD']

type Props = {
  symbol: string
  range: RangeKey
  onSymbolChange: (symbol: string) => void
  onRangeChange: (range: RangeKey) => void
}

export function SymbolBar({ symbol, range, onSymbolChange, onRangeChange }: Props) {
  const [query, setQuery] = useState('')

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 md:flex-row md:items-center md:justify-between">
      <div className="flex min-w-0 flex-col gap-3 md:flex-row md:items-center">
        <form
          role="search"
          className="flex items-center gap-2 rounded-md border border-border bg-muted px-3 focus-within:ring-2 focus-within:ring-ring"
          onSubmit={(e) => {
            e.preventDefault()
            const next = query.trim().toUpperCase()
            if (next) onSymbolChange(next)
            setQuery('')
          }}
        >
          <Search className="size-4 text-muted-foreground" aria-hidden="true" />
          <label htmlFor="ticker" className="sr-only">
            Ticker symbol
          </label>
          <input
            id="ticker"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ticker, e.g. AMZN"
            maxLength={15}
            autoComplete="off"
            spellCheck={false}
            className="h-9 w-40 bg-transparent font-mono text-sm uppercase outline-none placeholder:normal-case placeholder:text-muted-foreground"
          />
        </form>
        <div className="flex gap-1 overflow-x-auto" aria-label="Quick picks">
          {QUICK_PICKS.map((pick) => (
            <button
              key={pick}
              type="button"
              onClick={() => onSymbolChange(pick)}
              aria-pressed={pick === symbol}
              className="shrink-0 rounded-md px-2.5 py-1.5 font-mono text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground"
            >
              {pick}
            </button>
          ))}
        </div>
      </div>

      <div role="radiogroup" aria-label="Time range" className="flex shrink-0 gap-1 rounded-md bg-muted p-1">
        {RANGES.map((r) => (
          <button
            key={r}
            type="button"
            role="radio"
            aria-checked={r === range}
            onClick={() => onRangeChange(r)}
            className="rounded px-3 py-1 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground aria-checked:bg-card aria-checked:text-foreground aria-checked:shadow-sm"
          >
            {r}
          </button>
        ))}
      </div>
    </div>
  )
}
