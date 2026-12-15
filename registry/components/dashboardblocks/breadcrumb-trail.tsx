'use client'

import { IconPlaceholder } from '@/registry/icons/icon-placeholder'

import { cn } from '@/lib/utils'

interface BreadcrumbTrailItem {
  id: string
  label: string
}

interface BreadcrumbTrailProps {
  className?: string
  /** From the top down; the last item is where the person is now. */
  items: BreadcrumbTrailItem[]
  /** The trail's accessible name, such as `Folder path`. */
  label: string
  onNavigate: (id: string) => void
}

function BreadcrumbTrail({ className, items, label, onNavigate }: BreadcrumbTrailProps) {
  return (
    <nav
      aria-label={label}
      data-slot='breadcrumb-trail'
      className={cn('min-w-0', className)}
    >
      <ol className='text-muted-foreground flex flex-wrap items-center gap-1 text-sm'>
        {items.map((item, index) => {
          const current = index === items.length - 1
          return (
            <li key={item.id} className='flex min-w-0 items-center gap-1'>
              {current ? (
                <span
                  aria-current='page'
                  className='text-foreground truncate px-1 font-medium'
                >
                  {item.label}
                </span>
              ) : (
                <>
                  <button
                    type='button'
                    onClick={() => onNavigate(item.id)}
                    className='hover:text-foreground focus-visible:ring-ring/50 truncate rounded-sm px-1 transition-colors outline-none focus-visible:ring-3'
                  >
                    {item.label}
                  </button>
                  <IconPlaceholder
                    lucide='ChevronRightIcon'
                    tabler='IconChevronRight'
                    hugeicons='ArrowRight01Icon'
                    phosphor='CaretRightIcon'
                    remixicon='RiArrowRightSLine'
                    aria-hidden
                    className='size-3.5 shrink-0'
                  />
                </>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

export { BreadcrumbTrail }
export type { BreadcrumbTrailItem, BreadcrumbTrailProps }
