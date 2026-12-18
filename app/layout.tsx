import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Inter, Libre_Baskerville } from 'next/font/google'
import { SiteHeader } from '@/components/niter/site-header'
import { NavBar } from '@/components/niter/nav-bar'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const serif = Libre_Baskerville({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-serif-display' })

export const metadata: Metadata = {
  title: 'NITER Attendance DAO',
  description:
    'Offline-first class attendance for National Institute of Textile Engineering and Research (NITER). Take attendance and export PDF, Excel, CSV, or ERP-ready JSON.',
  generator: 'v0.app',
  applicationName: 'NITER Attendance DAO',
  icons: { icon: '/niter-logo.png', apple: '/niter-logo.png' },
}

export const viewport: Viewport = {
  themeColor: '#35236f',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${serif.variable} bg-background`}>
      <body className="antialiased min-h-dvh flex flex-col">
        <SiteHeader />
        <NavBar />
        <main className="flex-1 w-full max-w-7xl mx-auto px-3 md:px-6 py-5 md:py-6">{children}</main>
        <footer className="border-t border-border mx-auto w-full max-w-5xl px-4 py-5 flex flex-col gap-1 text-center text-xs md:text-sm text-muted-foreground leading-relaxed">
          <p className="font-semibold text-foreground">Made by Md. Rashedul Islam Hridoy</p>
          <p>Offline attendance, made simple.</p>
          <p className="text-pretty">
            {'Report a bug, issue, or suggestion: '}
            <a href="mailto:rashedulislam13@niter.edu.bd" className="text-primary underline underline-offset-2 break-all">
              rashedulislam13@niter.edu.bd
            </a>
          </p>
          <p>NITER Attendance DAO · Data stays on this device</p>
        </footer>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
