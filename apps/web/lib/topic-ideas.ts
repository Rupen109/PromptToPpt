import type { TopicIdea } from '@prompttoppt/api-client'

/**
 * Presentation topic ideas, one shape everywhere: the AI topic generator's answer (services/api free-tools/topic-ideas.ts) and the written topic lists (the examples on
 * /free-tools/presentation-topic-generator now, the "PPT topics" pages next) are lists of TopicIdea, drawn by components/free-tools/TopicIdeaList.tsx, and each
 * "Make this PPT" hands the editor the prompt from ideaPrompt(). Plain data and functions (node --test runs this file).
 */
export type { TopicIdea }
export type TopicType = TopicIdea['type']
export type TopicAudience = 'school' | 'college' | 'work' | 'general'
/** who the topics are for, as the generator was asked (a written list states its own) */
export interface TopicContext { audience: TopicAudience; level?: string; country?: string; /** the language the deck must be written in, when the topic is not English ('Hindi'): said in the prompt, so the deck follows it */ language?: string }

export const TOPIC_TYPE_LABEL: Record<TopicType, string> = {
  informative: 'Informative', persuasive: 'Persuasive', 'case-study': 'Case study', 'how-to': 'How-to', debate: 'Debate', research: 'Research', comparison: 'Comparison', story: 'Story',
}
const AUDIENCE_WORDS: Record<TopicAudience, string> = { school: 'school students', college: 'college students', work: 'colleagues at work', general: 'a general audience' }

/** the words the editor starts the deck from (the API caps a prompt at 4000 characters; this stays far below) */
export function ideaPrompt(idea: TopicIdea, ctx: TopicContext): string {
  const who = `${AUDIENCE_WORDS[ctx.audience]}${ctx.level ? ` (${ctx.level})` : ''}${ctx.country ? ` in ${ctx.country}` : ''}`
  return `Create a presentation on "${idea.title}". ${idea.angle} It is for ${who}. Make it a ${TOPIC_TYPE_LABEL[idea.type].toLowerCase()} presentation with a clear opening, one idea per slide and a strong close.${ctx.language ? ` Write the whole presentation in ${ctx.language}.` : ''}`
}

/**
 * Example topics shown on the page itself (server-drawn, readable without JavaScript), one group per audience. Written by hand: specific questions a presenter can
 * build 8 to 12 slides on, with no figures that would need a source.
 */
