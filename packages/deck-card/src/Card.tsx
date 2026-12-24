import type { App, McpUiHostContext } from '@modelcontextprotocol/ext-apps'
import { CANVAS } from '@prompttoppt/validation'
import { SlideCanvas } from '@prompttoppt/ui'
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { deckOf, readDeck, slideWidth, type Deck } from './deck'

type State = { at: 'waiting' } | { at: 'nothing' } | { at: 'problem'; id: string } | { at: 'deck'; deck: Deck }
const BAR = 56 // the row of buttons under the slide

/** The slides of one presentation, to page through in the chat, and the way into the editor. */
export function Card({ app, dress }: { app: App; dress: (c: McpUiHostContext | undefined) => void }) {
  const [state, setState] = useState<State>({ at: 'waiting' })
  const [i, setI] = useState(0)
  const [host, setHost] = useState<McpUiHostContext>({})
  const [width, setWidth] = useState(0)
  const [linkFailed, setLinkFailed] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const latest = useRef(0) // a slow answer for a card that has moved on is dropped

  const load = useCallback(async (id: string) => {
    const mine = ++latest.current
    try {
      await readDeck((name, args) => app.callServerTool({ name, arguments: args }), id, (deck) => setState({ at: 'deck', deck }), () => latest.current === mine)
    } catch { if (latest.current === mine) setState({ at: 'problem', id }) }
  }, [app])

  useEffect(() => {
    app.ontoolresult = (r) => { const id = deckOf(r); if (id) { setI(0); void load(id) } else setState({ at: 'nothing' }) }
    app.ontoolcancelled = () => setState({ at: 'nothing' })
    app.onhostcontextchanged = (c) => { dress(c); setHost((h) => ({ ...h, ...c })) }
    void app.connect().then(() => { const c = app.getHostContext(); dress(c); setHost(c ?? {}) }, () => setState({ at: 'nothing' }))
  }, [app, dress, load])

  useEffect(() => {
    const measure = () => setWidth(box.current?.clientWidth ?? 0)
    measure()
    const seen = new ResizeObserver(measure)
    seen.observe(box.current!)
    return () => seen.disconnect()
  }, [])

  const deck = state.at === 'deck' ? state.deck : null
  const total = deck?.slideCount ?? 0
  const go = (to: number) => setI(Math.max(0, Math.min((deck?.slides.length ?? 1) - 1, to)))
  const keys = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (step) { e.preventDefault(); go(i + step) }
  }
  // a sideways swipe turns the page; up and down stay with the chat
  const from = useRef<number | null>(null)
  const down = (e: PointerEvent) => { from.current = e.pointerType === 'mouse' ? null : e.clientX }
  const up = (e: PointerEvent) => { const d = from.current === null ? 0 : e.clientX - from.current; from.current = null; if (Math.abs(d) > 40) go(i + (d < 0 ? 1 : -1)) }

  const full = host.displayMode === 'fullscreen'
  const room = host.containerDimensions as { height?: number; maxHeight?: number } | undefined
  const height = room?.height ?? room?.maxHeight
  const canvas = CANVAS[deck?.aspectRatio ?? '16:9']
  const w = width ? slideWidth({ width, height: height ? height - BAR : full ? window.innerHeight - BAR : undefined }, canvas) : 0
  const h = Math.round((w * canvas.height) / canvas.width)
  const slide = deck?.slides[i]
  const canFull = host.availableDisplayModes?.includes('fullscreen')
  const inset = host.safeAreaInsets

  async function open(url: string) {
    const r = await app.openLink({ url }).catch(() => ({ isError: true }))
    setLinkFailed(!!r.isError)
  }

  return (
    <section ref={box} className={full ? 'card full' : 'card'} aria-label={deck ? `Presentation: ${deck.title}` : 'Presentation'} onKeyDown={keys}
      style={inset ? { paddingTop: inset.top, paddingRight: inset.right, paddingBottom: inset.bottom, paddingLeft: inset.left } : undefined}>
      {state.at === 'nothing' ? <p className="line">There is no presentation to show here.</p>
        : state.at === 'problem' ? <p className="line" role="alert">The preview could not be loaded. <button onClick={() => { setState({ at: 'waiting' }); void load(state.id) }}>Try again</button></p>
          : (
            <>
              <div className="stage" style={{ width: w || '100%', height: h || undefined }} tabIndex={0} role="group" aria-roledescription="slide" aria-label={deck ? `Slide ${i + 1} of ${total}` : 'Loading the slides'} onPointerDown={down} onPointerUp={up}>
                {deck && slide && w > 0 ? <SlideCanvas slide={slide} theme={deck.theme} aspect={deck.aspectRatio} width={w} watermark={deck.watermark} footer={{ index: i, total, title: deck.title }} />
                  : <div className="wait" style={{ height: h || 200 }} role="status"><span className="spin" aria-hidden />Loading the slides</div>}
              </div>
              <div className="bar">
                <button aria-label="Previous slide" disabled={!deck || i === 0} onClick={() => go(i - 1)}><Arrow left /></button>
                <span className="count" aria-live="polite">{deck ? `${i + 1} / ${total}` : ''}</span>
                <button aria-label="Next slide" disabled={!deck || i >= deck.slides.length - 1} onClick={() => go(i + 1)}><Arrow /></button>
                <span className="title" title={deck?.title}>{deck?.title}</span>
                {canFull && deck && <button aria-label={full ? 'Close the large view' : 'Show large'} onClick={() => void app.requestDisplayMode({ mode: full ? 'inline' : 'fullscreen' }).catch(() => undefined)}><Large small={full} /></button>}
                {deck && <button className="open" aria-label="Open in SlidesDone" onClick={() => void open(deck.url)}>Open<span className="where">&nbsp;in SlidesDone</span></button>}
              </div>
              {linkFailed && deck && <p className="line small">The link was not opened. Its address: <span className="url">{deck.url}</span></p>}
            </>
          )}
    </section>
  )
}

const Arrow = ({ left = false }: { left?: boolean }) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={left ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6'} /></svg>
const Large = ({ small }: { small: boolean }) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={small ? 'M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3' : 'M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3'} /></svg>
