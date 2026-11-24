import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import { cn } from '@/src/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center justify-center rounded-full border px-2.5 py-0.5 text-xs font-medium w-fit whitespace-nowrap shrink-0 [&>svg]:size-3 gap-1 transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground',
        secondary: 'border-transparent bg-secondary text-secondary-foreground',
        destructive: 'border-transparent bg-destructive/15 text-destructive border-destructive/25',
        outline: 'border-border text-foreground bg-transparent',
        soft: 'border-[var(--sabana-growth)]/20 bg-[var(--sabana-growth)]/12 text-[var(--sabana-growth)] dark:text-[#C7CBB8]',
        highlight: 'border-[var(--sabana-amber)]/25 bg-[var(--sabana-amber-surface)] text-[var(--sabana-amber)]',
        success: 'border-[var(--sabana-growth)]/30 bg-[var(--sabana-growth)]/12 text-[var(--sabana-growth)]',
        warning: 'border-[var(--sabana-amber)]/30 bg-[var(--sabana-amber)]/12 text-[var(--sabana-amber)]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

function StatusDot({
  tone = 'default',
  className,
}: {
  tone?: 'default' | 'muted' | 'destructive' | 'warning';
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-block size-1.5 shrink-0 rounded-full',
        tone === 'default' && 'bg-[var(--sabana-growth)]',
        tone === 'muted' && 'bg-muted-foreground/60',
        tone === 'warning' && 'bg-[var(--sabana-amber)]',
        tone === 'destructive' && 'bg-[var(--sabana-crimson)]',
        className
      )}
    />
  );
}

function Badge({
  className,
  variant,
  asChild = false,
  ...props
}: React.ComponentProps<'span'> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'span';

  return (
    <Comp
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, StatusDot, badgeVariants };
