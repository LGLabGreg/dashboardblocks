'use client'

import { createContext, useContext } from 'react'
import type { ComponentProps } from 'react'

import { cn } from '@/lib/utils'

type FilterControlSize = 'default' | 'sm'

const FilterControlSizeContext = createContext<FilterControlSize>('sm')

/** The size a filter button takes: `default` inside a `FilterBar`, to match its search field, `sm` anywhere else. */
function useFilterControlSize() {
  return useContext(FilterControlSizeContext)
}

function FilterBar({ className, ...props }: ComponentProps<'div'>) {
  return (
    <FilterControlSizeContext.Provider value='default'>
      <div
        data-slot='filter-bar'
        className={cn('flex flex-wrap items-center gap-2', className)}
        {...props}
      />
    </FilterControlSizeContext.Provider>
  )
}

export { FilterBar, useFilterControlSize }
export type { FilterControlSize }
