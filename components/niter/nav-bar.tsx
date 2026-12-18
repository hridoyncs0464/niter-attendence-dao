'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

const links = [{ href: '/attendance/entry', label: 'Class Attendance Entry' }]

export function NavBar() {
  const pathname = usePathname()

  return (
    <nav aria-label="Main" className="bg-primary text-primary-foreground">
      <ul className="max-w-7xl mx-auto flex items-stretch overflow-x-auto px-1 md:px-4 [scrollbar-width:none]">
        {links.map((link) => {
          const active = pathname.startsWith(link.href)
          return (
            <li key={link.href} className="shrink-0">
              <Link
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'block px-3 md:px-4 py-3 md:py-4 text-sm md:text-base whitespace-nowrap transition-colors',
                  active ? 'bg-nav-active' : 'hover:bg-primary-foreground/10',
                )}
              >
                {link.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
