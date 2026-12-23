'use client'

import { PromptBox } from '@/components/sections/PromptBox'

/** `freeLine`: what the free plan includes, built from the plan data on the server (null: no line is shown). The prompt box itself is components/sections/PromptBox.tsx. */
export function HeroSection({ freeLine = null }: { freeLine?: string | null } = {}) {
  return (
    <section className="bg-gradient-to-b from-[#f8f9fc] to-[#f0f4f8] pt-7 pb-10 sm:py-16 md:py-20 px-4 sm:px-6 text-center relative overflow-hidden z-0">
      {/* Blurred blobs: a soft wash at the corners. On a phone the same blobs covered the whole narrow screen in red and yellow, so there they are fainter and further out */}
      <div className="absolute rounded-full blur-[100px] -z-10 w-[300px] h-[300px] bg-[rgba(255,223,0,0.4)] -top-[50px] -left-[100px] max-sm:opacity-40 max-sm:-left-[170px] max-sm:-top-[90px]"></div>
      <div className="absolute rounded-full blur-[100px] -z-10 w-[400px] h-[400px] bg-[rgba(255,87,34,0.3)] top-[100px] -right-[100px] max-sm:opacity-30 max-sm:-right-[260px] max-sm:top-[40px]"></div>

      <h1 className="text-[1.7rem] min-[400px]:text-[2.15rem] sm:text-5xl lg:text-6xl leading-[1.18] sm:leading-tight mb-3 sm:mb-6 max-w-[900px] mx-auto font-heading font-extrabold text-balance">
        {/* the page's search phrase is part of the H1 (a small first line), so the headline below stays as designed. A space follows the first line, and another where a
            <br/> replaces one: readers that take the text without the layout (search and answer engines, screen readers, copy and paste) got "MakerTurn" and
            "Boardroom-ReadyPresentations". Nothing is hidden: the heading reads "SlidesDone · Free AI Presentation Maker Turn Messy Documents into Boardroom-Ready Presentations in Seconds." */}
        <span className="block font-heading font-extrabold text-sm sm:text-base uppercase tracking-wide text-primary mb-2 sm:mb-4">SlidesDone · Free AI Presentation Maker</span>{' '}
        Turn Messy Documents into <br/>
        <span className="bg-secondary px-2 rounded-sm inline-block max-w-full shadow-solid border-2 border-foreground my-1">Boardroom-Ready</span>{' '}<br/>
        Presentations in Seconds.
      </h1>
      
      <p className="text-base sm:text-lg md:text-xl max-w-[700px] mx-auto mb-5 sm:mb-12 text-slate-600">
        SlidesDone is a free AI presentation maker and slide generator: type a prompt, drop in a PDF or PowerPoint, or paste a website link, and it builds a designed, editable deck for you in seconds, with no design skills needed.
      </p>

      <PromptBox freeLine={freeLine} />
    </section>
  );
}
