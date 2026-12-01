'use client'

import { useBlockState } from '@/registry/components/dashboardblocks/block-state'
import {
  ChartTooltipFrame,
  ChartTooltipItem,
  type ChartValueFormatter,
  chartReferenceColor,
  chartReferenceProps,
  chartHatchFill,
} from '@/registry/components/dashboardblocks/chart'
import {
  StatusLabel,
  type StatusLabelProps,
  type StatusTone,
} from '@/registry/components/dashboardblocks/status-label'
import { useReveal } from '@/registry/hooks/use-reveal'
import { formatNumber } from '@/registry/lib/dashboardblocks/format'
import type { TooltipContentProps } from 'recharts'
import type { NameType, ValueType } from 'recharts/types/component/DefaultTooltipContent'

import { cn } from '@/lib/utils'

type ConfidenceLevel = 0.8 | 0.9 | 0.95

const zScores: Record<ConfidenceLevel, number> = { 0.8: 1.2816, 0.9: 1.6449, 0.95: 1.96 }

interface LinearFit {
  intercept: number
  meanX: number
  n: number
  residualSd: number
  slope: number
  sxx: number
}

function fitLinear(values: number[]): LinearFit {
  const n = values.length
  const meanX = (n - 1) / 2
  const meanY = n > 0 ? values.reduce((sum, value) => sum + value, 0) / n : 0
  let sxx = 0
  let sxy = 0
  values.forEach((value, x) => {
    sxx += (x - meanX) ** 2
    sxy += (x - meanX) * (value - meanY)
  })
  const slope = sxx > 0 ? sxy / sxx : 0
  const intercept = meanY - slope * meanX
  const squaredError = values.reduce(
    (sum, value, x) => sum + (value - (intercept + slope * x)) ** 2,
    0,
  )
  const residualSd = n > 2 ? Math.sqrt(squaredError / (n - 2)) : 0
  return { intercept, meanX, n, residualSd, slope, sxx }
}

interface Prediction {
  high: number
  low: number
  value: number
}

function predictLinear(fit: LinearFit, x: number, level: ConfidenceLevel = 0.8) {
  const value = fit.intercept + fit.slope * x
  const leverage = fit.sxx > 0 ? (x - fit.meanX) ** 2 / fit.sxx : 0
  const margin =
    fit.n > 0 ? zScores[level] * fit.residualSd * Math.sqrt(1 + 1 / fit.n + leverage) : 0
  return { high: value + margin, low: value - margin, value } satisfies Prediction
}

interface ForecastRow {
  actual: number | null
  /** Low and high together, for a Recharts range area. */
  band: [number, number] | null
  forecast: number | null
  high: number | null
  low: number | null
}

function buildForecast(values: number[], horizon: number, level: ConfidenceLevel = 0.8) {
  const fit = fitLinear(values)
  const last = values.length - 1
  const rows: ForecastRow[] = values.map((value, index) =>
    index === last
      ? { actual: value, band: [value, value], forecast: value, high: value, low: value }
      : { actual: value, band: null, forecast: null, high: null, low: null },
  )
  for (let step = 1; step <= horizon; step++) {
    const { high, low, value } = predictLinear(fit, last + step, level)
    rows.push({ actual: null, band: [low, high], forecast: value, high, low })
  }
  return { fit, rows }
}

interface TargetForecast {
  /** Steps after the last actual when the interval first reaches the target. */
  earliest: number | null
  /** Steps after the last actual when the fitted line reaches the target. */
  expected: number | null
  /** Steps after the last actual when the whole interval has reached the target. */
  latest: number | null
  reached: boolean
}

interface SolveForTargetOptions {
  /** @default 'up' */
  direction?: 'up' | 'down'
  /** @default 0.8 */
  level?: ConfidenceLevel
  /** How far ahead to look for the interval, in steps. */
  maxSteps?: number
  /** The precision of `earliest` and `latest`, in steps. */
  resolution?: number
}