export const EXAMPLE_TOPICS: { id: string; heading: string; intro: string; ctx: TopicContext; ideas: TopicIdea[] }[] = [
  {
    id: 'school', heading: 'Presentation topics for school students', intro: 'For classes 6 to 10: topics a student can research from the textbook and the library, and explain to classmates in five to eight minutes.',
    ctx: { audience: 'school', level: 'Classes 6 to 10' },
    ideas: [
      { title: 'Why do leaves change colour before they fall?', angle: 'Follows chlorophyll through the seasons and shows which colours were hiding in the leaf all along.', type: 'informative' },
      { title: 'How a bill becomes a law in our country', angle: 'Walks one imaginary bill through both houses so the steps in the civics chapter feel real.', type: 'how-to' },
      { title: 'Should homework be optional on weekends?', angle: 'Weighs rest, practice and fairness, and ends with a proposal the class can vote on.', type: 'debate' },
      { title: 'The journey of a glass of tap water', angle: 'Traces water from the river or well to the tap, and where it goes after the drain.', type: 'story' },
      { title: 'Volcanoes and earthquakes: two faces of moving plates', angle: 'Uses one diagram of the plates to explain both, and what people living near them do to stay safe.', type: 'comparison' },
      { title: 'How the internet reaches your phone', angle: 'Follows one message from your thumb through towers, cables under the sea and back.', type: 'informative' },
    ],
  },
  {
    id: 'college-engineering', heading: 'PPT topics for engineering students', intro: 'For seminars and technical presentations in B.Tech and B.E. courses: current enough to be interesting, narrow enough to explain properly.',
    ctx: { audience: 'college', level: 'Engineering' },
    ideas: [
      { title: 'Digital twins for predicting machine breakdowns', angle: 'Shows how a live software copy of a machine flags wear before it stops a production line.', type: 'informative' },
      { title: 'Why EV batteries lose range in cold weather', angle: 'Explains the chemistry of a cold cell and the heating tricks makers use to win the range back.', type: 'research' },
      { title: 'Rainwater harvesting design for a college campus', angle: 'Sizes a simple system for roofs and grounds, and shows what it would take to build one here.', type: 'case-study' },
      { title: 'Edge computing versus the cloud for smart factories', angle: 'Compares speed, cost and reliability, and says which jobs belong on each.', type: 'comparison' },
      { title: 'How a UPI payment travels from your phone to the shop’s bank', angle: 'Follows one payment through the apps, the banks and the switch in between.', type: 'how-to' },
      { title: 'Should every engineer learn to write code?', angle: 'Argues both sides with examples from civil, mechanical and electrical work, then takes a position.', type: 'debate' },
    ],
  },
  {
    id: 'college-business', heading: 'Presentation topics for commerce, management and business students', intro: 'For B.Com, BBA and MBA classes, case discussions and group presentations.',
    ctx: { audience: 'college', level: 'Commerce and management' },
    ideas: [
      { title: 'How quick-commerce changed the neighbourhood kirana store', angle: 'Looks at what small shops lost, what they copied, and which ones are thriving anyway.', type: 'case-study' },
      { title: 'Subscription or one-time price: which keeps customers longer?', angle: 'Compares the two models with familiar products and ends with when each one wins.', type: 'comparison' },
      { title: 'Why some brands refuse to discount', angle: 'Explains how a never-on-sale price protects margin and image, and when it backfires.', type: 'persuasive' },
      { title: 'Reading a company\'s annual report in ten minutes', angle: 'A practical route through the pages that matter most to an investor or a job seeker.', type: 'how-to' },
      { title: 'The real cost of a free delivery', angle: 'Breaks down who pays for "free" delivery and how companies make the numbers work.', type: 'informative' },
      { title: 'Should startups hire generalists or specialists first?', angle: 'Sets out the trade-offs at each stage of a young company and lands on a clear answer.', type: 'debate' },
    ],
  },
  {
    id: 'college-science', heading: 'Presentation topics for science and medical students', intro: 'For B.Sc, nursing, pharmacy and MBBS seminars: topics with a clear mechanism to explain.',
    ctx: { audience: 'college', level: 'Science and medicine' },
    ideas: [
      { title: 'How antibiotic resistance spreads between bacteria', angle: 'Explains plasmids and gene transfer, and why finishing a course of antibiotics matters.', type: 'informative' },
      { title: 'Sleep and memory: what happens in the brain overnight', angle: 'Connects the stages of sleep to how the day\'s learning is stored.', type: 'research' },
      { title: 'mRNA vaccines versus traditional vaccines', angle: 'Compares how each trains the immune system, how they are made and stored.', type: 'comparison' },
      { title: 'Microplastics: from the bottle to the bloodstream', angle: 'Follows a plastic fragment through water, food and the body, and what research is still unsure about.', type: 'story' },
      { title: 'How a pulse oximeter reads oxygen through the skin', angle: 'Explains the light, the sensor and the limits of the reading in plain physics.', type: 'how-to' },
      { title: 'Should junk-food advertising to children be banned?', angle: 'Weighs the evidence on habits and health against free choice, and proposes a middle path.', type: 'debate' },
    ],
  },
  {
    id: 'work', heading: 'Presentation topics for work and meetings', intro: 'For team meetings, lunch-and-learn sessions, interviews and town halls.',
    ctx: { audience: 'work' },
    ideas: [
      { title: 'What our customers asked us most this quarter', angle: 'Turns support questions into three product and process changes the team can own.', type: 'research' },
      { title: 'Writing emails people actually answer', angle: 'Five habits for subject lines, first sentences and clear asks, with before-and-after examples.', type: 'how-to' },
      { title: 'Meetings we could replace with a document', angle: 'Sorts recurring meetings by purpose and proposes which ones become written updates.', type: 'persuasive' },
      { title: 'A project that failed and what it taught us', angle: 'An honest retrospective: what we assumed, what happened, and what we do differently now.', type: 'story' },
      { title: 'Build or buy: choosing our next internal tool', angle: 'Compares cost, time and control for both routes and recommends one.', type: 'comparison' },
      { title: 'Onboarding a new hire in their first two weeks', angle: 'A day-by-day plan that gets a new colleague contributing sooner.', type: 'how-to' },
    ],
  },
]
