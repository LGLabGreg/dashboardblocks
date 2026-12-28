// Override of registry/components/dashboardblocks/multi-select.tsx for UI SDK
// source-hash: 39f72c6d931f

'use client'

import { IconPlaceholder } from '@/registry/icons/icon-placeholder'
import { ComboboxChipRemove } from '@ui-sdk/react/combobox'
import { type ReactNode, useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from '@/components/ui/combobox'

interface MultiSelectOption<V extends string = string> {
  disabled?: boolean
  /** Drawn before the label, in the list and on its chip, such as a flag or an avatar. */
  icon?: ReactNode
  label: string
  value: V
}

interface MultiSelectProps<V extends string = string> {
  'aria-describedby'?: string
  'aria-invalid'?: boolean
  'aria-label'?: string
  'aria-labelledby'?: string
  className?: string
  disabled?: boolean
  id?: string
  /** Submits each picked value under this name, as a native multiple select does. */
  name?: string
  onValueChange?: (value: V[]) => void
  options: readonly MultiSelectOption<V>[]
  /** Shown while nothing is picked. */
  placeholder?: string
  /** The values picked, in the order they were picked. */
  value: readonly V[]
}

function MultiSelect<V extends string>({
  className,
  disabled,
  name,
  onValueChange,
  options,
  placeholder,
  value,
  ...props
}: MultiSelectProps<V>) {
  const anchor = useComboboxAnchor()
  const [query, setQuery] = useState('')
  const optionOf = (item: V) => options.find((option) => option.value === item)
  const picked = value.filter((item) => optionOf(item) !== undefined)

  return (
    <Combobox
      autoHighlight
      disabled={disabled}
      items={options.map(({ disabled, label, value }) => ({ disabled, label, value }))}
      multiple
      name={name}
      query={query}
      value={picked}
      onQueryChange={setQuery}
      onValueChange={onValueChange}
    >
      <ComboboxChips ref={anchor} className={className}>
        <ComboboxValue>
          {(items: V[]) =>
            items.map((item) => {
              const option = optionOf(item)
              return (
                <ComboboxChip
                  key={item}
                  className='[&_svg]:size-3.5'
                  showRemove={false}
                  value={item}
                >
                  {option?.icon}
                  {option?.label}
                  <ComboboxChipRemove
                    aria-label={`Remove ${option?.label}`}
                    className='-ml-1 opacity-50 hover:opacity-100'
                    render={<Button variant='ghost' size='icon-xs' />}
                  >
                    <IconPlaceholder
                      lucide='XIcon'
                      tabler='IconX'
                      hugeicons='Cancel01Icon'
                      phosphor='XIcon'
                      remixicon='RiCloseLine'
                      className='pointer-events-none'
                    />
                  </ComboboxChipRemove>
                </ComboboxChip>
              )
            })
          }
        </ComboboxValue>
        <ComboboxChipsInput
          {...props}
          placeholder={picked.length === 0 ? placeholder : undefined}
        />
      </ComboboxChips>
      <ComboboxContent
        anchor={anchor}
        className='cursor-default text-start font-normal whitespace-normal'
      >
        {/* shadcn shows it only inside content marked data-empty, and UI SDK marks this part instead. */}
        <ComboboxEmpty className='data-empty:flex'>
          Nothing matches “{query.trim()}”.
        </ComboboxEmpty>
        <ComboboxList>
          {(item: MultiSelectOption<V>) => (
            <ComboboxItem
              key={item.value}
              disabled={item.disabled}
              label={item.label}
              value={item.value}
            >
              {optionOf(item.value)?.icon}
              {item.label}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

export { MultiSelect }
export type { MultiSelectOption, MultiSelectProps }
