'use client'

import { useBlockState } from '@/registry/components/dashboardblocks/block-state'
import {
  chartHatchFill,
  ChartPlaceholder,
  type ChartValueFormatter,
} from '@/registry/components/dashboardblocks/chart'
import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeader,
  DataTableRow,
  DataTableRowHead,
} from '@/registry/components/dashboardblocks/table'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

type ChartPanelKeyShape = 'dashed' | 'hatched' | 'line' | 'outline' | 'rect'

interface ChartPanelKeyProps {
  className?: string
  color: string
  shape?: ChartPanelKeyShape
}

function ChartPanelKey({ className, color, shape = 'rect' }: ChartPanelKeyProps) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-block shrink-0',
        shape === 'dashed'
          ? 'h-0.5 w-4'
          : shape === 'line'
            ? 'h-0.5 w-3 rounded-full'
            : shape === 'outline'
              ? 'size-2.5 rounded-[3px] border border-dashed'
              : 'size-2.5 rounded-[3px]',
        className,
      )}
      style={
        shape === 'dashed'
          ? {
              backgroundImage: `repeating-linear-gradient(to right, ${color} 0 3px, transparent 3px 5px)`,
            }
          : shape === 'outline'
            ? { borderColor: color }
            : shape === 'hatched'
              ? { backgroundImage: chartHatchFill(color) }
              : { backgroundColor: color }
      }
    />
  )
}

interface ChartPanelLegendItem {
  color: string
  label: string
  shape?: ChartPanelKeyShape
}

interface ChartPanelLegendProps {
  className?: string
  items: ChartPanelLegendItem[]
}

function ChartPanelLegend({ className, items }: ChartPanelLegendProps) {
  const state = useBlockState()
  if (state === 'empty' || state === 'error') return null

  return (
    <ul
      className={cn(
        'text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 text-xs',
        className,
      )}
    >
      {items.map((item) => (
        <li key={item.label} className='flex items-center gap-1.5'>
          <ChartPanelKey color={item.color} shape={item.shape} />
          {item.label}
        </li>
      ))}
    </ul>
  )
}

interface ChartPanelTableColumn {
  format?: ChartValueFormatter
  key: string
  label: string
}

interface ChartPanelTableProps<T extends object> {
  caption: string
  columns: ChartPanelTableColumn[]
  rows: T[]
}

function ChartPanelTable<T extends object>({
  caption,
  columns,
  rows,
}: ChartPanelTableProps<T>) {
  const state = useBlockState()
  if (state) return null

  return (
    <div className='sr-only'>
      <DataTable caption={caption} scroll={false}>
        <DataTableHeader>
          <DataTableRow>
            {columns.map((column) => (
              <DataTableHead key={column.key}>{column.label}</DataTableHead>
            ))}
          </DataTableRow>
        </DataTableHeader>
        <DataTableBody>
          {rows.map((row, rowIndex) => (
            <DataTableRow key={rowIndex}>
              {columns.map((column, columnIndex) => {
                const value = (row as Record<string, unknown>)[column.key]
                const content =
                  typeof value === 'number'
                    ? (column.format?.(value) ?? String(value))
                    : typeof value === 'string'
                      ? value
                      : '—'
                return columnIndex === 0 ? (
                  <DataTableRowHead key={column.key}>{content}</DataTableRowHead>
                ) : (
                  <DataTableCell key={column.key}>{content}</DataTableCell>
                )
              })}
            </DataTableRow>
          ))}
        </DataTableBody>
      </DataTable>
    </div>
  )
}

interface ChartPanelFigureProps {
  children: ReactNode
  className?: string
}

function ChartPanelFigure({ children, className }: ChartPanelFigureProps) {
  const state = useBlockState()

  return (
    <div
      className={cn('w-full tabular-nums [&_.recharts-tooltip-wrapper]:z-10', className)}
    >
      {state ? <ChartPlaceholder className='min-h-[inherit]' height='100%' /> : children}
    </div>
  )
}

export { ChartPanelFigure, ChartPanelKey, ChartPanelLegend, ChartPanelTable }

export type { ChartPanelKeyShape, ChartPanelLegendItem, ChartPanelTableColumn }
