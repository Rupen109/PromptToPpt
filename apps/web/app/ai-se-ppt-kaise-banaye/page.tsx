import { ArrowRight, Languages, Laptop, Lightbulb, Smartphone, Sparkles } from '@prompttoppt/ui/icons'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { JsonLd } from '@/components/seo/JsonLd'
import FaqSection from '@/components/sections/FaqSection'
import { LinkRow } from '@/components/sections/LinkRows'
import { SITE_URL } from '@/lib/env'
import { modified } from '@/lib/page-dates'
import { loadPlanFacts, type PlanFacts } from '@/lib/plan-facts'
import { SITE_REF, APP_REF, breadcrumbLd, withShare, type Faq } from '@/lib/seo'

/**
 * "AI se PPT kaise banaye" in Hinglish (Hindi in the Latin alphabet), for the India searches in docs/seo/keyword-status-2026-12-17/KEYWORDS.md §6 ("ppt kaise banaye",
 * "mobile se", "phone se", "ai se"). The site has one root layout with <html lang="en">, so the page's own content carries lang="hi-Latn" on <main>; its hreflang says hi.
 * Free-plan facts come from the plan data (lib/plan-facts.ts), the phone advice from the editor's own phone note (apps/editor PhoneEditNote).
 */
const PATH = '/ai-se-ppt-kaise-banaye'

export const metadata: Metadata = withShare({
  title: 'AI se PPT Kaise Banaye: Free Step by Step Guide',
  description: 'AI se PPT kaise banaye, step by step: topic likhiye ya PDF daaliye aur AI slides bana deta hai. Mobile se ya laptop se, free plan par. Poori guide yahan.',
  alternates: { canonical: PATH, languages: { hi: PATH } },
  openGraph: { locale: 'hi_IN' },
})

const STEPS = [
  { title: 'SlidesDone kholiye aur free account banaiye', text: 'Browser me slidesdone.app kholiye (phone ya laptop, dono chalega) aur Google, Microsoft ya email se sign up kijiye. Koi app install nahi karni, aur card nahi chahiye.' },
  { title: 'Apna topic likhiye', text: 'Ek-do line me bataiye PPT kis baare me hai, kiske liye hai aur kitni slides chahiye. Jaise: "Class 10 ke liye photosynthesis par 8 slides" ya "College seminar: solar energy ke fayde".' },
  { title: 'Chahein to apni file daaliye', text: 'Notes, PDF, Word, Excel ya PowerPoint file, website link, ya YouTube video ka transcript add kijiye. AI usi source se slides banata hai, isliye PPT wahi kehti hai jo aapki file kehti hai.' },
  { title: 'Language chuniye', text: 'Hindi, English ya language picker ki 14 languages me se koi bhi chuniye. Hinglish me likhna hai to Auto-detect chuniye aur topic Hinglish me hi likhiye.' },
  { title: 'Create dabaiye', text: 'AI har slide ka title aur points likhta hai, topic ke hisaab se template chunta hai, aur text, pictures, charts aur tables ko slide par sajata hai.' },
  { title: 'Har slide check kijiye', text: 'Har fact, number aur naam apni book ya source se milaiye. Jo galat ho, use badal dijiye. Presentation aapki hai, sawal aapse hi poochhe jaayenge.' },
  { title: 'Edit with AI se sudhaariye', text: 'Kisi slide ko chhota, aasaan ya zyada formal banwana ho to AI ko simple shabdon me bataiye, jaise "is slide ko 3 points me kar do". Hath se bhi har text, rang aur picture badal sakte hain.' },
] as const

const TIPS = [
  'Ek slide, ek baat: har slide par sirf ek idea rakhiye.',
  'Har slide par 3 se 5 points kaafi hain; poori explanation bolkar dijiye.',
  'Font bada rakhiye taaki last bench tak padha ja sake.',
  'Projector par light background wala template zyada saaf dikhta hai.',
  'Number ho to chart banaiye; chart ka title nateeja batae, jaise "Sales 20% badhi".',
  'Shuru me agenda aur aakhir me summary slide zaroor rakhiye.',
  'References aakhri slide par likhiye, khaaskar college aur project PPT me.',
  'Present karne se pehle ek baar zor se bolkar practice kijiye.',
] as const

/** what the free plan gives, in Hinglish, from the plan data */
function freeHinglish(f: PlanFacts | null): string {
  if (!f) return 'Free plan par har mahine credits milte hain, poora editor aur Edit with AI bhi.'
  const decks = f.decks ? `${f.decks} decks (har deck me ${f.slides} slides tak)` : `${f.slides} slides tak ke decks`
  return `Free plan par har mahine ${f.credits} credits milte hain: ${decks}, poora editor${f.aiEdits ? ' aur Edit with AI' : ''}.`
}
function downloadHinglish(f: PlanFacts | null): string {
  if (f?.freeExports) return 'Free plan par bhi PPT download hoti hai.'
  return `PPT (.pptx) ya PDF file download karna paid plans par hai${f?.exportFrom ? `, ${f.exportFrom} plan se` : ''}.`
}

