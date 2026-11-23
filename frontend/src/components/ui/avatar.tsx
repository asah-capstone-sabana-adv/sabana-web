import * as React from 'react';
import { cn } from '@/src/lib/utils';

function Avatar({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="avatar"
      className={cn(
        'relative flex size-8 shrink-0 overflow-hidden rounded-full border border-border bg-muted',
        className
      )}
      {...props}
    />
  );
}

function AvatarFallback({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="avatar-fallback"
      className={cn(
        'flex size-full items-center justify-center rounded-full bg-[var(--sabana-surface-accent)] text-[11px] font-semibold text-[var(--sabana-growth)] dark:text-[#C7CBB8]',
        className
      )}
      {...props}
    />
  );
}

export { Avatar, AvatarFallback };
