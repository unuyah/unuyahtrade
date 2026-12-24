import type { Metadata, Viewport } from 'next'
import { IBM_Plex_Mono, IBM_Plex_Sans } from 'next/font/google'
import { SpeedInsights } from '@vercel/speed-insights/next'
import './globals.css'

const plexSans = IBM_Plex_Sans({
  variable: '--font-plex-sans',
  subsets: ['latin'],
  weight: ['400', '500', '600'],
})

const plexMono = IBM_Plex_Mono({
  variable: '--font-plex-mono',
  subsets: ['latin'],
  weight: ['400', '500', '600'],
})

export const metadata: Metadata = {
  title: 'unuyahtrade — Market Analysis',
  description:
    'Technical analysis for stocks, ETFs, and crypto with moving averages, RSI, MACD, Bollinger Bands, and an AI analyst.',
}

export const viewport: Viewport = {
  themeColor: '#edf0f2',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${plexSans.variable} ${plexMono.variable} bg-background antialiased`}>
      <body className="min-h-dvh font-sans text-foreground">
        {children}
        <SpeedInsights />
      </body>
    </html>
  )
}
