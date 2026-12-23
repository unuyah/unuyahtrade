'use client'

import { useState } from 'react'
import useSWR from 'swr'
import type { AnalysisResult, RangeKey } from '@/lib/types'
import { SymbolBar } from './symbol-bar'
import { PriceHeader } from './price-header'
import { PriceChart } from './price-chart'
import { Oscillators } from './oscillators'
import { SignalStrip } from './signal-strip'
import { StatsGrid } from './stats-grid'
import { AiAssistant } from './ai-assistant'

async function fetcher(url: string): Promise<AnalysisResult> {
  const res = await fetch(url)
  const body = await res.json()
  if (!res.ok) throw new Error(body.error ?? 'Unable to load market data.')
  return body
}

export function Dashboard() {
  const [symbol, setSymbol] = useState('AAPL')
  const [range, setRange] = useState<RangeKey>('6M')
  const { data, error, isLoading } = useSWR(
    `/api/market?symbol=${encodeURIComponent(symbol)}&range=${range}`,
    fetcher,
    { keepPreviousData: true, revalidateOnFocus: false },
  )

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 p-4 lg:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <span className="font-mono text-lg font-semibold tracking-tight">unuyahtrade</span>
          <span className="text-sm text-muted-foreground">Market analysis</span>
        </div>
        <p className="text-xs text-muted-foreground">Data via Yahoo Finance. Educational use only, not financial advice.</p>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_400px]">
        <main className="flex min-w-0 flex-col gap-4">
          <SymbolBar symbol={symbol} range={range} onSymbolChange={setSymbol} onRangeChange={setRange} />

          {error && !data ? (
            <div role="alert" className="rounded-lg border border-border bg-card p-8 text-center">
              <p className="font-medium">{error.message}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Check the ticker (e.g. AAPL, SPY, BTC-USD, EURUSD=X) and try again.
              </p>
            </div>
          ) : !data ? (
            <div className="h-[560px] animate-pulse rounded-lg border border-border bg-card" aria-label="Loading market data" />
          ) : (
            <div className={`flex flex-col gap-4 transition-opacity ${isLoading ? 'opacity-60' : ''}`} aria-busy={isLoading}>
              {error && (
                <p role="alert" className="rounded-md border border-down/30 bg-card px-3 py-2 text-sm text-down">
                  {error.message} Showing {data.symbol}.
                </p>
              )}
              <section className="rounded-lg border border-border bg-card">
                <PriceHeader data={data} />
                <SignalStrip summary={data.summary} />
                <PriceChart data={data} />
              </section>
              <Oscillators data={data} />
              <StatsGrid data={data} />
            </div>
          )}
        </main>

        <AiAssistant symbol={data?.symbol ?? symbol} range={range} />
      </div>
    </div>
  )
}
