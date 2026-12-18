'use client'

import { useAppState, useHydrated } from '@/lib/store'
import type { Mode } from '@/lib/types'
import { Panel } from './erp-ui'
import { ModeSelect } from './mode-select'

export function ModeGate({ children }: { children: (mode: Mode) => React.ReactNode }) {
  const hydrated = useHydrated()
  const { mode } = useAppState()

  if (!hydrated) {
    return (
      <Panel>
        <p className="text-sm text-muted-foreground">Loading saved attendance…</p>
      </Panel>
    )
  }

  if (!mode) {
    return (
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-semibold text-primary text-balance">Welcome to NITER Attendance DAO</h1>
          <p className="text-sm md:text-base text-muted-foreground leading-relaxed mt-1 text-pretty">
            Choose how you will use the app. Everything works offline and you can switch later in Setup.
          </p>
        </div>
        <ModeSelect />
      </div>
    )
  }

  return <>{children(mode)}</>
}
