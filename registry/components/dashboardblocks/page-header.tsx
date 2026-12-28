'use client'

import { Link } from '@/registry/components/dashboardblocks/link'
import { renderTag, Tag } from '@/registry/components/dashboardblocks/tag'
import { IconPlaceholder } from '@/registry/icons/icon-placeholder'
import { formatNumber } from '@/registry/lib/dashboardblocks/format'
import {
  Fragment,
  isValidElement,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

import { cn } from '@/lib/utils'

function PageHeader({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <header className={cn('@container/page-header flex flex-col gap-4', className)}>
      {children}
    </header>
  )
}

function PageHeaderRow({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-4 @2xl/page-header:flex-row @2xl/page-header:items-start @2xl/page-header:justify-between',
        className,
      )}
    >
      {children}
    </div>
  )
}

interface PageHeaderHeadingProps {
  badge?: ReactNode
  className?: string
  description?: ReactNode
  media?: ReactNode
  title: ReactNode
  wrap?: boolean
}

function PageHeaderHeading({
  badge,
  className,
  description,
  media,
  title,
  wrap = false,
}: PageHeaderHeadingProps) {
  return (
    <div className={cn('flex min-w-0 items-start gap-3', className)}>
      {media}
      <div className='flex min-w-0 flex-col gap-0.5'>
        <div className='flex min-w-0 flex-wrap items-center gap-2'>
          <h1
            className={cn(
              'text-2xl font-semibold tracking-tight',
              wrap ? 'break-words text-balance' : 'truncate',
            )}
          >
            {title}
          </h1>
          {badge}
        </div>
        {description && (
          <div className='text-muted-foreground text-sm text-pretty'>{description}</div>
        )}
      </div>
    </div>
  )
}

function PageHeaderActions({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex shrink-0 flex-wrap items-center gap-2', className)}>
      {children}
    </div>
  )
}

interface PageHeaderFact {
  detail?: ReactNode
  label: string
  value: ReactNode
}

function PageHeaderFacts({
  className,
  items,
}: {
  className?: string
  items: PageHeaderFact[]
}) {
  return (
    <dl
      className={cn(
        'grid gap-x-6 gap-y-4 border-t pt-4 @2xl/page-header:flex @2xl/page-header:gap-x-12',
        items.length === 3 ? 'grid-cols-3' : 'grid-cols-2',
        className,
      )}
    >
      {items.map((item) => (
        <div key={item.label} className='flex min-w-0 flex-col gap-1'>
          <dt className='text-muted-foreground text-sm'>{item.label}</dt>
          <dd className='text-2xl font-light tracking-tight tabular-nums'>
            {item.value}
          </dd>
          {item.detail && (
            <dd className='text-muted-foreground text-xs text-pretty'>{item.detail}</dd>
          )}
        </div>
      ))}
    </dl>
  )
}

function BackLink({
  children,
  className,
  href,
}: {
  children: ReactNode
  className?: string
  href: string
}) {
  return (
    <Link
      href={href}
      className={cn(
        'text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 inline-flex w-fit items-center gap-1 rounded-md text-sm outline-none focus-visible:ring-[3px] [&_svg]:size-4 [&_svg]:shrink-0',
        className,
      )}
    >
      <IconPlaceholder
        lucide='ChevronLeftIcon'
        tabler='IconChevronLeft'
        hugeicons='ArrowLeft01Icon'
        phosphor='CaretLeftIcon'
        remixicon='RiArrowLeftSLine'
      />
      {children}
    </Link>
  )
}

interface PageTab {
  badge?: ReactNode
  href: string
  /** Shown before the title. */
  icon?: ReactNode
  /** The link's id, for a page that moves focus to the tab, such as after it saved a view. */
  id?: string
  /** Shown after the title, such as a dot for a view with changes that aren't saved yet. */
  indicator?: ReactNode
  title: string
}

function PageTabs({
  className,
  items,
  label = 'Sections',
  pathname,
}: {
  className?: string
  items: PageTab[]
  label?: string
  pathname: string
}) {
  return (
    <nav aria-label={label} className={cn('border-b', className)}>
      <TabLinks items={items} pathname={pathname} />
    </nav>
  )
}

interface TabLinksProps {
  className?: string
  /** @default the tab whose href is the pathname */
  isActive?: (href: string) => boolean
  items: PageTab[]
  pathname: string
  /** `pill` fills the open tab, for a row of tabs in a bar. @default 'line' */
  variant?: 'line' | 'pill'
}

const tabBase =
  'text-muted-foreground hover:text-foreground data-active:text-foreground aria-expanded:text-foreground focus-visible:ring-ring/50 flex shrink-0 items-center gap-1.5 text-sm font-medium whitespace-nowrap outline-none focus-visible:ring-[3px] focus-visible:ring-inset [&_svg]:size-4 [&_svg]:shrink-0'

