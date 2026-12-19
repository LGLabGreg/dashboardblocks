'use client'

import { IconPlaceholder } from '@/registry/icons/icon-placeholder'
import { useEffect, useId, useRef, useState } from 'react'

import { cn } from '@/lib/utils'

interface ChipInputProps {
  'aria-describedby'?: string
  'aria-invalid'?: boolean
  className?: string
  id?: string
  /** Names the field: `Add a colour`. */
  label: string
  /** Called with a new value, trimmed, once Enter or a comma is typed. A value already in the list, in any case, isn't passed on. */
  onAdd: (value: string) => void
  /** Called when a chip's cross is pressed, or Backspace is typed in the empty field. The value stays until `values` drops it, so a removal can ask first. */
  onRemove: (value: string) => void
  /** @default 'Add a value' */
  placeholder?: string
  values: readonly string[]
}

/** Values as removable chips, in a box that takes the next one. */
function ChipInput({
  'aria-describedby': describedBy,
  'aria-invalid': invalid,
  className,
  id,
  label,
  onAdd,
  onRemove,
  placeholder = 'Add a value',
  values,
}: ChipInputProps) {
  const [text, setText] = useState('')
  const [repeat, setRepeat] = useState<string>()
  const repeatId = useId()
  const box = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const removing = useRef<{ index: number; value: string } | null>(null)

  useEffect(() => {
    const asked = removing.current
    if (!asked || values.includes(asked.value)) return
    removing.current = null
    const buttons = box.current?.querySelectorAll<HTMLButtonElement>('button')
    const next = buttons?.[Math.min(asked.index, (buttons?.length ?? 0) - 1)]
    ;(next ?? field.current)?.focus()
  }, [values])

  const add = (typed = text) => {
    const value = typed.trim()
    if (!value) return
    const known = values.find((item) => item.toLowerCase() === value.toLowerCase())
    if (known) {
      setRepeat(known)
      return
    }
    onAdd(value)
    setText('')
  }

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <div
        ref={box}
        data-slot='chip-input'
        className='border-input focus-within:border-ring focus-within:ring-ring/50 has-aria-invalid:border-destructive has-aria-invalid:ring-destructive/20 dark:bg-input/30 flex min-h-9 flex-wrap items-center gap-1 rounded-md border px-1 py-0.5 transition-[color,box-shadow] focus-within:ring-3'
      >
        {values.map((value, index) => (
          <span
            key={value}
            className='bg-muted motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 inline-flex h-7 max-w-full items-center gap-1 rounded-md ps-2 pe-0.5 text-sm duration-200'
          >
            <span className='truncate'>{value}</span>
            <button
              type='button'
              aria-label={`Remove ${value}`}
              onClick={() => {
                removing.current = { index, value }
                onRemove(value)
              }}
              className='text-muted-foreground hover:text-foreground hover:bg-foreground/10 focus-visible:ring-ring/50 flex size-6 shrink-0 items-center justify-center rounded-sm outline-none focus-visible:ring-3 [&_svg]:size-3'
            >
              <IconPlaceholder
                lucide='XIcon'
                tabler='IconX'
                hugeicons='Cancel01Icon'
                phosphor='XIcon'
                remixicon='RiCloseLine'
              />
            </button>
          </span>
        ))}
        <input
          ref={field}
          id={id}
          aria-describedby={
            [describedBy, repeat ? repeatId : undefined].filter(Boolean).join(' ') ||
            undefined
          }
          aria-invalid={invalid || undefined}
          aria-label={label}
          enterKeyHint='done'
          placeholder={placeholder}
          value={text}
          onBlur={() => add()}
          onChange={(event) => {
            const next = event.target.value
            setRepeat(undefined)
            if (next.endsWith(',')) {
              setText(next.slice(0, -1))
              add(next.slice(0, -1))
              return
            }
            setText(next)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ',') {
              event.preventDefault()
              add()
            }
            if (event.key === 'Backspace' && text === '' && values.length > 0)
              onRemove(values[values.length - 1])
          }}
          className='placeholder:text-muted-foreground h-6 min-w-24 flex-1 bg-transparent px-1 text-base outline-none md:text-sm'
        />
      </div>
      {repeat && (
        <p id={repeatId} className='text-muted-foreground text-xs'>
          {repeat} is already there.
        </p>
      )}
    </div>
  )
}

export { ChipInput }
export type { ChipInputProps }
