import { ArrowRight, BookOpen, FlaskConical, GraduationCap, School, ShieldCheck, Sparkles, Stethoscope, Wrench } from '@prompttoppt/ui/icons'
import type { Metadata } from 'next'
import Link from 'next/link'
import { designById } from '@prompttoppt/theme'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { JsonLd } from '@/components/seo/JsonLd'
import FaqSection from '@/components/sections/FaqSection'
import { LinkRow, MAKE_FROM_LINKS } from '@/components/sections/LinkRows'
import { SITE_URL } from '@/lib/env'
import { modified } from '@/lib/page-dates'
import { exportLine, loadPlanFacts, type PlanFacts } from '@/lib/plan-facts'
import { loadFreePlanLine } from '@/lib/plans'
import { APP_REF, SITE_REF, breadcrumbLd, withShare, type Faq } from '@/lib/seo'
import { topicOf } from '@/lib/template-seo'

/**
 * "AI PPT maker for students" (school, college, engineering, medical): the India and student searches in docs/seo/keyword-status-2026-12-17/KEYWORDS.md §6. Every
 * statement about the free plan comes from the plan data (lib/plan-facts.ts); downloading and presenting are on paid plans, and the page says so plainly.
 */
const PATH = '/ai-ppt-maker-for-students'

export const metadata: Metadata = withShare({
  title: 'Free AI PPT Maker for Students',
  description: 'Free AI PPT maker for students: make school, college, engineering and medical presentations from a topic, your notes or a PDF, and edit every slide online.',
  alternates: { canonical: PATH },
})

/** the templates a student is most likely to need, by id (named from the live data; a template that is gone is left out) */
const STUDENT_TEMPLATES = ['education-group-project', 'education-seminar', 'education-science-lab', 'education-capstone', 'education-thesis-defense', 'education-viva', 'case-studies-research-case', 'reports-research-report'] as const

const STEPS = [
  { title: 'Write the topic the way your teacher gave it', text: 'For example "Photosynthesis for class 10, 8 slides" or "Final-year project: solar water pump". Say the class, the length and who will listen.' },
  { title: 'Add your own material', text: 'Upload your notes, a chapter as a PDF, a Word file or a research paper, or paste a YouTube lecture transcript. The AI builds the slides from what that source says.' },
  { title: 'Pick a design or let the AI choose', text: 'Use a template from the education collection, or let the AI pick one that fits the subject. Light designs read best on a classroom projector.' },
  { title: 'Check every fact and number', text: 'Read each slide against your source. Change anything that is not exactly right, and add the references your teacher asks for.' },
  { title: 'Make it yours', text: 'Rewrite the words in your own voice, ask the AI for a shorter slide or a simpler explanation, and add your own diagrams and photos.' },
] as const

const COURSES = [
  { icon: School, title: 'School projects', text: 'Science, history, geography and language projects of 6 to 10 slides: a title, what you will cover, three to five main points with a picture each, and a summary. Keep one idea per slide and big text so the back row can read it.', ids: ['education-science-lab', 'education-group-project'] },
  { icon: GraduationCap, title: 'College seminars and assignments', text: 'A seminar or assignment talk usually runs 10 to 15 slides: the question, background, the main arguments or findings, a discussion slide and your references. Upload the paper or chapter you were given so the slides follow it.', ids: ['education-seminar', 'reports-research-report'] },
  { icon: Wrench, title: 'Engineering projects and reviews', text: 'Mini projects, final-year projects and design reviews follow the problem, objectives, literature, method or block diagram, results, cost and timeline, and future work. Add your own circuit or system diagram as a picture; the AI lays out the text and charts around it.', ids: ['education-capstone', 'education-thesis-defense'] },
  { icon: Stethoscope, title: 'Medical and nursing presentations', text: 'Case presentations and journal clubs follow the background, the case or study design, investigations or data, the result, and the learning points. Build the slides only from your case notes or the paper itself, and check every dose, value and claim against it: the AI must not be the source of clinical facts.', ids: ['case-studies-research-case', 'education-viva'] },
] as const

function faqsFor(f: PlanFacts | null): Faq[] {
  return [
    { q: 'Is there a free AI PPT maker for students?', a: `Yes. SlidesDone's free plan works for students as it does for everyone: you make and edit presentations with AI in your browser${f ? `, with ${f.freeSummary}` : ', with monthly credits, the full editor and Edit with AI'}. No card is needed. ${exportLine(f)} Presenting from SlidesDone and share links are on the paid plans too.` },
    { q: 'Can I make a PPT from my notes, a PDF or a YouTube lecture?', a: 'Yes. Upload your notes, a PDF, a Word file or a PowerPoint, add a web link, or paste a YouTube transcript, and the AI builds the slides from what that source says. Scanned, image-only PDFs are not read yet, so use a PDF with real text.' },
    { q: 'Is it all right to use AI for a school or college presentation?', a: 'It depends on your school or college: follow its rules on AI, and ask your teacher if you are not sure. Used well, the AI drafts the structure and the layout; the facts, the references and the final words should be checked and written by you.' },
    { q: 'Can I make the presentation in Hindi or another language?', a: 'Yes. Choose Hindi or one of 14 languages in the language picker, or choose Auto-detect and write your topic in any other language: the slides are written in the language of your request.' },
    { q: 'Which template is best for a project presentation?', a: 'For a group or class project, the Group Project template; for a final-year or capstone project, the Capstone Project template; for a thesis or a viva, the Thesis Defense and Viva templates. All are in the free education collection, and the AI can rewrite any of them for your topic.' },
  ]
}