function faqsFor(f: PlanFacts | null): Faq[] {
  return [
    { q: 'Kya AI se PPT free me ban sakti hai?', a: `Haan. SlidesDone par PPT banana aur edit karna free plan par free hai. ${freeHinglish(f)} ${downloadHinglish(f)} Present karna aur share link bhi paid plans par hain.` },
    { q: 'Mobile se PPT kaise banaye?', a: 'Phone ke browser me slidesdone.app kholiye, sign up kijiye, topic likhiye aur Create dabaiye. Koi app nahi chahiye. Phone par slides dekhna aur Edit with AI se badalna aasaan hai; boxes ko khinchna aur size badalna laptop ya tablet par zyada aaram se hota hai.' },
    { q: 'Kya Hindi me PPT ban sakti hai?', a: 'Haan. Language picker me Hindi chuniye, slides Hindi me likhi jaayengi. Hinglish ya kisi aur language ke liye Auto-detect chuniye aur topic usi language me likhiye.' },
    { q: 'Kya PDF ya notes se PPT ban sakti hai?', a: 'Haan. PDF, Word, Excel, PowerPoint, text file, website link ya YouTube transcript daaliye, AI usi se slides banata hai. Sirf photo wale (scanned) PDF abhi nahi padhe jaate, isliye text wala PDF use kijiye.' },
    { q: 'Kya PPT ko PowerPoint me edit kar sakte hain?', a: `Haan, download karne ke baad. Har slide asli text boxes, shapes, charts aur tables se bani hoti hai, isliye .pptx file PowerPoint me poori editable rehti hai. ${downloadHinglish(f)}` },
  ]
}

