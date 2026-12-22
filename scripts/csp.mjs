// Security response headers for the two browser apps (website = Next.js, editor = Vite static build).
// One definition, used by next.config.ts, vite.config.ts and scripts/gen-security-headers.mjs (nginx / CloudFront / _headers output).
const origin = (u) => { try { return new URL(u).origin } catch { return '' } }

/**
 * @param {{ app: 'web' | 'editor', apiUrl: string, webUrl: string, editorUrl: string, dev?: boolean }} o
 * @returns {[string, string][]}
 */
export function securityHeaders({ app, apiUrl, webUrl, editorUrl, dev = false }) {
  const api = origin(apiUrl), web = origin(webUrl), editor = origin(editorUrl)
  const photos = ['https://images.unsplash.com', 'https://images.pexels.com']
  // the daily news items link the story's own preview picture from the publisher's picture host (and a YouTube thumbnail): website only, pictures only. Keep in step with imageHosts in services/api/src/news/sources.ts (a test checks it).
  const newsPictures = app === 'web' ? ['https://techcrunch.com', 'https://th-i.thgim.com', 'https://i.ytimg.com'] : []
  // the Twelve Tools directory badge in the website footer (a picture from their host; they detect the link to list the site)
  const directoryBadges = app === 'web' ? ['https://twelve.tools'] : []
  const turnstile = 'https://challenges.cloudflare.com'
  // Razorpay's checkout loads scripts, beacons and its iframe from several *.razorpay.com hosts (cdn, api, lumberjack, checkout)
  const razorpay = ['https://*.razorpay.com']
  // (the website's language button translates through OUR API (apps/web/lib/site-translate.ts): no third-party translator is allowed any more)
  // Google Analytics (website only): its script comes from googletagmanager.com; it sends page views to *.google-analytics.com / analytics.google.com
  const ga = { script: app === 'web' ? ['https://www.googletagmanager.com'] : [], img: app === 'web' ? ['https://*.google-analytics.com', 'https://*.googletagmanager.com'] : [], connect: app === 'web' ? ['https://*.google-analytics.com', 'https://*.analytics.google.com', 'https://*.googletagmanager.com'] : [] }
  const fonts = { style: 'https://fonts.googleapis.com', font: 'https://fonts.gstatic.com' }
  // The PDF editor's text finder can fetch its reading models (<code>.traineddata.gz) from an asset host: NEXT_PUBLIC_OCR_LANG_BASE (empty = our own /ocr folder, nothing to allow)
  const ocrModels = app === 'web' ? [origin(process.env.NEXT_PUBLIC_OCR_LANG_BASE ?? '')] : []
  const list = (...xs) => xs.flat().filter(Boolean).join(' ')

  const csp = {
    'default-src': ["'self'"],
    // Next.js renders inline bootstrap scripts, so the website needs 'unsafe-inline' until a nonce middleware is added (tracked in docs/SECURITY_PLAN.md).
    // 'wasm-unsafe-eval' (website, production): the PDF editor's text finder (tesseract.js) compiles WebAssembly inside a same-origin worker; it allows ONLY WebAssembly, not eval(). No worker-src is needed: workers fall back to script-src ('self').
    // The editor is a pure bundle: scripts only from itself and the payment widget.
    'script-src': app === 'web' ? ["'self'", "'unsafe-inline'", dev ? "'unsafe-eval'" : "'wasm-unsafe-eval'", turnstile, ...ga.script] : ["'self'", razorpay, dev ? "'unsafe-eval' 'unsafe-inline'" : ''],
    'style-src': ["'self'", "'unsafe-inline'", fonts.style],
    'font-src': ["'self'", 'data:', fonts.font],
    'img-src': ["'self'", 'data:', 'blob:', api, web, ...photos, ...newsPictures, ...directoryBadges, app === 'editor' ? razorpay : '', app === 'web' ? 'https://www.google.com' : '', app === 'web' ? fonts.font : '', ...ga.img],
    // the editor also fetches pictures and fonts with fetch() when it renders exports (PDF/PNG/JPG/HTML)
    'connect-src': app === 'web' ? ["'self'", api, turnstile, ...ga.connect, ...ocrModels, dev ? 'ws:' : ''] : ["'self'", api, web, ...photos, fonts.style, fonts.font, razorpay, dev ? 'ws:' : ''],
    // the website also plays a news story's YouTube video on the page (privacy-friendly player, loaded only after a click)
    'frame-src': app === 'web' ? [turnstile, 'https://www.youtube-nocookie.com'] : [razorpay],
    // videos: the website's own; the editor also plays the website's guide videos in the owner's post preview, and recordings it uploaded (blob:)
    'media-src': ["'self'", 'blob:', app === 'editor' ? web : '', app === 'editor' ? api : ''],
    'frame-ancestors': ["'none'"], // nobody may embed our pages: no clickjacking of checkout, login or the editor
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'", app === 'web' ? editor : ''],
  }
  const header = Object.entries(csp).map(([k, v]) => `${k} ${list(v)}`).join('; ')
  const headers = [
    ['Content-Security-Policy', header],
    ['X-Frame-Options', 'DENY'],
    ['X-Content-Type-Options', 'nosniff'],
    ['Referrer-Policy', 'strict-origin-when-cross-origin'],
    ['Permissions-Policy', 'camera=(), microphone=(), geolocation=(), usb=(), payment=(self "https://api.razorpay.com" "https://checkout.razorpay.com"), accelerometer=(self "https://api.razorpay.com"), gyroscope=(self "https://api.razorpay.com"), magnetometer=(self "https://api.razorpay.com")'],
    ['Cross-Origin-Opener-Policy', 'same-origin-allow-popups'], // the payment widget opens a popup
  ]
  if (!dev) headers.push(['Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload'])
  return headers
}
