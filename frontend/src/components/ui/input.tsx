import * as React from 'react';
import { cn } from '@/src/lib/utils';

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'flex h-10 w-full min-w-0 rounded-[14px] border border-input bg-card dark:bg-[var(--sabana-surface-muted)] px-3.5 py-1.5 text-base lg:text-sm text-foreground shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25',
        className
      )}
      {...props}
    />
  );
}

function InputGroup({
  start,
  end,
  className,
  children,
}: {
  start?: React.ReactNode;
  end?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div data-slot="input-group" className={cn('relative flex items-center', className)}>
      {start && (
        <span className="pointer-events-none absolute left-2.5 flex items-center text-muted-foreground [&_svg]:size-3.5">
          {start}
        </span>
      )}
      <div className={cn('w-full', start && '[&_input]:pl-8', end && '[&_input]:pr-11')}>
        {children}
      </div>
      {end && <span className="absolute right-2 flex items-center">{end}</span>}
    </div>
  );
}

export { Input, InputGroup };
