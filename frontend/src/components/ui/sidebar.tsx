import * as React from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip';

function SidebarRail({ className, ...props }: React.ComponentProps<'nav'>) {
  return (
    <nav
      data-slot="sidebar-rail"
      className={cn(
        'flex w-14 flex-col items-center gap-1.5 rounded-[22px] border border-[var(--sabana-border)] bg-[var(--sabana-surface)] p-2 shadow-xs',
        className
      )}
      {...props}
    />
  );
}

interface SidebarRailItemProps extends React.ComponentProps<'button'> {
  label: string;
  active?: boolean;
  dot?: boolean;
}

function SidebarRailItem({
  label,
  active,
  dot,
  className,
  children,
  ...props
}: SidebarRailItemProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          className={cn(
            'relative grid size-10 place-content-center rounded-[14px] text-muted-foreground transition-colors cursor-pointer [&_svg]:size-[18px] [&_svg]:stroke-[1.75]',
            active
              ? 'bg-[var(--sabana-surface-accent)] text-[var(--sabana-growth)] dark:text-[#C7CBB8] ring-1 ring-[var(--sabana-border-strong)]'
              : 'hover:bg-[var(--sabana-surface-muted)] hover:text-foreground',
            className
          )}
          {...props}
        >
          {children}
          {dot && (
            <span className="absolute right-2 top-2 size-2 rounded-full bg-[var(--sabana-amber)] ring-2 ring-[var(--sabana-surface)]" />
          )}
        </button>
      </TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}

function SidebarMeter({
  label,
  total,
  levels,
  className,
}: {
  label: string;
  total: number | string;
  levels: number[];
  className?: string;
}) {
  const max = Math.max(1, ...levels);
  return (
    <div
      data-slot="sidebar-meter"
      className={cn(
        'flex w-14 flex-col items-center gap-1.5 rounded-[22px] border border-[var(--sabana-border)] bg-[var(--sabana-surface)] px-2 py-3 text-center',
        className
      )}
      title={`${label}: ${total}`}
    >
      <span className="font-mono text-[9px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      <div className="flex h-16 w-full items-end justify-center gap-[1.5px] px-0.5">
        {levels.slice(-12).map((val, idx) => {
          const pct = Math.max(16, Math.round((val / max) * 100));
          const isRecent = idx >= levels.slice(-12).length - 3;
          return (
            <span
              key={idx}
              className={cn(
                'w-[2px] rounded-full',
                isRecent ? 'bg-[var(--sabana-growth)]' : 'bg-muted-foreground/35'
              )}
              style={{ height: `${pct}%` }}
            />
          );
        })}
      </div>
      <span className="font-mono text-[10px] font-semibold tabular-nums text-foreground">
        {total}
      </span>
    </div>
  );
}

function Sidebar({ className, ...props }: React.ComponentProps<'aside'>) {
  return (
    <aside
      data-slot="sidebar"
      className={cn(
        'flex w-[240px] shrink-0 flex-col gap-3 rounded-[24px] border border-[var(--sabana-border)] bg-[var(--sabana-surface)] p-3 text-foreground shadow-xs overflow-y-auto',
        className
      )}
      {...props}
    />
  );
}

function SidebarHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="sidebar-header"
      className={cn('flex items-center gap-2.5 px-1.5 pt-0.5', className)}
      {...props}
    />
  );
}

function SidebarSection({
  label,
  className,
  children,
  ...props
}: React.ComponentProps<'div'> & { label: string }) {
  return (
    <div data-slot="sidebar-section" className={cn('flex flex-col gap-0.5', className)} {...props}>
      <div className="px-2 pb-1 pt-1.5 text-[11px] font-medium text-muted-foreground">
        {label}
      </div>
      {children}
    </div>
  );
}

function SidebarCount({
  tone = 'default',
  className,
  ...props
}: React.ComponentProps<'span'> & { tone?: 'default' | 'highlight' }) {
  return (
    <span
      data-slot="sidebar-count"
      className={cn(
        'ml-auto inline-flex min-w-5 items-center justify-center rounded-md px-1.5 py-0.5 font-mono text-[10.5px] font-medium tabular-nums',
        tone === 'highlight'
          ? 'bg-[var(--sabana-amber-surface)] text-[var(--sabana-amber)]'
          : 'bg-muted/80 text-muted-foreground',
        className
      )}
      {...props}
    />
  );
}

interface SidebarItemProps extends React.ComponentProps<'button'> {
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  active?: boolean;
  size?: 'default' | 'sm';
}

function SidebarItem({
  icon,
  badge,
  active,
  size = 'default',
  className,
  children,
  ...props
}: SidebarItemProps) {
  return (
    <button
      type="button"
      data-slot="sidebar-item"
      className={cn(
        'flex w-full items-center gap-2 rounded-[10px] px-2.5 text-left font-medium transition-colors cursor-pointer [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:stroke-[1.75]',
        size === 'sm' ? 'h-7 text-[12px]' : 'h-8.5 text-[12.5px]',
        active
          ? 'bg-[var(--sabana-surface-accent)] text-[var(--sabana-growth)] dark:text-[#F5F6F2] ring-1 ring-[var(--sabana-border-strong)]'
          : 'text-muted-foreground hover:bg-[var(--sabana-surface-muted)] hover:text-foreground',
        className
      )}
      {...props}
    >
      {icon && <span className="flex items-center justify-center text-current">{icon}</span>}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {badge}
    </button>
  );
}

function SidebarFolder({
  icon,
  label,
  badge,
  defaultOpen = false,
  children,
}: {
  icon?: React.ReactNode;
  label: string;
  badge?: React.ReactNode;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(defaultOpen);
  return (
    <div data-slot="sidebar-folder" className="flex flex-col">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-8 w-full items-center gap-2 rounded-[10px] px-2.5 text-left text-[12.5px] font-medium text-muted-foreground hover:bg-[var(--sabana-surface-muted)] hover:text-foreground transition-colors cursor-pointer [&_svg]:size-3.5 [&_svg]:shrink-0"
      >
        {open ? <ChevronDown /> : <ChevronRight />}
        {icon}
        <span className="min-w-0 flex-1 truncate">{label}</span>
        {badge}
      </button>
      {open && <div className="ml-4 mt-0.5 flex flex-col gap-0.5 border-l border-[var(--sabana-border)] pl-2">{children}</div>}
    </div>
  );
}

function SidebarFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="sidebar-footer"
      className={cn('mt-auto flex flex-col gap-2 pt-2 border-t border-[var(--sabana-border)]', className)}
      {...props}
    />
  );
}

export {
  Sidebar,
  SidebarRail,
  SidebarRailItem,
  SidebarMeter,
  SidebarHeader,
  SidebarSection,
  SidebarFolder,
  SidebarItem,
  SidebarCount,
  SidebarFooter,
};
