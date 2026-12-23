import { analyzeSymbol, MarketError } from '@/lib/market'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  try {
    const data = await analyzeSymbol(searchParams.get('symbol'), searchParams.get('range'))
    return Response.json(data)
  } catch (error) {
    if (error instanceof MarketError) {
      return Response.json({ error: error.message }, { status: error.status })
    }
    console.error('[market] unexpected error', error)
    return Response.json({ error: 'Unable to load market data.' }, { status: 500 })
  }
}
