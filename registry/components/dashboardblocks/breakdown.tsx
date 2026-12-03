'use client'

import { AnimatedNumber } from '@/registry/components/dashboardblocks/animated-number'
import { useBlockState } from '@/registry/components/dashboardblocks/block-state'
import {
  ChartPanelKey,
  ChartPanelLegend,
} from '@/registry/components/dashboardblocks/chart-panel'
import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeader,
  DataTableRow,
  DataTableRowHead,
} from '@/registry/components/dashboardblocks/table'
import { useReveal } from '@/registry/hooks/use-reveal'
import { formatNumber, formatPercent } from '@/registry/lib/dashboardblocks/format'
import { type PointerEvent, useRef } from 'react'

import { cn } from '@/lib/utils'

interface BreakdownSegment {
  color: string
  label: string
  value: number
}

const BREAKDOWN_OTHER_COLOR =
  'color-mix(in oklab, var(--color-muted-foreground) 35%, transparent)'

function getTotal(segments: BreakdownSegment[]) {
  return segments.reduce((sum, segment) => sum + Math.max(0, segment.value), 0)
}

function formatShare(value: number, total: number, fractionDigits = 0) {
  return formatPercent(total > 0 ? value / total : 0, {
    maximumFractionDigits: fractionDigits,
    minimumFractionDigits: fractionDigits,
  })
}

interface BreakdownBarProps {
  animated?: boolean
  className?: string
  /** Fades every segment but this one. */
  highlightIndex?: number | null
  /** Called with the segment under the pointer and its element, and with `null` once the pointer leaves the bar. */
  onActiveChange?: (index: number | null, segment: HTMLElement | null) => void
  segments: BreakdownSegment[]
  /** Writes each segment's share under it, leaving out a share its segment is too narrow to hold. */
  shares?: boolean
}

function BreakdownBar({
  animated = true,
  className,
  highlightIndex = null,
  onActiveChange,
  segments,
  shares = false,
}: BreakdownBarProps) {
  const { ref, revealed } = useReveal<HTMLDivElement>(animated)
  const state = useBlockState()
  const total = getTotal(segments)
  const hovered = useRef<number | null>(null)

  const hover = (index: number | null, segment: HTMLElement | null) => {
    if (hovered.current === index && (index === null || highlightIndex !== null)) return
    hovered.current = index
    onActiveChange?.(index, segment)
  }

  const fade = (index: number) =>
    highlightIndex !== null && highlightIndex !== index && 'opacity-30'
  const grow =
    'min-w-0 basis-0 transition-[flex-grow,opacity] [transition-duration:1000ms,200ms] ease-[cubic-bezier(0.33,1,0.68,1)] motion-reduce:transition-none'
  const shareOf = (segment: BreakdownSegment) =>
    total > 0 ? Math.max(0, segment.value) / total : 0

  const strip = (
    <div
      ref={ref}
      aria-hidden
      className={cn(
        'flex h-3 w-full gap-0.5 overflow-hidden rounded-full',
        state && 'bg-muted',
        state === 'loading' && 'animate-pulse motion-reduce:animate-none',
        className,
      )}
    >
      {!state &&
        segments.map((segment, index) => {
          return (
            <div
              key={segment.label}
              data-breakdown-segment
              className={cn('h-full', grow, fade(index))}
              style={{
                backgroundColor: segment.color,
                flexGrow: revealed ? shareOf(segment) : 0,
              }}
            />
          )
        })}
    </div>
  )

  const bar =
    shares && state !== 'empty' && state !== 'error' ? (
      <div>
        {strip}
        <div aria-hidden className='mt-2 flex h-4 gap-0.5'>
          {!state &&
            segments.map((segment, index) => {
              const share = shareOf(segment)
              return (
                <span
                  key={segment.label}
                  className={cn(
                    'text-muted-foreground flex h-4 flex-wrap overflow-hidden text-xs tabular-nums',
                    grow,
                    fade(index),
                  )}
                  style={{ flexGrow: revealed ? share : 0 }}
                >
                  <span className='h-4' />
                  <AnimatedNumber
                    className='whitespace-nowrap'
                    duration={1000}
                    formatter={(value) =>
                      formatPercent(value, { maximumFractionDigits: 0 })
                    }
                    value={share}
                  />
                </span>
              )
            })}
        </div>
      </div>
    ) : (
      strip
    )

  if (!onActiveChange) return bar

  const find = (event: PointerEvent<HTMLDivElement>) => {
    const marks = Array.from(
      ref.current?.querySelectorAll<HTMLElement>('[data-breakdown-segment]') ?? [],
    )
    const index = marks.findIndex((mark, at) => {
      const next = marks[at + 1]?.getBoundingClientRect().left
      const box = mark.getBoundingClientRect()
      return (
        segments[at].value > 0 &&
        event.clientX >= box.left &&
        event.clientX < (next ?? box.right + 1)
      )
    })
    hover(index === -1 ? null : index, index === -1 ? null : marks[index])
  }

  return (
    <div
      className='-my-2 py-2'
      onPointerDown={state ? undefined : find}
      onPointerLeave={state ? undefined : () => hover(null, null)}
      onPointerMove={state ? undefined : find}
    >
      {bar}
    </div>
  )
}

interface BreakdownKeyProps {
  className?: string
  color: string
}

function BreakdownKey({ className, color }: BreakdownKeyProps) {
  return <ChartPanelKey className={className} color={color} />
}

interface BreakdownLegendProps {
  className?: string
  items: Pick<BreakdownSegment, 'color' | 'label'>[]
}

function BreakdownLegend({ className, items }: BreakdownLegendProps) {
  return <ChartPanelLegend className={className} items={items} />
}

interface BreakdownTableProps {
  caption: string
  /** @default formatNumber */
  format?: (value: number) => string
  highlightIndex?: number | null
  /** Names the columns for screen readers. @default ['Category', 'Value', 'Share'] */
  labels?: [string, string, string]
  segments: BreakdownSegment[]
}

function BreakdownTable({
  caption,
  format = (value) => formatNumber(value),
  highlightIndex = null,
  labels = ['Category', 'Value', 'Share'],
  segments,
}: BreakdownTableProps) {
  const total = getTotal(segments)

  return (
    <DataTable density='compact' caption={caption}>
      <DataTableHeader className='sr-only'>
        <DataTableRow>
          <DataTableHead>{labels[0]}</DataTableHead>
          <DataTableHead align='end'>{labels[1]}</DataTableHead>
          <DataTableHead align='end'>{labels[2]}</DataTableHead>
        </DataTableRow>
      </DataTableHeader>
      <DataTableBody>
        {segments.map((segment, index) => (
          <DataTableRow key={segment.label} highlighted={highlightIndex === index}>
            <DataTableRowHead>
              <span className='flex items-center gap-2'>
                <BreakdownKey color={segment.color} />
                {segment.label}
              </span>
            </DataTableRowHead>
            <DataTableCell align='end'>{format(segment.value)}</DataTableCell>
            <DataTableCell align='end' className='text-muted-foreground w-16'>
              {formatShare(segment.value, total)}
            </DataTableCell>
          </DataTableRow>
        ))}
      </DataTableBody>
    </DataTable>
  )
}

export {
  BREAKDOWN_OTHER_COLOR,
  BreakdownBar,
  BreakdownKey,
  BreakdownLegend,
  BreakdownTable,
  formatShare,
  getTotal,
}

export type { BreakdownBarProps, BreakdownSegment, BreakdownTableProps }