const tabClasses = {
  line: cn(
    tabBase,
    'data-active:border-foreground rounded-t-md border-b-2 border-transparent px-3 py-2.5',
  ),
  pill: cn(
    tabBase,
    'hover:bg-sidebar-accent/40 aria-expanded:bg-sidebar-accent/40 data-active:bg-sidebar-accent data-active:text-sidebar-accent-foreground h-8 rounded-md px-3 transition-colors',
  ),
}

/** How many tabs More holds, in the tone of the most urgent tag among them, so a warning doesn't hide under More. */
function hiddenCount(hidden: PageTab[]) {
  const tones = hidden.map((item) =>
    isValidElement<{ tone?: string }>(item.badge) ? item.badge.props.tone : undefined,
  )
  const tone = tones.includes('bad')
    ? 'bad'
    : tones.includes('warning')
      ? 'warning'
      : undefined
  return tone ? <Tag tone={tone}>{formatNumber(hidden.length)}</Tag> : hidden.length
}

function TabLinks({
  className,
  isActive,
  items,
  pathname,
  variant = 'line',
}: TabLinksProps) {
  const active = (href: string) => (isActive ? isActive(href) : href === pathname)
  const activeHref = items.find((item) => active(item.href))?.href
  const [rail, hiddenHrefs] = useHiddenRailItems<HTMLDivElement>(activeHref, items)
  const hidden = items.filter((item) => hiddenHrefs.includes(item.href))

  return (
    <div
      ref={rail}
      className={cn(
        'relative flex min-w-0 gap-1 overflow-hidden',
        variant === 'line' && '-mb-px',
        className,
      )}
    >
      {items.map((item) => (
        <Link
          key={item.href}
          id={item.id}
          href={item.href}
          aria-current={item.href === pathname ? 'page' : undefined}
          data-active={active(item.href) || undefined}
          data-rail='item'
          data-rail-id={item.href}
          className={cn(
            tabClasses[variant],
            hiddenHrefs.includes(item.href) && 'invisible absolute',
          )}
        >
          {item.icon}
          {item.title}
          {item.indicator}
          {item.badge !== undefined && renderTag(item.badge)}
        </Link>
      ))}
      {hidden.length > 0 && (
        <div
          data-rail='more'
          className='text-muted-foreground flex shrink-0 items-center'
        >
          <ActionsMenu
            count={hiddenCount(hidden)}
            items={hidden.map((item) => ({
              badge: item.badge,
              href: item.href,
              icon: item.icon,
              label: item.title,
            }))}
            triggerClassName={tabClasses[variant]}
          >
            More
          </ActionsMenu>
        </div>
      )}
    </div>
  )
}

const RAIL_MORE_WIDTH = 96

/**
 * The ids of a rail's items that don't fit beside its More menu, keeping the
 * active one shown. Each item has `data-rail='item'` and a `data-rail-id`;
 * what always shows has `data-rail='fixed'`, and the menu `data-rail='more'`.
 */
function getHiddenRailItems(rail: HTMLElement, activeId: string | undefined) {
  const gap = Number.parseFloat(getComputedStyle(rail).columnGap) || 0
  const parts = (kind: string) => [
    ...rail.querySelectorAll<HTMLElement>(`:scope > [data-rail='${kind}']`),
  ]
  const items = parts('item').map((item) => ({
    id: item.dataset.railId ?? '',
    width: item.offsetWidth,
  }))
  const fixed = parts('fixed').reduce((sum, item) => sum + item.offsetWidth + gap, 0)
  const ordered = [
    ...items.filter((item) => item.id === activeId),
    ...items.filter((item) => item.id !== activeId),
  ]
  const hiddenIn = (room: number) => {
    let used = fixed
    const shown = new Set<string>()
    for (const item of ordered) {
      if (used + item.width > room) break
      used += item.width + gap
      shown.add(item.id)
    }
    return items.filter((item) => !shown.has(item.id)).map((item) => item.id)
  }
  if (hiddenIn(rail.clientWidth).length === 0) return []
  const more = parts('more')[0]?.offsetWidth ?? RAIL_MORE_WIDTH
  return hiddenIn(rail.clientWidth - more - gap)
}

