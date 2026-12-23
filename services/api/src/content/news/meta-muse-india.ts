import type { ShippedNews } from './index.ts'

/**
 * Facts read on Meta's own pages on 24 December 2026: about.fb.com "Muse Is Now Available in India" and "Muse is Now in India and Connects People with the Brands they Love"
 * (15 December 2026), "Muse Network: Connect Your Muses and Get More Done Together" (21 December 2026), "Introducing Muse" (8 September 2026) and the Muse controls post
 * (23 November 2026). The longer how-to is /blog/meta-muse-ai-agent. Left out: prices, Muse on smart glasses (third-party reports only).
 */
const item: ShippedNews = {
  slug: 'meta-muse-ai-agent-india-muse-network',
  title: "Meta's Muse AI agent reaches India and adds Muse Network",
  summary: "Meta's personal AI agent Muse is now available in India for adults on iPhone and in WhatsApp, with Android coming soon, Meta says. A week later, Meta added Muse Network, which lets people's Muse agents coordinate plans with each other.",
  keyPoints: [
    'Meta announced on 15 December 2026 that Muse is available in India to people aged 18 and over, on iOS and inside WhatsApp, with Android coming soon.',
    'It launched in India with connectors to nearly 20 brands, including Zomato, Swiggy, Blinkit, MakeMyTrip, BookMyShow, Urban Company and Practo.',
    'Muse asks for approval before sensitive actions such as sending an email or making a purchase, and Meta says it never sees passwords or payment details.',
    'On 21 December 2026 Meta added Muse Network, letting a Muse work with the Muses of people you trust over an encrypted channel you can follow.',
  ],
  background: [
    'An AI agent differs from a chatbot in what it is allowed to do. A chatbot answers in the conversation; an agent is given a goal and takes steps to reach it, such as opening websites, filling in forms or placing an order. That makes agents more useful for everyday chores, but it also raises the question every agent has to answer well: which actions it may take on its own, and which ones a person must approve first.',
    'Connectors are how an agent reaches the services people already use. Instead of copying information between apps, the agent is given permission to read from or act in a named service, such as a food delivery app or a travel site. Well-designed connectors ask for only the access a task needs, and they let the person see and withdraw that access later, which is why the list of connected services matters as much as the agent itself.',
    'Agent-to-agent coordination is a newer idea. When two people each have an agent, the agents can compare calendars or pass on updates without both people writing messages back and forth. The hard parts are trust and privacy: each person decides who their agent may talk to, what it may share, and whether it must check before sharing more, and the conversation between agents should be visible to the people involved.',
  ],
  why: 'Muse brings an AI agent that can act inside services many people in India already use, such as Zomato, Swiggy and MakeMyTrip, while asking before it pays.',
  terms: [
    { term: 'AI agent', meaning: 'Software that is given a goal and takes steps on a person\'s behalf to reach it, rather than only answering questions.' },
    { term: 'Connector', meaning: 'A permission that lets an agent read from or act in another app or service, such as a calendar or a shopping site.' },
  ],
  tags: ['ai', 'meta', 'agents'],
  coverUrl: '/blog-media/meta-muse-ai-agent/news.jpg',
  coverAlt: "Meta's Muse AI agent timeline: launch in September, spaces in November, India on 15 December and Muse Network on 21 December",
  sourceName: 'Meta',
  sourceUrl: 'https://about.fb.com/news/2026/12/muse-is-now-available-in-india-the-worlds-first-personal-ai-agent-built-for-everyone/',
}

export default item
