'use client'

import { Skeleton } from '@/registry/components/dashboardblocks/block-state'

/** The one look of every board of cards in columns, so boards in an app match. */
const boardLook = {
  card: 'group/board-card bg-background relative flex flex-col rounded-xl border p-3 text-sm',
  /** On a Move button: it shows on hover, on focus and while its menu is open, and always on touch. */
  cardMenu:
    'opacity-0 transition-opacity group-hover/board-card:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100 pointer-coarse:opacity-100',
  /** The card whose record is open beside the board. */
  cardOpen: 'bg-muted [&_.text-muted-foreground]:text-foreground/70',
  /** A card that opens its record. */
  cardOpens:
    'hover:bg-muted cursor-pointer hover:[&_.text-muted-foreground]:text-foreground/70',
  column: 'bg-muted/50 flex shrink-0 snap-start flex-col rounded-2xl p-2',
}

function BoardCardSkeletons({ count = 2 }: { count?: number }) {
  return (
    <div aria-hidden data-slot='board-card-skeletons' className='flex flex-col gap-2'>
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className='bg-background flex flex-col gap-3 rounded-xl border p-3'
        >
          <Skeleton className='h-3 w-16' />
          <Skeleton className='h-4 w-4/5' />
          <Skeleton className='h-3 w-2/5' />
        </div>
      ))}
    </div>
  )
}

export { BoardCardSkeletons, boardLook }
