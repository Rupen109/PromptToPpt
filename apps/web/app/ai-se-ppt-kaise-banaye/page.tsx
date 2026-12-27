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
 * Free-plan facts come from the plan data (lib/plan-facts.ts), the phone advice from what the editor offers on a phone (slide strip, Style and Edit with AI sheets: apps/editor EditorPage).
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

/** the same download line in Devanagari, from the plan data (the Devanagari section below) */
function downloadDevanagari(f: PlanFacts | null): string {
  if (f?.freeExports) return 'फ्री प्लान पर भी PPT डाउनलोड हो जाती है।'
  return `PPT (.pptx) या PDF फ़ाइल डाउनलोड करना पेड प्लान पर है${f?.exportFrom ? `, ${f.exportFrom} प्लान से` : ''}।`
}

/** how to pick an AI PPT tool, in the five checks that matter (the same five as the English /ai-ppt-maker answer) */
const CHECKS = [
  'Sirf topic nahi, apni file (PDF, Word, notes) se bhi PPT banti ho.',
  'Slides asli text boxes ki hon, taaki PowerPoint me edit ho sakein.',
  'Kisi slide ko chhota ya aasaan karwana ho to AI ko bolkar badal sakein.',
  'Free plan par PPT banana aur edit karna ho, taaki pehle try kar sakein.',
  'Price rupees me dikhe, aur Hindi ya apni language me PPT bane.',
] as const

/** haath se banana ya AI se: the small table Hindi readers ask for ("manual vs AI") */
const COMPARE = [
  ['Shuruaat', 'Khaali slide se, har baat khud likhni', 'Topic ya file se poora pehla draft'],
  ['Design', 'Fonts, rang aur layout khud milane', 'Template topic ke hisaab se chuna jaata hai'],
  ['Badlaav', 'Har slide me haath se', 'AI ko bolkar, ya haath se, dono'],
  ['Kab achha', 'Jab har shabd aap tay karna chahein', 'Jab jaldi pehla draft chahiye ya lambi file ko slides banana ho'],
] as const