export default async function StudentsPage() {
  const [facts, freeLine] = await Promise.all([loadPlanFacts(), loadFreePlanLine()])
  const faqs = faqsFor(facts)
  const name = (id: string) => { const d = designById(id); return d ? (topicOf(d) ?? d.name) : null }
  const templates = STUDENT_TEMPLATES.flatMap((id) => { const n = name(id); return n ? [[`${n} template`, `/templates/${id}`] as const] : [] })
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <JsonLd data={breadcrumbLd([['Home', '/'], ['AI PPT maker', '/ai-ppt-maker'], ['For students', PATH]])} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebPage', '@id': `${SITE_URL}${PATH}#page`, name: 'Free AI PPT Maker for Students', url: `${SITE_URL}${PATH}`, ...modified(PATH), inLanguage: 'en', isPartOf: SITE_REF, about: APP_REF, audience: { '@type': 'EducationalAudience', educationalRole: 'student' } }} />
      <Header />
      <main>
        <section className="bg-gradient-to-b from-[#f8f9fc] to-[#f0f4f8] border-b-2 border-foreground px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[880px] mx-auto text-center">
            <nav aria-label="Breadcrumb" className="tap-pad text-sm font-medium text-[#475569]"><Link href="/" className="underline">Home</Link> › <Link href="/ai-ppt-maker" className="underline">AI PPT maker</Link> › <span aria-current="page">For students</span></nav>
            <h1 className="mt-4 font-heading font-extrabold text-4xl md:text-5xl leading-[1.05] text-foreground">AI PPT maker for students: school, college, engineering and medical presentations</h1>
            <p className="mt-5 text-lg leading-7 font-medium text-[#475569] max-w-[720px] mx-auto">
              SlidesDone is a free AI PPT maker that students can use for class presentations, seminars and project reviews. Type your topic or upload your notes, and the AI writes the slides, picks a design and lays out text, pictures and charts. You edit every slide in your browser, on a laptop or a phone.
            </p>
            {freeLine && <p data-testid="free-plan-line" className="mt-5 inline-flex items-start gap-2 rounded-xl border-2 border-foreground bg-white px-4 py-2 text-sm font-bold text-slate-700 text-start"><Sparkles aria-hidden size={16} className="mt-0.5 shrink-0 text-primary" />{freeLine}</p>}
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/signup" className="inline-flex items-center gap-2 bg-primary text-white font-heading font-extrabold px-6 py-3 rounded-lg border-2 border-foreground shadow-solid">Make a free presentation <ArrowRight aria-hidden size={18} /></Link>
              <Link href="/free-templates/education-presentation-templates" className="inline-flex items-center gap-2 bg-white text-foreground font-heading font-extrabold px-6 py-3 rounded-lg border-2 border-foreground">Education templates</Link>
            </div>
          </div>
        </section>

        <section aria-labelledby="free-h" className="px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[860px] mx-auto">
            <h2 id="free-h" className="font-heading font-extrabold text-2xl md:text-3xl text-foreground">What a student gets for free</h2>
            <p className="mt-4 text-[#475569] leading-7">
              The free plan is the same for students as for everyone, and it does not end after a trial.{' '}
              {facts ? <>Every month it gives you {facts.freeSummary}. </> : <>It gives you monthly credits, the full editor and Edit with AI. </>}
              Credits pay for the AI work: writing a deck and asking the AI to change slides. Editing by hand uses no credits, so you can rework a deck as often as you like.
            </p>
            <ul className="mt-6 grid gap-4 md:grid-cols-2">
              <li className="rounded-2xl border-2 border-foreground bg-white p-5"><h3 className="font-heading font-extrabold text-lg">Free</h3><p className="mt-2 text-[#475569] leading-6">Making decks with AI from a topic or your own files, the free templates, editing every slide in your browser, and Edit with AI to rewrite, shorten or simplify a slide.</p></li>
              <li className="rounded-2xl border-2 border-foreground bg-white p-5"><h3 className="font-heading font-extrabold text-lg">On paid plans</h3><p className="mt-2 text-[#475569] leading-6">{exportLine(facts)} Presenting from SlidesDone, share links, longer decks and AI pictures are on the paid plans as well. The <Link href="/pricing" className="text-primary font-semibold underline">pricing page</Link> shows each plan.</p></li>
            </ul>
            <p className="mt-6 text-[#475569] leading-7">
              Want a file to download straight away? The <Link href="/free-ppt-templates" className="text-primary font-semibold underline">free PPT templates to download</Link> come as an editable .pptx with no account, ready to fill in yourself in PowerPoint.
            </p>
          </div>
        </section>

        <section aria-labelledby="how-h" className="bg-white border-y-2 border-foreground px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[1000px] mx-auto">
            <h2 id="how-h" className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">How to make a class presentation with AI</h2>
            <ol className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.title} className="rounded-2xl border-2 border-foreground bg-[#f8f9fc] p-6">
                  <span className="grid place-items-center w-10 h-10 rounded-xl bg-secondary border-2 border-foreground font-heading font-extrabold">{i + 1}</span>
                  <h3 className="mt-4 font-heading font-extrabold text-lg">{s.title}</h3>
                  <p className="mt-2 text-[#475569] leading-6">{s.text}</p>
                </li>
              ))}
            </ol>
            <LinkRow id="students-tools" title="Start from what you already have" links={MAKE_FROM_LINKS} className="mt-10" />
          </div>
        </section>

        <section aria-labelledby="course-h" className="px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[1000px] mx-auto">
            <h2 id="course-h" className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">Presentations for school, college, engineering and medical students</h2>
            <ul className="mt-8 grid gap-5 md:grid-cols-2">
              {COURSES.map((c) => (
                <li key={c.title} className="rounded-2xl border-2 border-foreground bg-white p-6">
                  <div className="flex items-center gap-3"><c.icon aria-hidden size={24} className="text-primary shrink-0" /><h3 className="font-heading font-extrabold text-lg">{c.title}</h3></div>
                  <p className="mt-3 text-[#475569] leading-6">{c.text}</p>
                  <p className="mt-3 text-sm font-semibold text-foreground">Try: {c.ids.flatMap((id, i) => { const n = name(id); return n ? [<span key={id}>{i > 0 ? ' · ' : ''}<Link href={`/templates/${id}`} className="text-primary underline">{n}</Link></span>] : [] })}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="right-h" className="px-5 md:px-10 pb-14 md:pb-20">
          <div className="max-w-[860px] mx-auto rounded-2xl border-2 border-foreground bg-white p-6 md:p-8">
            <div className="flex items-center gap-3"><ShieldCheck aria-hidden size={26} className="text-primary shrink-0" /><h2 id="right-h" className="font-heading font-extrabold text-2xl text-foreground">Using AI for coursework the right way</h2></div>
            <ul className="mt-4 flex flex-col gap-3 text-[#475569] leading-7">
              <li><b className="text-foreground">Follow your school&apos;s rules.</b> Some teachers welcome AI for slides, some do not. When in doubt, ask, and say that you used it.</li>
              <li><b className="text-foreground">Give it your sources.</b> A deck built from your own notes or the set reading says what your course says. A deck from a one-line topic needs more checking.</li>
              <li><b className="text-foreground">Check every fact.</b> Read each slide against the source before you present. You are the one answering the questions afterwards.</li>
              <li><b className="text-foreground">Speak in your own words.</b> Keep the slides short and put the explanation in what you say. The presenter notes are a starting point, not a script.</li>
            </ul>
          </div>
        </section>

        <section aria-labelledby="tpl-h" className="bg-white border-y-2 border-foreground px-5 md:px-10 py-14 md:py-16">
          <div className="max-w-[1000px] mx-auto">
            <div className="flex items-center gap-3"><BookOpen aria-hidden size={24} className="text-primary shrink-0" /><h2 id="tpl-h" className="font-heading font-extrabold text-2xl md:text-3xl text-foreground">Templates for student presentations</h2></div>
            <p className="mt-3 text-[#475569] leading-7">Each one already has the order a teacher or panel expects. Open it, then let the AI rewrite it for your topic. See every design in the <Link href="/free-templates/education-presentation-templates" className="text-primary font-semibold underline">free education presentation templates</Link>.</p>
            <LinkRow id="students-templates" title="Popular with students" links={templates} className="mt-6" />
            <p className="mt-8 flex items-start gap-2 text-[#475569] leading-7"><FlaskConical aria-hidden size={18} className="mt-1 shrink-0 text-primary" /><span>Writing in Hindi or Hinglish? Read <Link href="/ai-se-ppt-kaise-banaye" className="text-primary font-semibold underline">AI se PPT kaise banaye</Link>, a step-by-step guide for phone and laptop. Everyone else: the <Link href="/ai-ppt-maker" className="text-primary font-semibold underline">free AI PPT maker</Link> page explains the whole tool.</span></p>
          </div>
        </section>

        <FaqSection faqs={faqs} more />
      </main>
      <Footer />
    </div>
  )
}
