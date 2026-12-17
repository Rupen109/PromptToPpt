import type { Faq } from '@/lib/seo'

/**
 * The words of /morph-animation-templates. Every answer says what is true of the product today: the Morph plays in SlidesDone's present mode and shared view, and the
 * Morph templates belong to the Gold and Premium plans (the same gate the server enforces).
 */
/** the hub's title (the family pages name it as the collection they belong to) */
export const MORPH_HUB_TITLE = 'Free Morph PowerPoint Templates & Animations'

/** the plain line under every Morph page's heading: what is free and what is not (owner, 2026-12-17) */
export const morphFreeLine = (plans: string | null) => `Every Morph template here can be previewed free. Editing and using them in the SlidesDone editor is on the ${plans || 'Gold and Premium'} plans.`

export const MORPH_FAQS: readonly Faq[] = [
  { q: 'Are these Morph templates free?', a: 'Every Morph template can be previewed free: each one plays on these pages, scene by scene, with no account. Editing a Morph template and building your own deck with it in the SlidesDone editor is on the Gold and Premium plans. The free plan has the standard templates and the basic slide transitions (fade, slide, zoom, push and wipe).' },
  { q: 'What are Morph animation templates?', a: 'Morph animation templates are presentation designs built for Morph, a transition that moves what two slides have in common from where it was to where it is, instead of cutting or fading: a picture that is small on one slide and large on the next grows smoothly. Their slides are planned together: the same pictures and words sit in different places and sizes from slide to slide, so every change of slide is a smooth transformation. SlidesDone has Morph templates in six families: business and strategy, pitch and investor, marketing and campaigns, product launch, technology, and education.' },
  { q: 'How do I make a Morph presentation?', a: 'Describe your topic to SlidesDone, choose Morph animation, and the AI writes the slides into a Morph template that fits the topic. Then present it: each press of the arrow key plays the Morph to the next slide. You can edit the words and pictures of every slide in your browser.' },
  { q: 'Which plans include Morph animation templates?', a: 'Morph animation templates are included with the Gold and Premium plans. The basic slide transitions (fade, slide, zoom, push and wipe) are available on every plan.' },
  { q: 'Can I choose which Morph template to use?', a: 'Yes. Each template suits certain topics, and you can pick the one you want. If you describe your topic and let SlidesDone choose, it picks the template that fits the subject best.' },
  { q: 'What is a Morph PPT?', a: 'A Morph PPT is a PowerPoint presentation that uses the Morph transition: objects that appear on two slides in a row glide, grow and change between them instead of cutting. With AI Morph in SlidesDone, the AI writes your slides into one of these Morph templates for you, on the Gold and Premium plans.' },
  { q: 'Do Morph presentations work in PowerPoint?', a: 'PowerPoint has its own Morph transition. In SlidesDone, the Morph plays in the presenter view and in shared links. When you export to PowerPoint, your slides, text and pictures come with you, and the Morph is written as the Morph transition PowerPoint itself uses, with matching objects paired up for it. It plays in PowerPoint 2019 and Microsoft 365; older versions and other apps show a simple fade instead.' },
]

export const MORPH_STEPS = [
  { title: 'Say what it is about', text: 'Describe your topic in a sentence or two, or add a document. SlidesDone works out what kind of presentation it is.' },
  { title: 'Choose Morph animation', text: 'Switch on Morph animation and pick a template, or let SlidesDone choose the one that fits your subject.' },
  { title: 'Present it', text: 'The AI writes the slides into the template. Present them and every slide change plays as one smooth movement. Edit any slide in your browser.' },
] as const

/** What makes a Morph deck different, in the order a reader asks. */
export const MORPH_POINTS = [
  { title: 'One object carries the story', text: 'A planet, a product or a headline stays on screen and changes size and place from slide to slide, so the audience follows it instead of starting again on every slide.' },
  { title: 'Slides are planned as one piece', text: 'In a Morph template the slides are designed together: what is hidden off the edge of one slide is what glides in on the next.' },
  { title: 'Words stay quiet', text: 'Bold type and big pictures do the moving. The sentences are short and sit at the edge, so the movement is never fighting the text.' },
  { title: 'Edit it like any other deck', text: 'Every word and picture on every slide can be changed in your browser. The movement between slides follows your edits.' },
] as const