/** Measures the rail on every resize and when `items` change; see `getHiddenRailItems`. */
function useHiddenRailItems<T extends HTMLElement>(
  activeId: string | undefined,
  items: unknown,
) {
  const rail = useRef<T>(null)
  const [hidden, setHidden] = useState<string[]>([])
  useEffect(() => {
    const element = rail.current
    if (!element) return
    const observer = new ResizeObserver(() => {
      const next = getHiddenRailItems(element, activeId)
      setHidden((current) => (current.join('\n') === next.join('\n') ? current : next))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [activeId, items, hidden.length > 0])
  return [rail, hidden] as const
}

interface ActionsMenuItem {
  /** Shown after the label, such as a count. */
  badge?: ReactNode
  /** Makes the item a link. */
  href?: string
  icon?: ReactNode
  label: string
  onSelect?: () => void
  variant?: 'default' | 'destructive'
}

function ActionsMenu({
  children,
  className,
  count,
  disabled = false,
  icon,
  id,
  items,
  label = 'More actions',
  size = 'icon',
  triggerClassName,
  variant = 'outline',
}: {
  /** A text trigger, such as "More", in place of the icon button. */
  children?: ReactNode
  /** Classes for the trigger, such as showing it only while its row is hovered. */
  className?: string
  /** Shown as a tag after a text trigger, such as how many items the menu holds: a number, or a `Tag` with a tone. */
  count?: ReactNode
  disabled?: boolean
  /** The icon button's icon, such as a chevron for the menu half of a split button. @default an ellipsis */
  icon?: ReactNode
  /** The trigger's id, for a page that moves focus back to it, such as after a dialog the menu opened. */
  id?: string
  items: ActionsMenuItem[]
  /** Names the icon button. @default 'More actions' */
  label?: string
  /** The icon button's size. @default 'icon' */
  size?: 'icon' | 'icon-sm' | 'icon-xs'
  /** Draws a text trigger as plain markup with these classes, such as a tab's, in place of a ghost button. */
  triggerClassName?: string
  /** The icon button's variant: the one beside it when it is the menu half of a split button, `ghost` in a row. @default 'outline' */
  variant?: 'default' | 'ghost' | 'outline' | 'secondary'
}) {
  const firstDestructive = items.findIndex((item) => item.variant === 'destructive')
  const text = (
    <>
      {children}
      {count !== undefined && <> {renderTag(count)}</>}
      <IconPlaceholder
        lucide='ChevronDownIcon'
        tabler='IconChevronDown'
        hugeicons='ArrowDown01Icon'
        phosphor='CaretDownIcon'
        remixicon='RiArrowDownSLine'
        className='-ms-0.5 transition-transform duration-200 ease-out in-aria-expanded:rotate-180 motion-reduce:transition-none'
      />
    </>
  )
  return (
    <DropdownMenu>
      {children && triggerClassName ? (
        <DropdownMenuTrigger id={id} disabled={disabled} className={triggerClassName}>
          {text}
        </DropdownMenuTrigger>
      ) : children ? (
        <DropdownMenuTrigger
          id={id}
          disabled={disabled}
          render={<Button variant='ghost' size='sm' className={className} />}
        >
          {text}
        </DropdownMenuTrigger>
      ) : (
        <DropdownMenuTrigger
          id={id}
          disabled={disabled}
          render={
            <Button
              variant={variant}
              size={size}
              aria-label={label}
              className={className}
            />
          }
        >
          {icon ?? (
            <IconPlaceholder
              lucide='EllipsisIcon'
              tabler='IconDots'
              hugeicons='MoreHorizontalCircle01Icon'
              phosphor='DotsThreeIcon'
              remixicon='RiMoreLine'
            />
          )}
        </DropdownMenuTrigger>
      )}
      <DropdownMenuContent align='end' className='w-auto min-w-44'>
        {items.map((item, index) => (
          <Fragment key={item.label}>
            {index === firstDestructive && index > 0 && <DropdownMenuSeparator />}
            {item.href ? (
              <DropdownMenuItem
                variant={item.variant}
                render={<Link href={item.href} />}
                onClick={item.onSelect}
              >
                <ActionsMenuItemContent item={item} />
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem variant={item.variant} onClick={item.onSelect}>
                <ActionsMenuItemContent item={item} />
              </DropdownMenuItem>
            )}
          </Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function ActionsMenuItemContent({ item }: { item: ActionsMenuItem }) {
  return (
    <>
      {item.icon}
      {item.label}
      {item.badge !== undefined && (
        <span className='ms-auto flex ps-4'>{renderTag(item.badge)}</span>
      )}
    </>
  )
}

export {
  ActionsMenu,
  BackLink,
  PageHeader,
  PageHeaderActions,
  PageHeaderFacts,
  PageHeaderHeading,
  PageHeaderRow,
  PageTabs,
  TabLinks,
  getHiddenRailItems,
  useHiddenRailItems,
}

export type {
  ActionsMenuItem,
  PageHeaderFact,
  PageHeaderHeadingProps,
  PageTab,
  TabLinksProps,
}
