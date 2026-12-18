'use client'

import { ModeGate } from '@/components/niter/mode-gate'
import { HomeDashboard } from '@/components/niter/home-dashboard'

export default function HomePage() {
  return <ModeGate>{(mode) => <HomeDashboard mode={mode} />}</ModeGate>
}
