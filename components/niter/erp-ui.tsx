import { cn } from '@/lib/utils'

export function PageTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3 border-b border-[#2b6a6a] pb-3 mb-4">
      <h1 className="text-lg md:text-xl text-foreground text-balance">{children}</h1>
      {action}
    </div>
  )
}

export function Panel({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <section className={cn('bg-card rounded-md border border-border/60 shadow-[0_1px_6px_rgba(16,40,75,0.12)] p-4 md:p-6', className)}>
      {children}
    </section>
  )
}

export function FieldLabel({ htmlFor, required, children }: { htmlFor: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="block text-sm font-semibold text-foreground mb-1.5">
      {children}
      {required && (
        <span className="text-destructive" aria-hidden="true">
          {' *'}
        </span>
      )}
    </label>
  )
}

const control =
  'w-full h-10 rounded-sm border border-input bg-card px-3 text-sm md:text-base text-foreground focus-visible:outline-2 focus-visible:outline-primary disabled:bg-muted disabled:text-muted-foreground aria-invalid:border-destructive'

export function ErpSelect(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cn(control, 'pr-8', props.className)} />
}

export function ErpInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(control, props.className)} />
}

type Variant = 'primary' | 'info' | 'danger' | 'outline' | 'ghost'
const variants: Record<Variant, string> = {
  primary: 'bg-primary text-primary-foreground border-2 border-info/70 hover:bg-primary/90',
  info: 'bg-info text-info-foreground border border-navy/30 hover:bg-info/90',
  danger: 'bg-destructive text-destructive-foreground border border-navy/40 hover:bg-destructive/90',
  outline: 'bg-card text-primary border border-primary/40 hover:bg-accent',
  ghost: 'text-primary hover:bg-accent',
}

export function ErpButton({
  variant = 'primary',
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        'inline-flex items-center justify-center gap-2 h-10 px-5 rounded-sm text-sm md:text-base font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
        variants[variant],
        className,
      )}
    />
  )
}
