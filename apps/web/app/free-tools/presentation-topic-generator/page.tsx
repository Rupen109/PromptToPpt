import Link from 'next/link'
import type { Metadata } from 'next'
import { withShare } from '@/lib/seo'
import { TopicIdeaList } from '@/components/free-tools/TopicIdeaList'
import { TopicTool } from '@/components/free-tools/TopicTool'
import { ToolShell } from '@/components/free-tools/ToolShell'
import { EXAMPLE_TOPICS } from '@/lib/topic-ideas'

export const metadata: Metadata = withShare({
  title: 'Presentation Topic Generator: 20 Free AI Ideas',
  description: 'Presentation topic generator: type a subject, pick school, college or work, and get 20 fresh topic ideas with an angle each. Any one becomes a PPT in a click.',
  alternates: { canonical: '/free-tools/presentation-topic-generator' },
})

/** The example lists are drawn on the server (readable without JavaScript); the worked example is a real answer of the tool (17 December 2026). Statements are kept equal to the tool by free-tool-pages.test.ts. */
export default function Page() {
  return (
    <ToolShell
      path="/free-tools/presentation-topic-generator"
      title="Presentation Topic Generator: Free AI Topic Ideas"
      intro="This presentation topic generator gives you 20 fresh ideas for any subject, made for your class, your college stream or your team at work. Each idea comes with the angle that makes it worth presenting, and one click turns it into a designed PPT."
      highlights={['No sign-up', '20 ideas a list', 'School, college or work', 'Local to your country', 'One click to a deck']}
      stepsTitle="How to find a presentation topic with AI"
      steps={[
        { title: 'Type your subject', text: 'A word or a few: “renewable energy”, “the Mughal Empire”, “customer service”. Then say who is listening: a school class, a college stream, a team at work, or anyone.' },
        { title: 'Get 20 topic ideas', text: 'Each idea is a specific title, a one-line angle that says what the talk shows, and its kind: informative, persuasive, case study, how-to, debate, research, comparison or story.' },
        { title: 'Make it a PPT', text: 'Click “Make this PPT” on the idea you like: the editor opens with the topic, its angle and your audience filled in, and builds a designed, editable deck.' },
      ]}
      examples={<>
        <h2 className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">What are good presentation topics for students?</h2>
        <p className="mt-4 text-base leading-7 font-medium text-[#475569] text-center max-w-[760px] mx-auto">A good topic is narrow enough to explain in the time you have, and gives your audience a reason to listen. Here are some ideas for each audience, written by our team; the generator above makes fresh ones for your own subject. Any of them becomes a deck with “Make this PPT”. Want whole lists? See the <Link href="/ppt-topics" className="font-bold text-primary underline">PPT topic lists</Link>: easy, funny, seminar, science, IT and Hindi.</p>
        <div className="mt-10 flex flex-col gap-12">
          {EXAMPLE_TOPICS.map((g) => (
            <div key={g.id} id={g.id}>
              <h2 className="font-heading font-extrabold text-xl md:text-2xl text-foreground">{g.heading}</h2>
              <p className="mt-2 mb-5 text-sm leading-6 font-medium text-[#475569]">{g.intro}</p>
              <TopicIdeaList ideas={g.ideas} ctx={g.ctx} label={g.heading} />
            </div>
          ))}
        </div>
      </>}
      guide={[
        {
          title: 'How does the presentation topic generator work?',
          paragraphs: [
            'You give it a subject and an audience. It suggests 20 presentation topics that fit both: for a school class it keeps to what students of that age study and can research; for a college stream it reaches the depth a seminar expects; for work it turns the subject into the questions colleagues and managers care about. Add a country and about half of the ideas become local, built on that country’s well-known institutions, industries, places and events.',
            'It is told to skip the tired titles everyone picks and to make every idea specific enough for a talk of 8 to 12 slides. Each idea gets a kind, so you can see at a glance which ones argue a point, which ones explain, and which ones tell a story. “20 more ideas” asks again without repeating the ones already on screen.',
          ],
          note: 'Last updated 17 December 2026.',
        },
        {
          title: 'A worked example: one subject, five of the 20 ideas',
          paragraphs: ['The subject “water”, for College with “Civil engineering” as the stream and India as the country. Five of the 20 ideas the generator returned, in about four seconds:'],
          table: {
            head: ['Topic', 'Angle', 'Kind'],
            rows: [
              ['Can permeable pavements solve urban flooding in Indian metropolitan cities', 'This presentation evaluates the feasibility of replacing traditional asphalt with porous materials to manage monsoon runoff in dense urban environments.', 'Research'],
              ['Comparing traditional stepwells with modern concrete rainwater harvesting tanks', 'This analysis contrasts ancient hydraulic engineering wisdom with contemporary design to optimize groundwater recharge in arid regions.', 'Comparison'],
              ['Engineering challenges in the Namami Gange river cleaning mission', 'The presentation explores the technical difficulties of industrial effluent diversion and large-scale water treatment along the Ganges river basin.', 'Case study'],
              ['Is desalination a viable water security strategy for coastal India', 'This debate weighs the high energy costs and environmental impacts of brine discharge against the necessity of potable water production.', 'Debate'],
              ['The impact of groundwater extraction on foundation settlement in cities', 'This presentation explores the correlation between falling water tables and the structural subsidence of heavy civil infrastructure in urban areas.', 'Story'],
            ],
          },
          note: 'A real answer of the tool on 17 December 2026: five ideas copied as they came.',
        },
        {
          title: 'How do I choose a good presentation topic?',
          points: [
            'Pick what you can explain, not what sounds big. “How a metro line is planned” makes a clearer talk than “Urban transport”.',
            'Start from a question. A title that asks something (“Why do EV batteries lose range in the cold?”) gives your talk a beginning and an answer.',
            'Match the time. Five minutes holds one idea; fifteen minutes holds a short argument with examples.',
            'Check you can find sources. Before you commit, look for two or three reliable sources on the topic: your textbook, a government site, a well-known publication.',
            'Choose what you care about. Audiences notice when a presenter is interested, and it makes rehearsing easier.',
          ],
        },
        {
          title: 'Who uses a presentation topic generator?',
          points: [
            'School students choosing a topic for a class presentation, a project or an assembly talk.',
            'College students who need a seminar topic for engineering, science, commerce or the arts.',
            'Teachers setting presentation topics for a class, with a different topic for every group.',
            'Professionals preparing a lunch-and-learn, a team update, a conference talk or an interview presentation.',
          ],
        },
        {
          title: 'Limits, honestly',
          points: [
            'Ideas, not research. The generator suggests titles and angles; the facts in your talk must come from your own sources. It is told never to put figures or quotations in a title or an angle.',
            'Country ideas use well-known things only. Check names, programmes and dates before you build a talk on them.',
            '20 ideas a list, and up to 60 on screen with “20 more ideas”.',
            'Without an account: a few lists a day, so the tool stays free for everyone. Signed in, each list of 20 uses a couple of credits, shown with the result.',
            'We do not keep your subject after the ideas are written, and we do not train models on it.',
          ],
        },
      ]}
      checkedOn="17 December 2026"
      faqs={[
        { q: 'Is the presentation topic generator free?', a: 'Yes. You can get lists of 20 ideas without an account, a few lists a day. Signed-in users pay a couple of credits a list.' },
        { q: 'Can it suggest topics for my class or college stream?', a: 'Yes. Choose School and your class, College and your stream or course, or Work and your field. The ideas follow the level you give.' },
        { q: 'What are some easy presentation topics for students?', a: 'Topics with one clear question and sources you can find: how something works (a pulse oximeter, a UPI payment), why something happens (leaves changing colour), or a short debate (should homework be optional on weekends?). See the examples on this page.' },
        { q: 'Can I get topics about my country?', a: 'Yes. Type your country and about half of the 20 ideas will be about it. Check any names and dates before you present.' },
        { q: 'How do I turn a topic into a presentation?', a: 'Click “Make this PPT” under the idea. The SlidesDone editor opens with the topic, its angle and your audience filled in, and builds an editable deck you can change, present or download. Making the deck uses the free plan’s credits.' },
        { q: 'Will I get the same ideas twice?', a: 'Not in one session: “20 more ideas” sends the titles already shown so the next 20 are new. Asking again later for the same subject can give different ideas.' },
        { q: 'Which languages does it write in?', a: 'The language you pick at the top of the page, or the language of your subject if you pick none.' },
      ]}
      related={[
        { href: '/free-tools/presentation-outline-generator', label: 'Presentation outline generator' },
        { href: '/free-tools/speaker-notes-generator', label: 'AI speaker notes generator' },
        { href: '/free-tools/ppt-summarizer', label: 'PPT summarizer' },
        { href: '/free-tools/text-to-ppt', label: 'Text to PPT' },
        { href: '/ai-ppt-maker', label: 'Free AI PPT maker' },
        { href: '/free-templates/education-presentation-templates', label: 'Free education presentation templates' },
      ]}
    >
      <TopicTool />
    </ToolShell>
  )
}
