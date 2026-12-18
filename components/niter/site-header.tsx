'use client'

import Image from 'next/image'
import Link from 'next/link'
import { UserRound } from 'lucide-react'
import { useAppState, useHydrated } from '@/lib/store'

export function SiteHeader() {
  const { mode, profile } = useAppState()
  const hydrated = useHydrated()
  const role = !hydrated || !mode ? 'Not selected' : mode === 'teacher' ? 'Course coordinator' : 'Student'

  return (
    <header className="bg-card">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 px-3 md:px-6 py-3 md:py-4">
        <Link href="/" className="flex items-center gap-3 min-w-0">
          <Image
            src="/niter-logo.png"
            alt="NITER emblem"
            width={64}
            height={64}
            priority
            className="size-11 md:size-16 rounded-lg object-contain shrink-0"
          />
          <span className="flex flex-col min-w-0">
            <span className="font-serif font-bold text-primary leading-tight text-lg md:text-2xl text-balance">
              NITER Attendance DAO
            </span>
            <span className="text-xs md:text-sm text-muted-foreground leading-relaxed">
              Offline attendance, made simple.
            </span>
            <span className="hidden sm:block text-xs md:text-sm text-muted-foreground leading-relaxed">
              National Institute of Textile Engineering and Research
            </span>
          </span>
        </Link>
        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden sm:flex flex-col items-end text-xs leading-relaxed">
            <span className="text-primary font-medium">{hydrated && profile.name ? profile.name : 'Guest'}</span>
            <Link href="/settings" className="font-semibold text-destructive hover:underline">
              Switch mode
            </Link>
            <span className="text-muted-foreground">User Role : {role}</span>
          </div>
          <div className="size-10 md:size-12 rounded-full bg-muted flex items-center justify-center" aria-hidden="true">
            <UserRound className="size-6 text-foreground" />
          </div>
        </div>
      </div>
    </header>
  )
}