function solveForTarget(
  values: number[],
  target: number,
  {
    direction = 'up',
    level = 0.8,
    maxSteps = 104,
    resolution = 0.1,
  }: SolveForTargetOptions = {},
): TargetForecast {
  const current = values[values.length - 1] ?? 0
  const reaches = (value: number) =>
    direction === 'up' ? value >= target : value <= target
  if (reaches(current)) return { earliest: 0, expected: 0, latest: 0, reached: true }

  const fit = fitLinear(values)
  const last = values.length - 1
  const heading = direction === 'up' ? fit.slope > 0 : fit.slope < 0
  const expected = heading
    ? Math.max(0, (target - fit.intercept) / fit.slope - last)
    : null

  let earliest: number | null = null
  let latest: number | null = null
  for (let index = 1; index * resolution <= maxSteps; index++) {
    const step = index * resolution
    const { high, low } = predictLinear(fit, last + step, level)
    if (earliest === null && reaches(direction === 'up' ? high : low)) earliest = step
    if (reaches(direction === 'up' ? low : high)) {
      latest = step
      break
    }
  }
  return { earliest, expected, latest, reached: false }
}

interface RunRate {
  projected: number
  rate: number
  remaining: number
  required: number | null
}

interface RunRateInput {
  current: number
  elapsed: number
  target?: number
  total: number
}

function getRunRate({ current, elapsed, target, total }: RunRateInput): RunRate {
  const rate = elapsed > 0 ? current / elapsed : 0
  const remaining = Math.max(0, total - elapsed)
  return {
    projected: current + rate * remaining,
    rate,
    remaining,
    required:
      target !== undefined && remaining > 0
        ? Math.max(0, (target - current) / remaining)
        : null,
  }
}

function projectGrowth(start: number, rate: number, steps: number) {
  return Array.from({ length: steps }, (_, index) => start * (1 + rate) ** (index + 1))
}

function getForecastAxis(values: (number | null)[], tickCount = 5) {
  const numbers = values.filter((value): value is number => value !== null)
  const min = numbers.length > 0 ? Math.min(...numbers) : 0
  const max = numbers.length > 0 ? Math.max(...numbers) : 1
  const rough = Math.max(max - min, Math.abs(max) / 10, 1) / (tickCount - 1)
  const magnitude = 10 ** Math.floor(Math.log10(rough))
  const step =
    ([1, 2, 2.5, 5, 10].find((multiple) => multiple * magnitude >= rough) ?? 10) *
    magnitude
  const low = Math.floor(min / step) * step
  const count = Math.max(1, Math.ceil((max - low) / step))
  const ticks = Array.from({ length: count + 1 }, (_, index) => low + index * step)
  return { domain: [low, ticks[count]] as [number, number], ticks }
}

type ForecastStatus = 'reached' | 'on-track' | 'at-risk' | 'off-track'

function getDeadlineStatus(forecast: TargetForecast, deadline: number): ForecastStatus {
  if (forecast.reached) return 'reached'
  if (forecast.latest !== null && forecast.latest <= deadline) return 'on-track'
  if (forecast.expected !== null && forecast.expected <= deadline) return 'at-risk'
  return 'off-track'
}

function getProjectionStatus(projected: number, target: number, tolerance = 0.05) {
  const status: ForecastStatus =
    projected >= target
      ? 'on-track'
      : projected >= target * (1 - tolerance)
        ? 'at-risk'
        : 'off-track'
  return status
}

const forecastStatusConfig: Record<ForecastStatus, { label: string; tone: StatusTone }> =
  {
    'at-risk': { label: 'At risk', tone: 'warning' },
    'off-track': { label: 'Off track', tone: 'bad' },
    'on-track': { label: 'On track', tone: 'good' },
    reached: { label: 'Target reached', tone: 'good' },
  }

function ForecastStatusLabel({
  className,
  label,
  status,
  variant,
}: {
  className?: string
  label?: string
  status: ForecastStatus
  variant?: StatusLabelProps['variant']
}) {
  const state = useBlockState()
  if (state) return null
  const config = forecastStatusConfig[status]
  return (
    <StatusLabel className={className} tone={config.tone} variant={variant}>
      {label ?? config.label}
    </StatusLabel>
  )
}

