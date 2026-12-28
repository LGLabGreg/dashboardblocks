'use client'

import {
  type ComponentProps,
  type ComponentType,
  createContext,
  createElement,
  type ReactNode,
  useContext,
  useMemo,
} from 'react'

type LinkProps = ComponentProps<'a'> & { href: string }

/** A link that takes anchor props with a string `href`, such as Next.js's `Link`. */
type LinkComponent = ComponentType<LinkProps>

const LinkContext = createContext<{ basePath: string; component: LinkComponent | 'a' }>({
  basePath: '',
  component: 'a',
})

const NavigateContext = createContext<((href: string) => void) | undefined>(undefined)

/** An app path under the base path: `/orders` is `/store/orders` under `/store`. Any other href stays as it is. */
function withBasePath(basePath: string, href: string) {
  if (!basePath || !href.startsWith('/') || href.startsWith('//')) return href
  return href === '/' ? basePath : `${basePath}${href}`
}

interface LinkProviderProps {
  /** Goes before every href that starts with `/`, for blocks shown under a path such as `/store`. No slash at its end. @default '' */
  basePath?: string
  children: ReactNode
  component: LinkComponent
  /** Opens an in-app href with your router, for links that must not prefetch, such as one a model wrote. Leave out for a full page load. */
  navigate?: (href: string) => void
}

function LinkProvider({
  basePath = '',
  children,
  component,
  navigate,
}: LinkProviderProps) {
  const link = useMemo(() => ({ basePath, component }), [basePath, component])
  const open = useMemo(
    () => navigate && ((href: string) => navigate(withBasePath(basePath, href))),
    [basePath, navigate],
  )
  return (
    <LinkContext.Provider value={link}>
      <NavigateContext.Provider value={open}>{children}</NavigateContext.Provider>
    </LinkContext.Provider>
  )
}

/** An href as `Link` writes it, under `LinkProvider`'s base path, for an anchor of your own. */
function useLinkHref(href: string) {
  return withBasePath(useContext(LinkContext).basePath, href)
}

/** The router's `navigate` from `LinkProvider`, if it has one. */
function useLinkNavigate() {
  return useContext(NavigateContext)
}

/** A primary click with no modifier key, which opens a link in place rather than in a new tab or window. */
function isPlainClick(
  event: Pick<MouseEvent, 'altKey' | 'button' | 'ctrlKey' | 'metaKey' | 'shiftKey'>,
) {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  )
}

function Link({ children, href, ...props }: Omit<LinkProps, 'href'> & { href?: string }) {
  const { basePath, component } = useContext(LinkContext)
  if (href === undefined) return <a {...props}>{children}</a>
  // Not JSX: eslint-plugin-react-hooks reads a component from context as one created during render (static-components), though it's the same one on every render.
  return createElement(
    component,
    { href: withBasePath(basePath, href), ...props },
    children,
  )
}

export { isPlainClick, Link, LinkProvider, useLinkHref, useLinkNavigate }

export type { LinkComponent, LinkProps, LinkProviderProps }
