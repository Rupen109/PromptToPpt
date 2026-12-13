import { describe, expect, it } from 'vitest'
import { detectSiteLook } from './extract.ts'

describe("a website's look from its CSS: dark or light page, button roundness", () => {
  it('a dark body background makes a dark site; the button radius is the median of the button rules', () => {
    expect(detectSiteLook('body{background:#0a0a0f;color:#fff} .btn{border-radius:8px} button{border-radius:6px} .btn-lg{border-radius:10px}', '')).toEqual({ mode: 'dark', radius: 8 })
  })
  it('a light page; rem radii in px; a pill button is capped at 40', () => {
    expect(detectSiteLook(':root{--background:#ffffff} .button{border-radius:999px}', '')).toEqual({ mode: 'light', radius: 40 })
    expect(detectSiteLook('html{background-color:rgb(250,250,250)} button{border-radius:.5rem}', '').radius).toBe(8)
  })
  it("the site's OPTIONAL dark mode is not its look; color-scheme dark counts when no background is set; nothing said = null", () => {
    expect(detectSiteLook('body{background:#fff} @media (prefers-color-scheme: dark){body{background:#000}} .dark body{background:#000}', '').mode).toBe('light')
    expect(detectSiteLook(':root{color-scheme:dark}', '').mode).toBe('dark')
    expect(detectSiteLook('.card{background:#000}', '')).toEqual({ mode: null, radius: null })
  })
  it('style blocks and an inline body background in the HTML count too', () => {
    expect(detectSiteLook('', '<style>body{background:#111}</style>').mode).toBe('dark')
    expect(detectSiteLook('', '<body style="background-color:#fafafa">').mode).toBe('light')
  })
  it('a reset that squares every button does not hide the rounded ones; the root element marked dark in the HTML is a dark site', () => {
    expect(detectSiteLook('button{border-radius:0} .btn-primary{border-radius:12px}', '').radius).toBe(12)
    expect(detectSiteLook('button{border-radius:0}', '').radius).toBe(0)
    expect(detectSiteLook('', '<html lang="en" class="dark antialiased">').mode).toBe('dark')
    expect(detectSiteLook('', '<html data-theme="dark">').mode).toBe('dark')
  })
})
