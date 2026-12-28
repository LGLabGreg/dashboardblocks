// Override of registry/components/dashboardblocks/option-select.tsx for UI SDK
// source-hash: 623b10f4f478

'use client'

import type { KeyboardEvent, ReactNode, Ref } from 'react'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import { cn } from '@/lib/utils'

interface SelectOption<V extends string = string> {
  /** Shown muted after the label, in the menu only, such as how long an end time makes a meeting. */
  detail?: string
  disabled?: boolean
  /** Shown before the label, in the menu and once picked, such as a country's flag. */
  icon?: ReactNode
  label: string
  value: V
}

interface OptionSelectProps<V extends string = string> {
  'aria-describedby'?: string
  'aria-invalid'?: boolean
  'aria-label'?: string
  className?: string
  defaultOpen?: boolean
  disabled?: boolean
  id?: string
  name?: string
  onKeyDown?: (event: KeyboardEvent<HTMLButtonElement>) => void
  onOpenChange?: (open: boolean) => void
  onValueChange?: (value: V) => void
  options: readonly SelectOption<V>[]
  /** Shown while `value` is `null`. */
  placeholder?: string
  ref?: Ref<HTMLButtonElement>
  size?: 'default' | 'sm'
  value: V | null
  [data: `data-${string}`]: string | undefined
}

function OptionLabel({ option }: { option: SelectOption }) {
  if (!option.icon && !option.detail) return option.label
  return (
    <span className='flex min-w-0 items-center gap-2'>
      {option.icon}
      <span className='truncate'>{option.label}</span>
      {option.detail && (
        <span className='text-muted-foreground shrink-0'>{option.detail}</span>
      )}
    </span>
  )
}

function PickedLabel({ option }: { option: SelectOption }) {
  return <OptionLabel option={{ ...option, detail: undefined }} />
}

function OptionSelect<V extends string>({
  defaultOpen,
  disabled,
  name,
  onOpenChange,
  onValueChange,
  options,
  placeholder,
  value,
  ...props
}: OptionSelectProps<V>) {
  const picked = options.find((option) => option.value === value)
  return (
    <Select
      defaultOpen={defaultOpen}
      disabled={disabled}
      items={options.map(({ disabled, label, value }) => ({ disabled, label, value }))}
      name={name}
      placeholder={placeholder}
      value={value}
      onOpenChange={(open) => onOpenChange?.(open)}
      onValueChange={(next) => {
        if (next !== null) onValueChange?.(next)
      }}
    >
      <SelectTrigger {...props}>
        <SelectValue>
          {picked?.icon || picked?.detail
            ? () => <PickedLabel option={picked} />
            : undefined}
        </SelectValue>
      </SelectTrigger>
      <SelectContent
        className={cn(
          'cursor-default text-start font-normal whitespace-normal',
          options.some((option) => option.detail) && 'min-w-52',
        )}
      >
        {options.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value}
            disabled={option.disabled}
            label={option.label}
          >
            <OptionLabel option={option} />
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export { OptionSelect }
export type { OptionSelectProps, SelectOption }