const forecastColors = {
  actual: 'var(--color-chart-2)',
  band: 'color-mix(in oklab, var(--color-chart-2) 20%, transparent)',
  forecast: 'var(--color-chart-2)',
  marker: 'var(--color-foreground)',
  target: chartReferenceColor,
} as const

const forecastDash = {
  forecast: '5 4',
  target: chartReferenceProps.strokeDasharray,
} as const

type ForecastKeyShape =
  | 'line'
  | 'dashed'
  | 'dotted'
  | 'band'
  | 'marker'
  | 'dot'
  | 'bar'
  | 'striped'

function ForecastKey({
  className,
  color,
  shape,
}: {
  className?: string
  color?: string
  shape: ForecastKeyShape
}) {
  if (shape === 'bar' || shape === 'striped') {
    const fill = color ?? forecastColors.actual
    return (
      <span
        aria-hidden
        className={cn('inline-block size-2.5 shrink-0 rounded-[3px]', className)}
        style={
          shape === 'bar'
            ? { backgroundColor: fill }
            : { backgroundImage: chartHatchFill(fill) }
        }
      />
    )
  }
  const stroke =
    color ??
    (shape === 'dotted'
      ? forecastColors.target
      : shape === 'marker'
        ? forecastColors.marker
        : forecastColors.actual)
  return (
    <svg
      aria-hidden
      width='16'
      height='10'
      className={cn('shrink-0 overflow-visible', className)}
    >
      {shape === 'band' ? (
        <rect width='16' height='10' rx='2' fill={color ?? forecastColors.band} />
      ) : shape === 'dot' ? (
        <circle cx='8' cy='5' r='4' fill={stroke} />
      ) : shape === 'marker' ? (
        <line x1='8' y1='0' x2='8' y2='10' stroke={stroke} strokeWidth='1.5' />
      ) : (
        <line
          x1='0'
          y1='5'
          x2='16'
          y2='5'
          stroke={stroke}
          strokeDasharray={
            shape === 'dashed'
              ? forecastDash.forecast
              : shape === 'dotted'
                ? forecastDash.target
                : undefined
          }
          strokeWidth='2'
        />
      )}
    </svg>
  )
}

interface ForecastLegendItem {
  color?: string
  label: string
  shape: ForecastKeyShape
}

function ForecastLegend({
  className,
  items,
}: {
  className?: string
  items: ForecastLegendItem[]
}) {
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
          <ForecastKey color={item.color} shape={item.shape} />
          {item.label}
        </li>
      ))}
    </ul>
  )
}

const rangeKeyColor = 'color-mix(in oklab, var(--color-chart-2) 40%, transparent)'

type ForecastTooltipProps = Partial<
  Pick<TooltipContentProps<ValueType, NameType>, 'active' | 'label' | 'payload'>
> & {
  formatLabel?: (label: string) => string
  /** @default 0.8 */
  level?: ConfidenceLevel
  valueFormatter?: ChartValueFormatter
}

function ForecastTooltip({
  active,
  formatLabel,
  label,
  level = 0.8,
  payload,
  valueFormatter = formatNumber,
}: ForecastTooltipProps) {
  const row = payload?.[0]?.payload as ForecastRow | undefined
  if (!active || !row) return null
  const percent = `${level * 100}%`
  const heading = label !== undefined && label !== '' ? String(label) : undefined
  return (
    <ChartTooltipFrame>
      {heading && (
        <span className='font-medium'>
          {formatLabel ? formatLabel(heading) : heading}
        </span>
      )}
      {row.actual !== null ? (
        <ChartTooltipItem
          color={forecastColors.actual}
          value={valueFormatter(row.actual)}
        />
      ) : (
        <>
          <ChartTooltipItem
            color={forecastColors.forecast}
            name='Forecast'
            value={valueFormatter(row.forecast ?? 0)}
          />
          <ChartTooltipItem
            color={rangeKeyColor}
            name={`High (${percent})`}
            value={valueFormatter(row.high ?? 0)}
          />
          <ChartTooltipItem
            color={rangeKeyColor}
            name={`Low (${percent})`}
            value={valueFormatter(row.low ?? 0)}
          />
        </>
      )}
    </ChartTooltipFrame>
  )
}

