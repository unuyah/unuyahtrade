'use client'

import { useEffect, useRef, useState } from 'react'
import { useChat } from '@ai-sdk/react'
import { getToolName, isToolUIPart } from 'ai/ui'
import { ArrowUp, Loader2, RotateCcw, Square } from 'lucide-react'
import type { RangeKey } from '@/lib/types'

type Props = { symbol: string; range: RangeKey }

export function AiAssistant({ symbol, range }: Props) {
  const [input, setInput] = useState('')
  const { messages, sendMessage, status, stop, error, setMessages } = useChat()
  const scrollRef = useRef<HTMLDivElement>(null)
  const busy = status === 'submitted' || status === 'streaming'

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight })
  }, [messages])

  const ask = (text: string) => {
    const trimmed = text.trim()
    if (!trimmed || busy) return
    sendMessage({ text: trimmed }, { body: { symbol, range } })
    setInput('')
  }

  const suggestions = [
    `Give me a technical read on ${symbol}`,
    `What are the key levels to watch for ${symbol}?`,
    `Is ${symbol} overbought or oversold right now?`,
    `Compare ${symbol} with SPY and QQQ`,
  ]

  return (
    <aside
      aria-label="AI analyst"
      className="flex h-[640px] flex-col rounded-lg border border-border bg-card lg:sticky lg:top-6 lg:h-[calc(100dvh-3rem)]"
    >
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div className="flex flex-col">
          <h2 className="text-sm font-medium">AI analyst</h2>
          <p className="text-xs text-muted-foreground">
            Context: <span className="font-mono">{symbol}</span> · {range}
          </p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => setMessages([])}
            disabled={busy}
            className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            New chat
          </button>
        )}
      </div>

      <div ref={scrollRef} className="flex flex-1 flex-col gap-4 overflow-y-auto p-4" aria-live="polite">
        {messages.length === 0 ? (
          <div className="flex flex-col gap-3">
            <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
              Ask about trend, momentum, risk, or key levels. The analyst pulls live indicator data before answering.
            </p>
            <div className="flex flex-col gap-2">
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => ask(s)}
                  className="rounded-md border border-border px-3 py-2 text-left text-sm transition-colors hover:bg-muted"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => (
            <div key={m.id} className={m.role === 'user' ? 'flex justify-end' : 'flex flex-col gap-2'}>
              {m.parts.map((part, i) => {
                if (part.type === 'text') {
                  return m.role === 'user' ? (
                    <p
                      key={i}
                      className="max-w-[85%] rounded-lg bg-primary px-3 py-2 text-sm leading-relaxed text-primary-foreground"
                    >
                      {part.text}
                    </p>
                  ) : (
                    <p key={i} className="whitespace-pre-wrap text-pretty text-sm leading-relaxed">
                      {part.text}
                    </p>
                  )
                }
                if (isToolUIPart(part)) {
                  const input = part.input as { symbol?: string; symbols?: string[]; range?: string } | undefined
                  const target = input?.symbols?.join(', ') ?? input?.symbol ?? ''
                  const done = part.state === 'output-available'
                  const failed = part.state === 'output-error'
                  return (
                    <p
                      key={i}
                      className="flex w-fit items-center gap-2 rounded-md bg-muted px-2.5 py-1 font-mono text-xs text-muted-foreground"
                    >
                      {done || failed ? (
                        <span aria-hidden="true" className={failed ? 'text-down' : 'text-up'}>
                          {failed ? '×' : '✓'}
                        </span>
                      ) : (
                        <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                      )}
                      {getToolName(part) === 'compareSymbols' ? 'Compared' : 'Analyzed'} {target}
                      {input?.range ? ` · ${input.range}` : ''}
                    </p>
                  )
                }
                return null
              })}
            </div>
          ))
        )}
        {status === 'submitted' && (
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="size-3 animate-spin" aria-hidden="true" />
            Thinking
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-down">
            {error.message || 'Something went wrong. Please try again.'}
          </p>
        )}
      </div>

      <form
        className="border-t border-border p-3"
        onSubmit={(e) => {
          e.preventDefault()
          ask(input)
        }}
      >
        <div className="flex items-end gap-2 rounded-md border border-border bg-muted p-2 focus-within:ring-2 focus-within:ring-ring">
          <label htmlFor="ai-input" className="sr-only">
            Ask the AI analyst
          </label>
          <textarea
            id="ai-input"
            rows={2}
            value={input}
            maxLength={2000}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                if (e.nativeEvent.isComposing || e.keyCode === 229) return
                e.preventDefault()
                ask(input)
              }
            }}
            placeholder={`Ask about ${symbol}...`}
            className="flex-1 resize-none bg-transparent text-sm leading-relaxed outline-none placeholder:text-muted-foreground"
          />
          {busy ? (
            <button
              type="button"
              onClick={() => stop()}
              aria-label="Stop generating"
              className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground"
            >
              <Square className="size-3.5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="Send message"
              className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground disabled:opacity-40"
            >
              <ArrowUp className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </form>
    </aside>
  )
}