function faqsFor(f: PlanFacts | null): Faq[] {
  return [
    { q: 'Kya AI se PPT free me ban sakti hai?', a: `Haan. SlidesDone par PPT banana aur edit karna free plan par free hai. ${freeHinglish(f)} ${downloadHinglish(f)} Present karna aur share link bhi paid plans par hain.` },
    { q: 'AI se PPT kaise banaye, AI tool Hindi mein kaun sa hai?', a: 'AI se PPT kaise banaye AI tool Hindi mein dhundh rahe hain to SlidesDone chuniye: topic ya file daaliye, language me Hindi chuniye, aur AI slides Hindi me likh dega. Phir har slide browser me edit kijiye.' },
    { q: 'Mobile se PPT kaise banaye?', a: 'Phone ke browser me slidesdone.app kholiye, sign up kijiye, topic likhiye aur Create dabaiye. Koi app nahi chahiye. Phone par hi slides badal sakte hain: Edit with AI, Style se template aur rang, aur neeche ki patti se nayi slide jodna.' },
    { q: 'Kya Hindi me PPT ban sakti hai?', a: 'Haan. Language picker me Hindi chuniye, slides Hindi me likhi jaayengi. Hinglish ya kisi aur language ke liye Auto-detect chuniye aur topic usi language me likhiye.' },
    { q: 'Kya PDF ya notes se PPT ban sakti hai?', a: 'Haan. PDF, Word, Excel, PowerPoint, text file, website link ya YouTube transcript daaliye, AI usi se slides banata hai. Sirf photo wale (scanned) PDF abhi nahi padhe jaate, isliye text wala PDF use kijiye.' },
    { q: 'PPT download kaise kare?', a: `PPT ban jaane ke baad download button se .pptx (PowerPoint) ya PDF file mil jaati hai. ${downloadHinglish(f)} Bina account ke editable .pptx chahiye to free PPT templates download kijiye.` },
    { q: 'AI se PPT banane ka sabse achha free tool kaun sa hai?', a: 'Sabse achha tool wo hai jo aapki zaroorat se milta ho: apni file se PPT bane, slides PowerPoint me edit ho sakein, AI se badlaav ho sake, free plan par try kar sakein aur price rupees me ho. SlidesDone ye paanchon baatein deta hai; dusre tools se milaan ke liye alternatives pages dekhiye, jo har tool ki apni site ke hisaab se likhe gaye hain.' },
    { q: 'Kya ChatGPT ya Gemini se PPT ban sakti hai?', a: 'ChatGPT ya Gemini slides ke shabd likh dete hain. Unka answer free ChatGPT to PPT tool me paste kijiye, outline saaf ho jaata hai, phir designed aur editable PPT ban jaati hai.' },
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
              <p className="mt-3 text-[#475569] leading-7">Style button se template, rang aur font badliye; neeche ki patti se nayi slide jodiye ya slides ka kram badliye. Baad me laptop ya tablet par kholenge to wahi account aur wahi PPT milegi, sab apne aap save rehta hai.</p>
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

        <section aria-labelledby="tool-h" className="px-5 md:px-10 pb-14 md:pb-20">
          <div className="max-w-[860px] mx-auto">
            <h2 id="tool-h" className="font-heading font-extrabold text-2xl md:text-3xl text-foreground">AI tool se PPT kaise banaye: kaun sa tool chunein</h2>
            <p className="mt-4 text-[#475569] leading-7">Bahut se AI tools hain. Chunne se pehle ye paanch baatein dekhiye:</p>
            <ul className="mt-4 grid gap-3">{CHECKS.map((c) => <li key={c} className="flex gap-3 rounded-xl border-2 border-foreground bg-white p-4 text-[#475569] leading-6"><Sparkles aria-hidden size={18} className="mt-1 shrink-0 text-primary" />{c}</li>)}</ul>
            <p className="mt-4 text-[#475569] leading-7">Dusre tools se SlidesDone ka milaan dekhna hai? Har tool ki apni site se padhe gaye tathya <Link href="/alternatives" className="text-primary font-semibold underline" lang="en">alternatives pages</Link> par hain.</p>
            <h3 className="mt-10 font-heading font-extrabold text-xl text-foreground">Haath se PPT ya AI se PPT: kya fark hai</h3>
            <div tabIndex={0} role="region" aria-label="Table, scrolls sideways on a small screen" className="mt-4 overflow-x-auto rounded-2xl border-2 border-foreground bg-white focus-visible:outline-2 focus-visible:outline-primary">
              <table className="w-full min-w-[520px] text-start text-sm">
                <thead><tr className="border-b-2 border-foreground bg-[#f8f9fc]"><th scope="col" className="p-4 font-heading font-extrabold"><span className="sr-only">Baat</span></th><th scope="col" className="p-4 font-heading font-extrabold">Haath se</th><th scope="col" className="p-4 font-heading font-extrabold">AI se</th></tr></thead>
                <tbody>{COMPARE.map(([k, a, b]) => <tr key={k} className="border-b border-[#e2e8f0] last:border-0"><th scope="row" className="p-4 font-bold text-foreground align-top">{k}</th><td className="p-4 text-[#475569] align-top">{a}</td><td className="p-4 text-[#475569] align-top">{b}</td></tr>)}</tbody>
              </table>
            </div>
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
            <p className="mt-8 text-[#475569] leading-7">English me padhna hai? <Link href="/ai-ppt-maker" className="text-primary font-semibold underline" lang="en">Free AI PPT maker</Link> aur students ke liye <Link href="/ai-ppt-maker-for-students" className="text-primary font-semibold underline" lang="en">AI PPT maker for students</Link> dekhiye. PDF se PPT banana hai to <Link href="/free-tools/pdf-to-presentation" className="text-primary font-semibold underline">PDF to PPT with AI</Link>, aur YouTube video se <Link href="/free-tools/youtube-to-ppt" className="text-primary font-semibold underline">YouTube to PPT</Link> try kijiye.</p>
          </div>
        </section>

        <section aria-labelledby="topics-h" className="px-5 md:px-10 pb-14 md:pb-16">
          <div className="max-w-[860px] mx-auto">
            <h2 id="topics-h" className="font-heading font-extrabold text-2xl md:text-3xl text-foreground">PPT ka topic nahi soojh raha?</h2>
            <p className="mt-3 text-[#475569] leading-7">Seedhe <Link href="/ppt-topics/easy-presentation-topics" className="text-primary font-semibold underline" lang="en">easy presentation topics</Link> ki list dekhiye (har topic par ek click me PPT banti hai), ya <Link href="/free-tools/presentation-topic-generator" className="text-primary font-semibold underline" lang="en">presentation topic generator</Link> se apne subject ke topics paaiye.</p>
          </div>
        </section>

        <section aria-labelledby="deva-h" lang="hi" className="bg-white border-y-2 border-foreground px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[860px] mx-auto">
            <h2 id="deva-h" className="font-heading font-extrabold text-2xl md:text-3xl text-foreground">AI से PPT कैसे बनाएं: हिंदी में आसान गाइड</h2>
            <p className="mt-4 text-[#475569] leading-8">AI से PPT बनाने के लिए SlidesDone खोलें, अपना टॉपिक लिखें (या PDF, Word फ़ाइल, नोट्स जोड़ें) और Create दबाएं। AI हर स्लाइड लिखता है, डिज़ाइन चुनता है और एडिट होने वाली PPT बना देता है।</p>
            <ol className="mt-6 list-decimal ps-6 space-y-3 text-[#475569] leading-8">
              <li>slidesdone.app खोलें और फ्री अकाउंट बनाएं। फ़ोन या लैपटॉप, दोनों पर चलता है, कोई ऐप नहीं चाहिए।</li>
              <li>PPT किस बारे में है, किसके लिए है और कितनी स्लाइड चाहिए, यह एक-दो लाइन में लिखें।</li>
              <li>चाहें तो PDF, Word, Excel या PowerPoint फ़ाइल, वेबसाइट लिंक या नोट्स जोड़ें। AI उसी से स्लाइड बनाता है।</li>
              <li>भाषा में हिंदी चुनें और Create दबाएं।</li>
              <li>हर स्लाइड जाँचें। किसी स्लाइड को छोटा या आसान करवाना हो तो Edit with AI से सरल शब्दों में बताएं।</li>
            </ol>
            <h3 className="mt-8 font-heading font-extrabold text-xl text-foreground">अक्सर पूछे जाने वाले सवाल</h3>
            <div className="mt-4 space-y-4 text-[#475569] leading-8">
              <p><strong className="text-foreground">क्या AI से PPT फ्री में बन सकती है?</strong> हाँ। SlidesDone के फ्री प्लान पर PPT बनाना और एडिट करना फ्री है। {downloadDevanagari(facts)}</p>
              <p><strong className="text-foreground">क्या हिंदी में PPT बन सकती है?</strong> हाँ। Create से पहले भाषा में हिंदी चुनें, स्लाइड हिंदी में लिखी जाएंगी।</p>
              <p><strong className="text-foreground">मोबाइल से PPT कैसे बनाएं?</strong> फ़ोन के ब्राउज़र में slidesdone.app खोलें, साइन अप करें, टॉपिक लिखें और Create दबाएं। कोई ऐप डाउनलोड नहीं करनी।</p>
            </div>
          </div>
        </section>

        <FaqSection faqs={faqs} title="Aksar poochhe jaane wale sawal" />
      </main>
      <Footer />
    </div>
  )
}
