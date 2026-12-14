// @ts-nocheck — reads the website's files with Node APIs this browser package does not type (as packages/theme render.test.ts); vitest still runs it
import { readFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { CONCEPTS, LINE_NAMES, LOOKS_3D, STICKERS, STICKER_GROUPS, THREE_D, hasIcon, iconFields, iconPictureUrl, pickIcon, sameSubject, searchIcons, wordsOf } from './index'

const web = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'apps', 'web', 'public')

describe('the catalogues', () => {
  it('every idea names icons that exist in each set (a typo would place nothing)', () => {
    for (const cp of CONCEPTS) {
      for (const id of cp.line) expect(hasIcon('line', id), `${cp.id} line ${id}`).toBe(true)
      for (const id of cp.d3) expect(hasIcon('3d', id), `${cp.id} 3d ${id}`).toBe(true)
      for (const id of cp.st) expect(hasIcon('sticker', id), `${cp.id} sticker ${id}`).toBe(true)
    }
  })
  it('every 3D subject has its four pictures, every sticker its picture, on the website (pnpm --filter @prompttoppt/icons build:icons)', () => {
    for (const t of THREE_D) for (const look of LOOKS_3D) expect(existsSync(join(web, 'icons3d', `${t.id}-${look}.webp`)), `${t.id}-${look}`).toBe(true)
    for (const s of STICKERS) expect(existsSync(join(web, 'stickers', `${s.id}.webp`)), s.id).toBe(true)
    expect(readFileSync(join(web, 'stickers', 'LICENSE.txt'), 'utf8')).toMatch(/Microsoft Corporation/)
  })
  it('no brand logos: CC0 and ISC do not clear a trademark', () => {
    for (const id of ['figma', 'minecraft', 'eth', 'blender']) expect(hasIcon('3d', id)).toBe(false)
    for (const id of ['github', 'twitter', 'facebook', 'instagram', 'youtube', 'linkedin']) expect(hasIcon('line', id)).toBe(false)
    expect(STICKERS.some((s) => s.group === 'Flags')).toBe(false)
  })
  it('sizes: 1,500+ line icons, 116 3D subjects, 1,500+ stickers in the eight groups the picker shows', () => {
    expect(LINE_NAMES.length).toBeGreaterThan(1500)
    expect(THREE_D.length).toBe(116)
    expect(STICKERS.length).toBeGreaterThan(1500)
    for (const s of STICKERS) expect(STICKER_GROUPS as readonly string[]).toContain(s.group)
  })
})

describe('picking an icon by what a point MEANS', () => {
  const cases: [string, string, string, string][] = [
    ['Grow revenue by 30% this year', 'trending-up', 'chart', 'chart-increasing'],
    ['Cut operating costs', 'piggy-bank', 'money', 'money-with-wings'],
    ['Secure customer data', 'shield-check', 'sheild', 'shield'],
    ['Hire 20 engineers', 'users', 'boy', 'busts-in-silhouette'],
    ['Expand into Europe', 'globe', 'explorer', 'globe-showing-europe-africa'],
    ['Customer support 24/7', 'headset', 'headphone', 'telephone-receiver'],
    ['Research and development', 'flask-conical', 'lab', 'test-tube'],
    ['Market size and opportunity', 'chart-pie', 'chart', 'bar-chart'],
    ['idea', 'lightbulb', 'bulb', 'light-bulb'],
  ]
  it.each(cases)('%s', (text, line, d3, st) => {
    expect(pickIcon(text, 'line')?.id).toBe(line)
    expect(pickIcon(text, '3d')?.id).toBe(d3)
    expect(pickIcon(text, 'sticker')?.id).toBe(st)
  })
  it('a thing named outright is that thing ("a guitar"); a set without it gives nothing, never a random picture', () => {
    expect(pickIcon('a guitar', 'line')?.id).toBe('guitar')
    expect(pickIcon('a guitar', '3d')).toBeNull()
    expect(pickIcon('blockchain', '3d')).toBeNull()
  })
  it('the second pick of an idea is used when the first is already on the slide', () => {
    expect(pickIcon('growth', 'line', { avoid: new Set(['trending-up']) })?.id).toBe('chart-line')
  })
  it('words: plurals and -ing forms find their root; stop words are dropped', () => {
    expect(wordsOf('Launches and growing')).toEqual(expect.arrayContaining(['launch', 'grow']))
    expect(wordsOf('add an icon for the team')).toEqual(['team'])
  })
})

describe('search and the element fields', () => {
  it('searching an idea puts its icons first', () => {
    expect(searchIcons('growth', 'line')[0]?.id).toBe('trending-up')
    expect(searchIcons('party', 'sticker')[0]?.id).toBe('party-popper')
    expect(searchIcons('', '3d').length).toBe(116)
  })
  it('a line icon carries its drawing; a 3D icon and a sticker carry their picture on OUR site', () => {
    const l = iconFields('line', 'rocket')!
    expect(l.draw!.length).toBeGreaterThan(0)
    expect(iconFields('3d', 'rocket', { look: 'clay', base: 'http://localhost:3100' })!.src).toBe('http://localhost:3100/icons3d/rocket-clay.webp?v=1')
    expect(iconPictureUrl('sticker', 'rocket')).toMatch(/^https:\/\/slidesdone\.app\/stickers\/rocket\.webp/)
    expect(iconFields('3d', 'no-such-thing')).toBeNull()
  })
  it('the same subject in another set ("make the icons 3D")', () => {
    expect(sameSubject('line', 'rocket', '3d')?.id).toBe('rocket')
    expect(sameSubject('3d', 'bulb', 'line')?.id).toBe('lightbulb')
  })
})
