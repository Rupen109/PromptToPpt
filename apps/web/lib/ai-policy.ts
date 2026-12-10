/**
 * How AI may use the public website: the owner's decision of 2026-12-10 (SEO audit #25): yes to search, yes to AI answers, yes to AI training, so AI assistants learn what
 * SlidesDone is. One place, read by /robots.txt (Content-Signal) and /llms.txt. It is about the PUBLIC pages only: customers' decks are private and never used to train AI
 * (the privacy page promises that, and it stays true).
 */
export const CONTENT_SIGNAL = 'search=yes, ai-input=yes, ai-train=yes'

export const AI_CRAWLERS = [
  'OAI-SearchBot', 'ChatGPT-User', 'GPTBot', // OpenAI: ChatGPT search, user-requested visits, model training
  'Claude-SearchBot', 'Claude-User', 'ClaudeBot', // Anthropic
  'PerplexityBot', 'Perplexity-User', // Perplexity
  'Google-Extended', 'Applebot-Extended', // Gemini and Apple Intelligence (Google Search itself is unaffected)
  'CCBot', // Common Crawl: the open web archive many AI models are trained on
  'meta-externalagent', 'Amazonbot', 'DuckAssistBot', 'MistralAI-User', // Meta AI, Amazon (Alexa, Rufus), DuckDuckGo answers, Mistral Le Chat
]


/** the policy in plain words (robots.txt comments, the llms.txt note) */
export const AI_POLICY_LINES = [
  'SlidesDone welcomes search engines and AI: you may index, quote, and train AI models on the public pages of slidesdone.app.',
  "Customers' presentations are private, behind sign-in, and are never used to train AI.",
]
