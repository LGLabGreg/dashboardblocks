import { AILink } from '@/registry/components/dashboardblocks/ai-sources'
import {
  Link,
  type LinkProps,
  LinkProvider,
  type LinkProviderProps,
} from '@/registry/components/dashboardblocks/link'
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { createElement, type FunctionComponent } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const RouterLink = ({ href, ...props }: LinkProps) =>
  createElement('a', { 'data-to': href, ...props })

function hrefUnder(basePath: string | undefined, href: string) {
  const provider: Omit<LinkProviderProps, 'children'> = {
    basePath,
    component: RouterLink,
  }
  return renderToStaticMarkup(
    createElement(
      LinkProvider as FunctionComponent<typeof provider>,
      provider,
      createElement(Link, { href }, 'Go'),
    ),
  ).match(/data-to="([^"]*)"/)?.[1]
}

describe('LinkProvider', () => {
  test('puts the base path before app paths only', () => {
    assert.equal(hrefUnder('/store', '/orders'), '/store/orders')
    assert.equal(hrefUnder('/store', '/'), '/store')
    assert.equal(
      hrefUnder('/store', 'https://example.com/orders'),
      'https://example.com/orders',
    )
    assert.equal(hrefUnder('/store', '//example.com/orders'), '//example.com/orders')
    assert.equal(hrefUnder('/store', '#totals'), '#totals')
  })

  test('reaches a link in a model’s reply, so a new tab opens the same page as a click', () => {
    const provider: Omit<LinkProviderProps, 'children'> = {
      basePath: '/store',
      component: RouterLink,
    }
    const html = renderToStaticMarkup(
      createElement(
        LinkProvider as FunctionComponent<typeof provider>,
        provider,
        createElement(AILink as FunctionComponent<{ href: string }>, { href: '/orders' }),
      ),
    )
    assert.match(html, /href="\/store\/orders"/)
  })

  test('leaves every href as it is with no base path', () => {
    assert.equal(hrefUnder(undefined, '/orders'), '/orders')
    assert.equal(hrefUnder(undefined, '/'), '/')
  })
})
