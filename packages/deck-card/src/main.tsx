import { App, applyDocumentTheme, applyHostStyleVariables, type McpUiHostContext } from '@modelcontextprotocol/ext-apps'
import { createRoot } from 'react-dom/client'
import { Card } from './Card'
import { CSS } from './card.css'

const style = document.createElement('style')
style.textContent = CSS
document.head.appendChild(style)

const app = new App({ name: 'SlidesDone preview', version: '1.0.0' }, { availableDisplayModes: ['inline', 'fullscreen'] })
/** the chat's own light or dark, and its colours */
const dress = (c: McpUiHostContext | undefined) => {
  if (c?.theme) applyDocumentTheme(c.theme)
  if (c?.styles?.variables) applyHostStyleVariables(c.styles.variables)
}
// (Card listens for the answer before the app connects: a chat may send it at once)
createRoot(document.getElementById('card')!).render(<Card app={app} dress={dress} />)