interface ProjectionBarProps {
  animated?: boolean
  className?: string
  /** @default 'var(--color-chart-2)' */
  color?: string
  current: number
  max?: number
  projected: number
  target?: number
}

function ProjectionBar({
  animated = true,
  className,
  color = forecastColors.actual,
  current,
  max,
  projected,
  target,
}: ProjectionBarProps) {
  const { ref, revealed } = useReveal(animated)
  const state = useBlockState()

  if (state) {
    return (
      <div
        aria-hidden
        className={cn(
          'bg-muted h-3 w-full rounded-full',
          state === 'loading' && 'animate-pulse motion-reduce:animate-none',
          className,
        )}
      />
    )
  }

  const scale = max ?? Math.max(current, projected, target ?? 0)
  const share = (value: number) =>
    scale > 0 ? Math.min(1, Math.max(0, value / scale)) * 100 : 0
  const actualWidth = share(current)
  const projectedWidth = Math.max(0, share(projected) - actualWidth)

  return (
    <div ref={ref} aria-hidden className={cn('relative h-3 w-full', className)}>
      <div className='bg-muted flex h-full w-full overflow-hidden rounded-full'>
        <div
          className='h-full transition-[width] duration-1000 ease-[cubic-bezier(0.33,1,0.68,1)] motion-reduce:transition-none'
          style={{ backgroundColor: color, width: `${revealed ? actualWidth : 0}%` }}
        />
        <div
          className='h-full transition-[width] delay-300 duration-700 ease-[cubic-bezier(0.33,1,0.68,1)] motion-reduce:transition-none motion-reduce:delay-0'
          style={{
            backgroundImage: chartHatchFill(color),
            width: `${revealed ? projectedWidth : 0}%`,
          }}
        />
      </div>
      {target !== undefined && (
        <span
          className='bg-foreground ring-background absolute top-1/2 h-[calc(100%+8px)] w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2'
          style={{ left: `${share(target)}%` }}
        />
      )}
    </div>
  )
}

/** A recharts `Line`'s `label` that writes `text` beside the line's last point, at `lastIndex`. `strong` for the line the chart is about. */
function forecastEndLabel(text: string, lastIndex: number, strong = false) {
  return function ForecastEndLabel({
    index,
    x,
    y,
  }: {
    index?: number
    x?: number | string
    y?: number | string
  }) {
    return index === lastIndex ? (
      <text
        x={Number(x) + (strong ? 8 : 6)}
        y={Number(y)}
        dominantBaseline='middle'
        fill={strong ? 'var(--color-foreground)' : 'var(--color-muted-foreground)'}
        fontSize={11}
        fontWeight={strong ? 500 : undefined}
      >
        {text}
      </text>
    ) : null
  }
}

export {
  ForecastStatusLabel,
  ForecastKey,
  ForecastLegend,
  ForecastTooltip,
  ProjectionBar,
  buildForecast,
  fitLinear,
  forecastColors,
  forecastDash,
  forecastEndLabel,
  forecastStatusConfig,
  getDeadlineStatus,
  getForecastAxis,
  getProjectionStatus,
  getRunRate,
  predictLinear,
  projectGrowth,
  solveForTarget,
  zScores,
}

export type {
  ConfidenceLevel,
  ForecastKeyShape,
  ForecastLegendItem,
  ForecastRow,
  ForecastStatus,
  ForecastTooltipProps,
  LinearFit,
  Prediction,
  ProjectionBarProps,
  RunRate,
  RunRateInput,
  SolveForTargetOptions,
  TargetForecast,
}