export default async function AiSePptPage() {
  const facts = await loadPlanFacts()
  const faqs = faqsFor(facts)
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <JsonLd data={breadcrumbLd([['Home', '/'], ['AI PPT maker', '/ai-ppt-maker'], ['AI se PPT kaise banaye', PATH]])} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebPage', '@id': `${SITE_URL}${PATH}#page`, name: 'AI se PPT kaise banaye', url: `${SITE_URL}${PATH}`, ...modified(PATH), inLanguage: 'hi', isPartOf: SITE_REF, about: APP_REF }} />
      <Header />
      <main lang="hi-Latn">
        <section className="bg-gradient-to-b from-[#f8f9fc] to-[#f0f4f8] border-b-2 border-foreground px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[880px] mx-auto text-center">
            <nav aria-label="Breadcrumb" className="tap-pad text-sm font-medium text-[#475569]" lang="en"><Link href="/" className="underline">Home</Link> › <Link href="/ai-ppt-maker" className="underline">AI PPT maker</Link> › <span aria-current="page" lang="hi-Latn">AI se PPT kaise banaye</span></nav>
            <h1 className="mt-4 font-heading font-extrabold text-4xl md:text-5xl leading-[1.05] text-foreground">AI se PPT kaise banaye: mobile aur laptop par, step by step</h1>
            <p className="mt-5 text-lg leading-7 font-medium text-[#475569] max-w-[720px] mx-auto">
              AI se PPT banane ke liye SlidesDone kholiye, apna topic likhiye (ya PDF, Word file ya notes daaliye) aur Create dabaiye. AI har slide likhta hai, design chunta hai aur ek editable presentation bana deta hai. PPT banana aur edit karna free plan par free hai; file download karna paid plans par hai.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/signup" className="inline-flex items-center gap-2 bg-primary text-white font-heading font-extrabold px-6 py-3 rounded-lg border-2 border-foreground shadow-solid">Free me PPT banaiye <ArrowRight aria-hidden size={18} /></Link>
              <Link href="/templates" className="inline-flex items-center gap-2 bg-white text-foreground font-heading font-extrabold px-6 py-3 rounded-lg border-2 border-foreground">Templates dekhiye</Link>
            </div>
          </div>
        </section>

        <section aria-labelledby="steps-h" className="px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[1000px] mx-auto">
            <h2 id="steps-h" className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">AI se PPT banane ke 7 steps</h2>
            <ol className="mt-8 grid gap-5 md:grid-cols-2">
              {STEPS.map((s, i) => (
                <li key={s.title} className="rounded-2xl border-2 border-foreground bg-white p-6">
                  <div className="flex items-center gap-3"><span className="grid place-items-center w-10 h-10 shrink-0 rounded-xl bg-secondary border-2 border-foreground font-heading font-extrabold">{i + 1}</span><h3 className="font-heading font-extrabold text-lg">{s.title}</h3></div>
                  <p className="mt-3 text-[#475569] leading-6">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="phone-h" className="bg-white border-y-2 border-foreground px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[1000px] mx-auto grid gap-8 md:grid-cols-2">
            <div>
              <div className="flex items-center gap-3"><Smartphone aria-hidden size={26} className="text-primary shrink-0" /><h2 id="phone-h" className="font-heading font-extrabold text-2xl text-foreground">Mobile se PPT kaise banaye (phone se)</h2></div>
              <p className="mt-4 text-[#475569] leading-7">SlidesDone phone ke browser me hi chalta hai, koi app download nahi karni. Chrome ya Safari me slidesdone.app kholiye, sign up kijiye, topic likhiye aur Create dabaiye. PPT ban jaane ke baad aap phone par saari slides dekh sakte hain aur Edit with AI se koi bhi slide badal sakte hain, jaise “is slide ko Hindi me likh do” ya “points chhote kar do”.</p>
              <p className="mt-3 text-[#475569] leading-7">Chhoti screen par boxes ko ungli se khinchna aur size badalna thoda mushkil hota hai. Isliye design ka baarik kaam laptop ya tablet par kijiye; wahi account, wahi PPT, sab save rehta hai.</p>
            </div>
            <div>
              <div className="flex items-center gap-3"><Laptop aria-hidden size={26} className="text-primary shrink-0" /><h2 className="font-heading font-extrabold text-2xl text-foreground">Free plan me kya milta hai</h2></div>
              <p className="mt-4 text-[#475569] leading-7">{freeHinglish(facts)} Credits AI ke kaam me lagte hain, jaise poori PPT likhna ya AI se slide badalwana. Hath se edit karne me koi credit nahi lagta.</p>
              <p className="mt-3 text-[#475569] leading-7">{downloadHinglish(facts)} Present karna aur share link bhi paid plans par hain. Turant file chahiye? <Link href="/free-ppt-templates" className="text-primary font-semibold underline">Free PPT templates download</Link> kijiye: ye bina account ke editable .pptx file me milte hain. Sab plans <Link href="/pricing" className="text-primary font-semibold underline">pricing page</Link> par hain.</p>
            </div>
          </div>
        </section>

        <section aria-labelledby="hindi-h" className="px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[860px] mx-auto">
            <div className="flex items-center gap-3"><Languages aria-hidden size={26} className="text-primary shrink-0" /><h2 id="hindi-h" className="font-heading font-extrabold text-2xl md:text-3xl text-foreground">Hindi me PPT kaise banaye</h2></div>
            <p className="mt-4 text-[#475569] leading-7">Create se pehle language picker me Hindi chuniye. AI saari slides Hindi me likhta hai. Agar aap Hinglish me PPT chahte hain, to Auto-detect chuniye aur apna topic Hinglish me likhiye: slides usi bhasha me aayengi jisme aapne poocha. Kuch shabd English me hi rakhne hon (jaise technical terms), to topic me likh dijiye, jaise “technical words English me rakhna”.</p>
          </div>
        </section>

        <section aria-labelledby="tips-h" className="bg-white border-y-2 border-foreground px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[1000px] mx-auto">
            <div className="flex items-center gap-3 justify-center"><Lightbulb aria-hidden size={26} className="text-primary shrink-0" /><h2 id="tips-h" className="font-heading font-extrabold text-2xl md:text-3xl text-foreground">Achhi PPT ke liye 8 tips</h2></div>
            <ul className="mt-8 grid gap-4 md:grid-cols-2">
              {TIPS.map((t) => <li key={t} className="flex gap-3 rounded-xl border-2 border-foreground bg-[#f8f9fc] p-4 text-[#475569] leading-6"><Sparkles aria-hidden size={18} className="mt-1 shrink-0 text-primary" />{t}</li>)}
            </ul>
          </div>
        </section>

        <section aria-labelledby="tpl-h" className="px-5 md:px-10 py-14 md:py-16">
          <div className="max-w-[1000px] mx-auto">
            <h2 id="tpl-h" className="font-heading font-extrabold text-2xl md:text-3xl text-foreground">Kaun sa template chunein</h2>
            <p className="mt-3 text-[#475569] leading-7">School aur college ke liye education templates, startup ke liye pitch deck, office meeting ke liye business aur report templates. AI aapke topic ke hisaab se khud bhi template chun leta hai.</p>
            <LinkRow id="hi-collections" title="Free templates" links={[
              ['Free education presentation templates', '/free-templates/education-presentation-templates'],
              ['Free pitch deck templates', '/free-templates/pitch-deck-templates'],
              ['Free business presentation templates', '/free-templates/business-strategy-presentation-templates'],
              ['Free report presentation templates', '/free-templates/report-presentation-templates'],
              ['Free PPT templates to download', '/free-ppt-templates'],
            ]} className="mt-6" />
            <p className="mt-8 text-[#475569] leading-7">English me padhna hai? <Link href="/ai-ppt-maker" className="text-primary font-semibold underline" lang="en">Free AI PPT maker</Link> aur students ke liye <Link href="/ai-ppt-maker-for-students" className="text-primary font-semibold underline" lang="en">AI PPT maker for students</Link> dekhiye. PDF se PPT banana hai to <Link href="/free-tools/pdf-to-presentation" className="text-primary font-semibold underline">PDF to PPT with AI</Link>, aur YouTube video se <Link href="/free-tools/youtube-transcript-to-slides" className="text-primary font-semibold underline">YouTube to PPT</Link> try kijiye.</p>
          </div>
        </section>

        <FaqSection faqs={faqs} title="Aksar poochhe jaane wale sawal" />
      </main>
      <Footer />
    </div>
  )
}
