import type { CategoryId } from '@prompttoppt/theme'

/**
 * Search landing pages: one per template category, plus TOPIC collections that gather designs from several categories for one search (thesis and research,
 * seminars and student projects: owner 2026-12-17, competitor research in docs/seo/template-categories-2026-12-17). The copy is written per page (not
 * templated) so every page is genuinely different. Slides, counts and designs come from the live template data; only the words and the topic's design ids live here.
 */
export interface Landing {
  category: CategoryId
  slug: string
  /** what the templates are, in a sentence ("Pitch Deck" → "every pitch deck template covers") */
  noun: string
  /** THE search phrase this page is for (title, H1, description): what people type, e.g. "Business Presentation Templates" */
  keyword: string
  /** other ways people search for the same templates (used in the description and the page's data, never as hidden text) */
  also: string[]
  intro: string[]
  tips: { title: string; text: string }[]
  faqs: { q: string; a: string }[]
  /**
   * "Which template for which meeting": [template id, the meeting, why that template]. The page names the template from the live data and drops a row whose template
   * is gone. Written for the collections that had the least to say (SEO keyword audit 2026-12-17, G12).
   */
  meetings?: [string, string, string][]
  /**
   * A TOPIC collection: these template ids, in this order, from any category (an id that is no longer in the catalogue is dropped). `category` is then only where
   * most of them come from; the page, the menu and the footer list exactly these designs. Without it, the page lists the whole category, newest first.
   */
  designs?: string[]
  /** a topic collection's short name (breadcrumb) and one-line blurb (Templates menu); a category page uses the category's own */
  label?: string
  blurb?: string
  /** a topic collection's "what every template covers" line (lower case, no full stop); a category page uses the category's own */
  covers?: string
}

export const LANDINGS: Landing[] = [
  {
    category: 'pitch', slug: 'pitch-deck-templates', noun: 'Pitch Deck', keyword: 'Pitch Deck Templates', also: ['startup pitch deck templates', 'investor presentation templates', 'pitch templates', 'investor pitch deck templates'],
    intro: ['Investors give a pitch a few minutes, so the deck has to say the important things in the right order. Every pitch deck template here already follows the story investors expect: the problem, your solution, the market, the product, traction, business model, team and the ask.', 'Pick a design, open it in the editor and replace the sample text with your company. The AI assistant can rewrite any slide for your startup, and you can switch colours and fonts without touching the layout. These free pitch deck PPT templates suit a seed round, a demo day or an investor update.'],
    tips: [{ title: 'Lead with the problem', text: 'Say who has it and what it costs them before you describe your product.' }, { title: 'Show traction early', text: 'One real number beats a page of claims. Put your best metric on its own slide.' }, { title: 'End with a specific ask', text: 'State how much you are raising and what it will achieve in the next 18 months.' }],
    faqs: [{ q: 'How many slides should a pitch deck have?', a: 'Most investor decks work best at 10 to 14 slides. The templates here give you a full story arc you can trim or extend.' }, { q: 'Can I edit these pitch deck templates?', a: 'Yes. Open any template in the editor and change the text, images, colours and layout. Your changes are saved to your account.' }, { q: 'Are the numbers in the templates real?', a: 'No. The sample text and figures describe a fictional company. Replace them with your own before you present.' }],
  },
  {
    category: 'sales', slug: 'sales-presentation-templates', noun: 'Sales Presentation', keyword: 'Sales Presentation Templates', also: ['business proposal templates', 'sales deck templates', 'sales proposal presentation'],
    intro: ['A sales deck moves a prospect from the first call to a signed deal. These templates are laid out around that path: what you learned in discovery, the value you offer, how the solution fits, pricing, proof from other customers and the clear next steps.', 'Use one as the base for every deal. Swap in the prospect’s name and numbers, and let the AI assistant tailor the wording to their industry. Each of these sales PPT templates works as a first-call deck, a proposal or a quarterly sales review.'],
    tips: [{ title: 'Use their words', text: 'Repeat the problems the prospect told you about, in the way they said them.' }, { title: 'Prove it with a customer', text: 'One short customer result is worth more than a list of features.' }, { title: 'Make the next step obvious', text: 'End on a single clear action with a date, not a general thank-you.' }],
    faqs: [{ q: 'What should a sales presentation include?', a: 'The prospect’s situation, the value you deliver, how your solution fits, pricing, proof and next steps. These templates include all of them.' }, { q: 'How long should a sales deck be?', a: 'Aim for 8 to 12 slides for a first meeting. Keep detail for the follow-up so the conversation stays open.' }, { q: 'Can I reuse a template for many prospects?', a: 'Yes. Duplicate your deck for each deal and change the name, numbers and examples.' }],
  },
  {
    category: 'sales', slug: 'business-proposal-ppt-templates', noun: 'Proposal', keyword: 'Business Proposal PPT Templates', label: 'Proposals',
    blurb: 'For a business proposal to a client, a project proposal, a board business case or a quote.',
    covers: 'the situation, what is needed, your proposed approach, the scope and timeline, the price or budget, why you, and the decision you ask for',
    also: ['project proposal ppt templates', 'proposal presentation templates', 'business case presentation templates', 'client proposal templates'],
    intro: ['A proposal has one job: to get a yes. These templates lead the reader from their situation and what they need to your approach, the scope, the timeline, the price and the decision you ask for, so nothing important is left for the questions.', 'Use them for a business proposal to a client, a project proposal for funding or approval, a business case for your board, a research proposal or a quote. Open one in SlidesDone, describe your offer or add your notes, and the AI drafts the proposal for you to edit.'],
    tips: [{ title: 'Start with their need', text: 'Open with the problem in the reader’s own words, not with your company history.' }, { title: 'Make the price clear', text: 'Put the price or budget on one slide, with what is included and what is not.' }, { title: 'Ask for the decision', text: 'End with the one decision you need and by when.' }],
    faqs: [
      { q: 'What should a business proposal presentation include?', a: 'The client’s situation and need, your proposed solution, the scope and deliverables, the timeline, the price, why your team, and the next step you ask for.' },
      { q: 'How do I make a project proposal presentation?', a: 'State the problem and the objectives, your approach and methodology, the plan and timeline, the team, the budget and the expected outcomes. Keep each to one or two slides.' },
      { q: 'How many slides should a proposal have?', a: 'Eight to twelve slides is enough for most proposals. Put detail such as the full scope or terms in an appendix.' },
      { q: 'Can AI write my proposal presentation?', a: 'Yes. Type what you are proposing and to whom, or add your notes as a PDF or Word file, choose a template, and SlidesDone drafts the slides. Check the price and every figure before you send it.' },
    ],
    meetings: [
      ['sales-proposal-pro', 'Business proposal to a client', 'A polished proposal layout clients can sign off on'],
      ['sales-clear-proposal', 'Proposal for a new buyer', 'Walks the buyer step by step to a yes'],
      ['sales-business-case', 'Business case for a buyer', 'Their words, the cost of waiting, payback and options'],
      ['sales-quote-pad', 'Quote or estimate', 'Itemised lines, a total and a line to sign'],
      ['strategy-walnut-study', 'Proposal to a board', 'Gold serif headlines for a formal decision'],
      ['strategy-fieldwork', 'Research or project proposal', 'Aims, approach, timeline and the resources you ask for'],
    ],
    designs: ['sales-proposal-pro', 'sales-clear-proposal', 'sales-business-case', 'sales-quote-pad', 'sales-proposal-brief', 'sales-proposal-letter', 'strategy-walnut-study', 'strategy-fieldwork', 'strategy-violet-star', 'strategy-ash-case', 'pitch-ivory-edge'],
  },
  {
    category: 'strategy', slug: 'business-plan-ppt-templates', noun: 'Business Plan', keyword: 'Business Plan PPT Templates', label: 'Business plans',
    blurb: 'For a business plan to investors, a bank, a partner or your own team.',
    covers: 'the executive summary, the problem and your solution, the market size, the business model, go-to-market, operations, the team, the financial plan and the ask',
    also: ['business plan presentation templates', 'startup business plan ppt', 'business plan ppt for students', 'financial plan presentation templates'],
    intro: ['A business plan deck has to show that the idea, the market and the numbers add up. These templates follow the order investors, banks and judges read in: the summary, the problem and your solution, the market, how you make money, how you will win customers, the team, the financial plan and what you ask for.', 'Use them for a startup or small-business plan, a loan application, a business-plan competition or a college entrepreneurship project. Open one in SlidesDone, describe your business, and the AI drafts the plan in that design for you to check and edit.'],
    tips: [{ title: 'Lead with the summary', text: 'One slide that says what you do, for whom, how you make money and what you need.' }, { title: 'Show the numbers simply', text: 'A revenue chart and one table of three years beats pages of spreadsheet.' }, { title: 'Be exact about the ask', text: 'Say how much you need, what it pays for and what it gets done by when.' }],
    faqs: [
      { q: 'What should a business plan presentation include?', a: 'An executive summary, the problem and your solution, the market size, the business model, go-to-market, operations, the team, the financial plan, the funding you need and your milestones.' },
      { q: 'How many slides should a business plan presentation have?', a: 'Twelve to fifteen slides covers a full plan. Keep detailed financials in an appendix and show the summary on one slide.' },
      { q: 'Is there a free business plan PPT template?', a: 'Yes. The Business Plan template downloads free as a PowerPoint file with no sign-up, and several others here are free to edit in your browser.' },
      { q: 'Can AI write my business plan presentation?', a: 'Yes. Describe your business or add your plan as a PDF or Word file, choose a template, and SlidesDone drafts the slides. Check every figure before you present.' },
    ],
    meetings: [
      ['strategy-business-plan', 'Small business or startup plan', 'A tidy binder design that downloads free as a PowerPoint file'],
      ['pitch-hockey-stick', 'Plan for investors', 'Market circles and a growth curve under every title'],
      ['strategy-keystone', 'Plan on a page', 'Pillars that hold the year up, for a short internal plan'],
      ['strategy-ash-case', 'Business case for a new venture', 'One ink colour, stat blocks and a clear decision'],
      ['strategy-horizon-plan', 'Five-year plan', 'A horizon line and waypoints for the long view'],
      ['strategy-ledger', 'Plan for a bank or lender', 'Numbers first, with a ledger-green accounting feel'],
    ],
    designs: ['strategy-business-plan', 'pitch-hockey-stick', 'pitch-seed-round', 'strategy-keystone', 'pitch-runway', 'strategy-ash-case', 'strategy-horizon-plan', 'strategy-market-entry', 'strategy-ledger', 'pitch-data-room', 'strategy-executive-brief'],
  },
  {
    category: 'strategy', slug: 'company-profile-ppt-templates', noun: 'Company Profile', keyword: 'Company Profile PPT Templates', label: 'Company profiles',
    blurb: 'For a company profile to customers, partners, tenders and new staff.',
    covers: 'who you are, your vision and mission, what you make or offer, the sectors and clients you serve, your numbers, your journey, your people, your quality and how to reach you',
    also: ['company profile presentation templates', 'company introduction ppt', 'corporate profile templates', 'business profile ppt'],
    intro: ['A company profile is often the first thing a buyer, a partner or a tender committee sees. These templates say who you are, what you do, for whom, how big and how reliable you are, and how to reach you, in an order a busy reader can scan in two minutes.', 'They suit manufacturers, agencies, service firms and startups alike: use them for a sales meeting, a tender, a trade fair, a distributor or new employees. Add your website link or your brochure in SlidesDone and the AI drafts the profile for you to check.'],
    tips: [{ title: 'Prove it with numbers', text: 'Years in business, people, customers and capacity, each on its own tile.' }, { title: 'Name your customers', text: 'Sectors and well-known clients do more than adjectives.' }, { title: 'End with contact', text: 'A last slide with a name, phone, email and address, so the next step is easy.' }],
    faqs: [
      { q: 'What should a company profile presentation include?', a: 'About us, vision and mission, what you offer, the sectors and clients you serve, key numbers, your history, leadership, quality certificates and contact details.' },
      { q: 'How long should a company profile be?', a: 'Ten to fourteen slides is enough for a meeting or a tender. Keep product details for a separate catalogue.' },
      { q: 'Can I make a company profile from my website?', a: 'Yes. Paste your website link into SlidesDone and the AI reads its pages and drafts the profile in the template you choose. Check every figure before you share it.' },
    ],
    meetings: [
      ['strategy-company-profile', 'Manufacturer or engineering firm', 'Plates, dimension lines and a title block, like a machinist’s drawing'],
      ['strategy-annual-review', 'Corporate profile with a year in review', 'Editorial gravitas for established companies'],
      ['strategy-vision-2030', 'Profile with a long-range vision', 'A forward-looking dark deck'],
      ['team-culture-deck', 'Profile for new employees', 'Values and culture, told with warmth'],
      ['case-studies-client-story', 'Profile led by a customer story', 'One hero metric and a client’s words'],
    ],
    designs: ['strategy-company-profile', 'strategy-annual-review', 'strategy-vision-2030', 'strategy-north-star', 'strategy-operating-model', 'strategy-evergreen', 'strategy-golden-brief', 'strategy-boardroom', 'strategy-blue-hour', 'team-culture-deck', 'case-studies-client-story'],
  },
  {
    category: 'case-studies', slug: 'self-introduction-ppt-templates', noun: 'Self Introduction', keyword: 'Self Introduction PPT Templates', label: 'Self introduction',
    blurb: 'For an about-me presentation, a self-introduction, a visual résumé or a portfolio.',
    covers: 'who you are, your education and experience, your skills, the projects you are proud of, your achievements, what you enjoy and where you are heading',
    also: ['about me ppt templates', 'self introduction presentation for students', 'resume ppt templates', 'portfolio presentation templates'],
    intro: ['A self-introduction or an about-me presentation works when people remember one or two things about you. These templates give you a clear order: who you are, your education or experience, your skills, the projects and results you are proud of, what you enjoy and where you are heading.', 'Use them for a first class or a new team, a college admission or scholarship interview, a job interview, an internship or a portfolio review. Open one in SlidesDone, write a few lines about yourself or add your CV, and the AI drafts the slides for you to make your own.'],
    tips: [{ title: 'Start with one line', text: 'Your name and one sentence about what you do or love.' }, { title: 'Show, do not list', text: 'One project with a result says more than ten skills.' }, { title: 'Keep it short', text: 'Five to eight slides for a self-introduction; ten to twelve for an interview.' }],
    faqs: [
      { q: 'What should I put in a self-introduction presentation?', a: 'Your name and background, your education or experience, two or three skills, a project or achievement you are proud of, your interests and your goals.' },
      { q: 'How do I make an about-me presentation for college?', a: 'Keep it personal and short: who you are, where you studied, what you are good at, one thing you made or did, your hobbies and what you want to do next. The About Me template follows exactly that order.' },
      { q: 'Can I use these as a resume presentation for an interview?', a: 'Yes. The Resume Deck shows your experience, skills, selected work, results and references, the way interview panels ask for them.' },
      { q: 'Is there a free self-introduction PPT template?', a: 'Yes. About Me downloads free as a PowerPoint file without sign-up or login.' },
    ],
    meetings: [
      ['case-studies-about-me', 'Self-introduction for students', 'Speech bubbles and a friendly profile frame, free to download'],
      ['case-studies-resume-deck', 'Job interview presentation', 'A visual résumé with skill meters and selected work'],
      ['case-studies-portfolio', 'Portfolio review', 'One project a slide, with room to breathe'],
      ['team-team-intro', 'Introducing yourself to a new team', 'Friendly cards for people and roles'],
    ],
    designs: ['case-studies-about-me', 'case-studies-resume-deck', 'case-studies-portfolio', 'team-team-intro', 'pitch-founder-story', 'team-welcome-aboard'],
  },
  {
    category: 'reports', slug: 'medical-ppt-templates', noun: 'Medical and Healthcare', keyword: 'Medical PPT Templates', label: 'Medical and healthcare',
    blurb: 'For a case presentation, a nursing seminar, a health programme review or a clinical study.',
    covers: 'the case or the question, the history and findings, investigations in a table, the trend in a chart, the plan or the method, the outcome, and the learning points',
    also: ['medical presentation templates', 'case presentation ppt', 'healthcare ppt templates', 'nursing ppt templates', 'clinical research presentation templates'],
    intro: ['A medical presentation is judged on clarity: the history in order, the findings that matter, the numbers in a clean table, the reasoning, and what the audience should take away. These templates are built for exactly that, from a ward-round case to a hospital or health-programme review.', 'Use them for a case presentation, a journal club or seminar for MBBS, nursing or MD students, a nursing care plan, a public-health or hospital review, or a clinical study. Open one in SlidesDone and the AI drafts the slides from your notes or a PDF; check every value and remove anything that identifies a patient.'],
    tips: [{ title: 'Keep the patient anonymous', text: 'Use age, sex and initials only; never a name, a photo of the face or a hospital number.' }, { title: 'Flag what is abnormal', text: 'Mark high and low values in the investigations table so the room sees them at once.' }, { title: 'End with learning points', text: 'Three or four things the audience should do differently next time.' }],
    faqs: [
      { q: 'How do I make a medical case presentation?', a: 'Follow the order of a ward round: the presenting complaint, history, examination, investigations, differential diagnosis, management and course, the outcome, and the learning points. The Case Rounds template is laid out that way.' },
      { q: 'What should a nursing presentation include?', a: 'For a care plan: the patient profile, assessment, nursing diagnoses in order of priority, goals, interventions with their rationale, and the evaluation. Ward Notes follows that structure.' },
      { q: 'Is there a free medical PPT template?', a: 'Yes. Case Rounds downloads free as a PowerPoint file without sign-up or login, and it is free to edit in your browser too.' },
      { q: 'Can AI make my medical presentation?', a: 'Yes. Type the topic or add your notes or a paper as a PDF, choose a template, and SlidesDone drafts the slides. Check every value, dose and reference yourself before you present.' },
    ],
    meetings: [
      ['reports-case-rounds', 'Case presentation or grand rounds', 'A pulse-line design with a flagged lab table, free to download'],
      ['reports-ward-notes', 'Nursing seminar or care plan', 'A clipboard look with the nursing process and an interventions table'],
      ['reports-health-camp', 'Public-health or hospital review', 'Outreach numbers, districts and costs for programme reviews'],
      ['reports-clinical-trial', 'Clinical study or research presentation', 'Two trial arms, endpoints, results and a safety table'],
      ['case-studies-research-case', 'Research case or journal club', 'Hypotheses, study design, evidence and the primary result'],
    ],
    designs: ['reports-case-rounds', 'reports-ward-notes', 'reports-health-camp', 'reports-clinical-trial', 'case-studies-research-case', 'reports-research-report', 'reports-survey-findings', 'education-lecture-notes'],
  },
  {
    category: 'team', slug: 'festival-and-celebration-ppt-templates', noun: 'Festival and Celebration', keyword: 'Festival and Celebration PPT Templates', label: 'Festivals and celebrations',
    blurb: 'For Diwali, Republic Day, Christmas and New Year, a farewell, a birthday or an awards night.',
    covers: 'what you are celebrating and why, the programme or schedule, the story or history, activities and awards, a few numbers, the people, and your wishes',
    also: ['diwali ppt templates', 'republic day ppt', 'independence day ppt', 'christmas and new year ppt templates', 'farewell ppt templates', 'annual day ppt'],
    intro: ['A celebration deck should feel like the occasion: warm, colourful and easy to follow on a big screen. These templates carry the look of the day in their colours and shapes, from diyas and rangoli to a tricolour ribbon, bunting and confetti, or soft paper-cut shapes for a farewell, while every word stays your own.', 'Use them for Diwali at the office or school, Republic Day or Independence Day programmes, a Christmas and New Year party with the year in review, a farewell or retirement, a birthday, an annual day or a team awards night. Open one in SlidesDone, describe the event, and the AI drafts the slides for you to edit.'],
    tips: [{ title: 'Share the plan early', text: 'Put the date, the time and the programme on the second slide.' }, { title: 'Name the people', text: 'Thank the organisers, the winners and the person you are celebrating by name.' }, { title: 'Keep it light', text: 'Big pictures and a few words a slide; the room is there to enjoy it.' }],
    faqs: [
      { q: 'How do I make a Diwali presentation for office or school?', a: 'Cover the programme and timings, the story of the festival, the activities and competitions, a safety note for lamps and crackers, the organisers, and your wishes. Festival of Lights is laid out that way and downloads free as a PowerPoint file.' },
      { q: 'What should a Republic Day presentation include?', a: 'The programme for the day, a short history of the Constitution, the Preamble or the ideas it stands for, flag etiquette, the guests and performers, and a closing message. Tricolour follows that order.' },
      { q: 'Can I use these for a farewell or a birthday?', a: 'Yes. Farewell has a memory timeline, a photo wall, wishes from colleagues and a handover slide; it works just as well for a birthday tribute.' },
      { q: 'Can AI make a festival presentation?', a: 'Yes. Type the occasion and a few details, choose a template, and SlidesDone drafts the slides in that design. Check names, dates and timings before the event.' },
    ],
    meetings: [
      ['team-festival-of-lights', 'Diwali or another festival at work or school', 'Diyas, rangoli and a marigold toran, free to download'],
      ['team-tricolour', 'Republic Day or Independence Day programme', 'A tricolour ribbon and a march-past rhythm'],
      ['team-year-end', 'Christmas and New Year party', 'Bunting, confetti and the year in review'],
      ['team-farewell', 'Farewell, retirement or birthday', 'Soft paper-cut shapes, memories and wishes'],
      ['team-recognition', 'Awards night or team celebration', 'Celebrate wins and great work'],
    ],
    designs: ['team-festival-of-lights', 'team-tricolour', 'team-year-end', 'team-farewell', 'team-recognition', 'team-offsite', 'team-culture-deck'],
  },
  {
    category: 'marketing', slug: 'marketing-presentation-templates', noun: 'Marketing', keyword: 'Marketing Presentation Templates', also: ['marketing plan presentation templates', 'social media report templates', 'marketing strategy templates'],
    intro: ['Marketing decks have two jobs: get approval for a plan, and show what the plan achieved. These templates cover both, from objectives and audience to channels, creative, the funnel, results, learnings and the next budget.', 'Pick a bold design for campaign pitches or a calmer one for monthly readouts, then fill in your own numbers. These marketing PPT templates cover campaign plans, social media reports and brand decks.'],
    tips: [{ title: 'Start with the goal', text: 'Put the one number the campaign must move on the first slide after the title.' }, { title: 'Show the funnel, not just the totals', text: 'Where people drop off tells the team what to fix next.' }, { title: 'End with what you learned', text: 'A learnings slide makes the next budget request easy to approve.' }],
    faqs: [{ q: 'What goes in a marketing plan presentation?', a: 'Objectives, target audience, channels, creative direction, the funnel, results and learnings, and the next budget. The templates are built around those parts.' }, { q: 'Are these good for campaign reports?', a: 'Yes. Use the results and funnel slides to report on a finished campaign.' }, { q: 'Can I change the colours to match my brand?', a: 'Yes. Pick a colour palette in the Style panel and the whole deck updates.' }],
  },
  {
    category: 'strategy', slug: 'business-strategy-presentation-templates', noun: 'Business', keyword: 'Business Presentation Templates', also: ['business plan presentation templates', 'business strategy templates', 'board presentation templates'],
    intro: ['Business and strategy decks go to boards and leadership teams who want clarity fast. These business presentation templates set out the context, the vision, the priorities, the roadmap, the risks, the financial outlook and the decisions you need from the room.', 'They are a calm, confident starting point for annual reviews, operating models, merger plans and long-range vision papers. Use these business PPT templates for corporate meetings, board papers and strategy days.'],
    tips: [{ title: 'Name the decision', text: 'Say on the first slide what you need the room to decide.' }, { title: 'Limit the priorities', text: 'Three to five priorities are remembered; ten are not.' }, { title: 'Be honest about risks', text: 'A short risks slide builds trust and prevents surprises later.' }],
    faqs: [{ q: 'What is in a business strategy presentation?', a: 'Context, vision, priorities, a roadmap, risks, the financial outlook and decisions needed. These templates cover each.' }, { q: 'Can I use these for board meetings?', a: 'Yes. They are designed for board and leadership audiences, with clean layouts for numbers and timelines.' }, { q: 'Can the AI fill the template for my company?', a: 'Describe your business in the AI assistant and it rewrites the slides for you. You review and edit the result.' }],
  },
  {
    category: 'product', slug: 'product-roadmap-presentation-templates', noun: 'Product Roadmap', keyword: 'Product Roadmap Templates', also: ['product launch presentation templates', 'product presentation templates', 'roadmap presentation templates'],
    intro: ['A product deck has to make a team want to build the thing. These templates tell the product story in order: the vision, the user problem, the solution, the roadmap, the release plan, the metrics and the feedback so far.', 'Use them for launches, specs, quarterly roadmaps and stakeholder reviews. Each roadmap PPT template has timeline and process slides ready for your own dates.'],
    tips: [{ title: 'Describe the user problem first', text: 'A shared view of the problem makes the roadmap easier to agree on.' }, { title: 'Group the roadmap by outcome', text: 'Now, next and later is clearer than a long list of dates.' }, { title: 'Show how you will measure it', text: 'Pick the metric for each release before you build it.' }],
    faqs: [{ q: 'What should a product roadmap presentation show?', a: 'The vision, the user problem, the solution, what ships when, how you will measure success and what users have told you.' }, { q: 'Do the templates include a roadmap slide?', a: 'Yes. Each product template has timeline and process slides you can adapt.' }, { q: 'Can I present it directly from the editor?', a: 'Yes. Present mode runs your deck full screen with its transitions.' }],
  },
  {
    category: 'tech', slug: 'technology-presentation-templates', noun: 'Technology and Architecture', keyword: 'Technology Presentation Templates', also: ['technical presentation templates', 'tech presentation templates', 'software architecture templates'],
    intro: ['Engineering reviews fail when the diagram is unreadable. These technology templates keep architecture clear: context, system layers, data flow, security, rollout, risks and the decisions engineers need to make.', 'They suit design reviews, security briefings and platform updates for mixed audiences of engineers and managers. There are technology PPT templates for system design, cloud architecture, API documentation, microservices and DevOps pipelines, so a talk about one part of the stack starts from a deck built for it.', 'Engineering students can use the same designs for project presentations and final-year reviews: the architecture and process slides fit a project report as well as a production system.'],
    tips: [{ title: 'One diagram per idea', text: 'Split a crowded architecture into layers instead of shrinking the text.' }, { title: 'Put security on its own slide', text: 'Reviewers look for it; make it easy to find.' }, { title: 'List the open decisions', text: 'End with what is still undecided and who decides it.' }],
    faqs: [{ q: 'What belongs in an architecture review deck?', a: 'The context, the main components and layers, how data flows, security controls, the rollout plan, risks and open decisions.' }, { q: 'Are the templates suitable for non-technical audiences?', a: 'Yes. Plain layouts and short text keep them readable for managers as well as engineers.' }, { q: 'Can I add my own diagrams?', a: 'Yes. Add shapes, images and tables in the editor, or replace a picture slide with your diagram.' }, { q: 'Which template fits a system design interview or review?', a: 'The System Design template walks through the scale you design for, the architecture, the path of one request, service level objectives, capacity, trade-offs and failure modes, and ends with the open questions for the review.' }, { q: 'Can the AI write an architecture deck from my notes?', a: 'Yes. Paste your notes or a design document and the AI builds the slides from what they say; you then check every diagram and number before you present.' }],
    meetings: [
      ['tech-system-design', 'System design review or interview', 'The scale, the architecture, one request end to end, trade-offs and failure modes'],
      ['tech-cloud-native', 'Cloud platform review', 'Platform health, the layers every service runs on and the plan ahead'],
      ['tech-api-reference', 'API launch or documentation review', 'Authentication, core endpoints, error codes, rate limits, webhooks and versions'],
      ['tech-microservices', 'Microservices design discussion', 'The service map, sync calls or events, rollout and one team per service'],
      ['tech-devops-pipeline', 'CI/CD or release process update', 'Delivery numbers, where build time goes, how you release and roll back'],
      ['tech-security-review', 'Security briefing', 'Findings by severity, what to fix first, the timeline and sign-off'],
      ['tech-incident-review', 'Post-incident review', 'Impact, what happened, contributing factors and the actions agreed'],
    ],
  },
  {
    category: 'reports', slug: 'report-presentation-templates', noun: 'Report and Analytics', keyword: 'Report Presentation Templates', also: ['annual report presentation templates', 'quarterly business review templates', 'business report templates'],
    intro: ['A results presentation should put the numbers up front and the explanation right behind them. These report templates start with the headline metrics, then trends, breakdowns, analysis, the forecast and recommendations.', 'Use them for quarterly business reviews, performance reports and analytics readouts. These report PPT templates also suit a research report, a survey readout or a budget presentation, and students can use them for a project report.', 'Every chart and table is a real element you fill with your own figures, so the numbers on the slide are the numbers you typed. The AI can draft the commentary around them, and the figures stay the ones you give it.'],
    tips: [{ title: 'Headline first', text: 'Open with the three numbers that matter, then explain them.' }, { title: 'One chart, one message', text: 'Title each chart with the conclusion, not just the metric name.' }, { title: 'Recommend something', text: 'End with what you think the team should do next.' }],
    faqs: [{ q: 'What should a quarterly report presentation include?', a: 'Headline metrics, trends, breakdowns by segment, your analysis, a forecast and recommendations.' }, { q: 'Can I add charts?', a: 'Yes. The editor has chart and table elements you can fill with your own data.' }, { q: 'Can I reuse the deck next quarter?', a: 'Yes. Duplicate it, update the numbers and change the title.' }, { q: 'Which template suits a monthly business review?', a: 'The Monthly Business Review template opens with the month at a glance, then measures against target, the pipeline, wins and the watch list, and next month, which keeps a recurring meeting short.' }, { q: 'Will the AI make up numbers for my report?', a: 'No. Charts and tables hold the figures you give it. Where you give none, the sample data is clearly marked for you to replace.' }],
    meetings: [
      ['reports-quarterly-results', 'Quarterly results to leadership', 'The quarter in four numbers, results against plan and what drove them'],
      ['reports-kpi-dashboard', 'Weekly or monthly KPI check-in', 'Headline KPIs, a scorecard against target and an owner for each action'],
      ['reports-monthly-metrics', 'Monthly business review', 'The month at a glance, measures against target, wins and next month'],
      ['reports-financial-review', 'Finance review or board pack', 'Highlights, the income statement, cash and the outlook'],
      ['reports-research-report', 'Research or project report', 'Research questions, method, sample, findings and limitations'],
      ['reports-survey-findings', 'Survey readout', 'Who answered, what they value and how you will act on it'],
      ['reports-budget-plan', 'Budget presentation', 'The budget by department, where you add and save, and the approval asked for'],
    ],
  },
  {
    category: 'education', slug: 'education-presentation-templates', noun: 'Education and Training', keyword: 'Education Presentation Templates', also: ['training presentation templates', 'lesson plan templates', 'college presentation templates', 'free slide templates for teachers'],
    intro: ['Free slide templates for teachers, trainers and students. A good lesson tells people what they will learn, teaches it in small steps and lets them practise. These education templates are organised that way: objectives, agenda, key concepts, examples, exercises, a recap and resources.', 'They work for school lessons, workshops, courses and staff training. Teachers use these free education PPT templates for lessons and lectures, and students use them for class presentations, seminars and project presentations.'],
    tips: [{ title: 'State the objectives', text: 'Tell learners what they will be able to do by the end.' }, { title: 'Alternate teaching and doing', text: 'Follow every concept with an example or a short exercise.' }, { title: 'Finish with a recap', text: 'A one-slide summary helps people remember the main points.' }],
    faqs: [{ q: 'How many slides should a lesson have?', a: 'About one slide per two to three minutes of teaching is a good rule, plus time for exercises.' }, { q: 'Are these templates good for students?', a: 'Yes. Students can use them for class presentations and projects, with clear sections for ideas and examples.' }, { q: 'Can I use them offline?', a: 'You can present from the editor in your browser. Downloading to PowerPoint or PDF is available on paid plans.' }],
  },
  {
    category: 'education', slug: 'thesis-defense-and-research-ppt-templates', noun: 'Thesis and Research', keyword: 'Thesis Defense and Research PPT Templates', label: 'Thesis and research',
    covers: 'the problem and objectives, the literature review and research gap, the methodology, the data, the results, the discussion, and the conclusion with future scope',
    blurb: 'For a thesis defense, a viva, a research proposal or a paper presentation.',
    also: ['thesis presentation ppt templates', 'phd viva ppt templates', 'research proposal ppt templates', 'research paper presentation templates', 'dissertation defense templates'],
    intro: ['A thesis defense, a viva or a research talk is judged on how clearly you explain your question, your method and what you found. These templates follow that order: the problem and objectives, the literature and the gap, the methodology, the data, the results and what they mean, then the conclusion and future scope.', 'They suit an M.Tech, MSc or PhD thesis defense, a viva voce, a synopsis or research proposal, a journal club or a conference talk. Open one in SlidesDone and the AI drafts the slides from your thesis title or your own PDF; you check every figure and citation before you present.'],
    tips: [{ title: 'Lead with your question', text: 'Say the research question and why it matters on the first slides, before the background.' }, { title: 'One result per slide', text: 'Show each key result large, with one line saying what it means.' }, { title: 'Prepare for questions', text: 'Keep backup slides on your method and your data: examiners ask about them most.' }],
    faqs: [
      { q: 'How many slides should a thesis defense presentation have?', a: 'For a 20 to 30 minute defense, 15 to 25 slides suits most theses: about one slide a minute, plus backup slides for questions. The templates here start you with the full structure, so you trim rather than build.' },
      { q: 'What should a viva presentation include?', a: 'Your research problem and objectives, a short literature review and the gap you address, your methodology, the results, your conclusions and contributions, and future work. Keep the slides clean and know every number on them.' },
      { q: 'Can I use these for a research proposal or synopsis?', a: 'Yes. Keep the same structure and replace the results with the expected outcomes, a timeline and the resources you need.' },
      { q: 'Can AI make my thesis presentation?', a: 'Yes. Type your thesis title or add your thesis as a PDF, choose a template, and SlidesDone drafts the slides in that design. Check every figure and citation before you present.' },
    ],
    meetings: [
      ['education-thesis-ready', 'M.Tech, MSc or PhD thesis presentation', 'A chapter-by-chapter design that downloads free as a PowerPoint file'],
      ['education-thesis-defense', 'Final thesis defense', 'A calm, formal design that keeps the attention on your findings'],
      ['education-viva', 'Viva voce', 'Clean cards and numbered steps that make your method easy to follow under questioning'],
      ['education-journal', 'Journal club or paper presentation', 'Set like a journal paper: research questions, method flow, tables and captioned figures'],
      ['strategy-fieldwork', 'Research proposal or synopsis', 'Aims, approach, timeline and the resources you ask for'],
      ['reports-survey-findings', 'Survey or questionnaire results', 'Friendly charts for answers from your respondents'],
    ],
    designs: ['education-thesis-ready', 'education-thesis-defense', 'education-viva', 'education-journal', 'reports-research-report', 'strategy-fieldwork', 'case-studies-research-case', 'reports-survey-findings', 'education-science-lab', 'education-observatory', 'product-ux-research', 'education-recitation'],
  },
  {
    category: 'education', slug: 'seminar-and-student-project-ppt-templates', noun: 'Seminar and Student Project', keyword: 'Seminar and Student Project PPT Templates', label: 'Seminars and student projects',
    covers: 'the problem, objectives, the existing and the proposed system, how it works, the tools used, results and a demo, challenges, and the future scope',
    blurb: 'For a final-year or mini project, a college seminar, an internship or a school project.',
    also: ['final year project ppt templates', 'college project presentation templates', 'school project ppt templates', 'mini project ppt templates', 'internship presentation templates'],
    intro: ['A seminar or a project review is marked on how well you explain what you built or studied, not on how many slides you made. These templates give you the order guides and examiners expect: the problem, your objectives, the existing approach and yours, how it works, the results, what you learned and the future scope.', 'Use them for a final-year or mini project review, a technical seminar, an internship report, a group project or a school project. Open one in SlidesDone, type your topic or add your project report, and the AI drafts the slides for you to edit.'],
    tips: [{ title: 'Show it working', text: 'A screenshot or a photo of your project on its own slide says more than a paragraph.' }, { title: 'Share the talk', text: 'In a group project, give each member their own slides and say who presents what.' }, { title: 'Keep the text short', text: 'Three or four points a slide; say the rest aloud.' }],
    faqs: [
      { q: 'How many slides should a seminar presentation have?', a: 'For a 10 to 15 minute seminar, 10 to 15 slides is enough: a title, the problem, the main ideas, an example or result, and a conclusion.' },
      { q: 'What should a final year project presentation include?', a: 'The problem statement, objectives, the existing system and your proposed system, the architecture or modules, the tools you used, results or test cases, a demo, challenges, the conclusion and future scope.' },
      { q: 'Can I use these for a school project?', a: 'Yes. Classroom and Notebook are bright, friendly designs for school projects; the others suit college and university work.' },
      { q: 'Can AI make my project presentation?', a: 'Yes. Type your project title or add your project report as a PDF or Word file, choose a template, and SlidesDone drafts the slides in that design. Check every detail before your review.' },
    ],
    meetings: [
      ['education-project-day', 'Final-year project review', 'A project-board design that downloads free as a PowerPoint file'],
      ['education-capstone', 'Capstone or major project', 'Open, calm layouts for a team’s final project'],
      ['education-group-project', 'Group project presentation', 'Bold titles that hand over easily from one speaker to the next'],
      ['education-seminar', 'Technical seminar', 'A lecture-hall look, with timelines for the history of your topic'],
      ['case-studies-portfolio', 'Internship or portfolio review', 'Airy layouts to show the work you did, one project a slide'],
      ['education-classroom', 'School project', 'Bright colours and stickers for younger students'],
    ],
    designs: ['education-project-day', 'education-seminar', 'education-capstone', 'education-group-project', 'education-classroom', 'education-notebook', 'education-science-lab', 'case-studies-portfolio', 'education-study-card', 'education-lecture-notes', 'education-webinar', 'education-workshop'],
  },
  {
    category: 'classic', slug: 'corporate-ppt-templates', noun: 'Corporate', keyword: 'Corporate PPT Templates', also: ['corporate presentation templates', 'professional ppt templates', 'board report templates', 'government presentation templates'],
    intro: ['Some rooms judge a deck by its structure. A board, an audit committee, a steering group or a government office wants the finding in the title, the figures lined up and the decision at the end. These corporate PPT templates are drawn for those rooms: the title sits at one place on every slide, columns share one grid, colour marks only what matters and every page carries its number.', 'There are no ornaments to delete first. Each template sets tables, charts, options, timelines and registers in its own quiet way, from a navy board paper to a formal letterhead. Open one in SlidesDone, paste your report or your notes, and the AI writes your content into that layout for you to check.'],
    tips: [{ title: 'Write the finding as the title', text: '“Freight is ₹7 Cr over budget” tells a director more than “Freight analysis”.' }, { title: 'Let tables be tables', text: 'Figures to the right, one unit in the title and the total row last. Readers check the sums.' }, { title: 'Ask for one decision', text: 'Give each approval its own slide, with the amount, the reason and the date.' }],
    faqs: [
      { q: 'What makes a presentation template look professional?', a: 'Consistency. The title, the margins and the slide number stay in one place, one or two typefaces are used throughout, and colour is kept for the figure or the status that matters.' },
      { q: 'Which template suits a board meeting?', a: 'Board Paper. It opens with the matters before the board, sets the income statement against budget and last year, compares the options and ends with the resolution to approve.' },
      { q: 'Can I show red, amber and green status?', a: 'Yes. In the Project Status template, write Green, Amber or Red in a table and the cell takes that colour when the slide is laid out. Ratings such as High, Medium and Low work the same way in the audit template.' },
      { q: 'Can I use my company’s colours and logo?', a: 'Yes. Set up a brand kit once and any of these templates takes your colours, fonts and logo while the layout stays as it is.' },
    ],
    meetings: [
      ['classic-board-paper', 'Board or directors’ meeting', 'Agenda, income statement, options and a resolution on ruled white pages'],
      ['classic-management-report', 'Management or client report', 'Titles that state the finding, with chevrons for the plan'],
      ['classic-audit-committee', 'Audit or finance committee', 'Findings with rating, owner and due date in fully ruled tables'],
      ['classic-project-status', 'Monthly project review', 'Workstream status, milestones, schedule and decisions needed'],
      ['classic-official-briefing', 'Government or public body', 'Letterhead pages, numbered clauses and formal tables'],
    ],
  },
  {
    category: 'case-studies', slug: 'case-study-presentation-templates', noun: 'Case Study and Consulting', keyword: 'Case Study Presentation Templates', also: ['case study ppt templates', 'consulting presentation templates', 'business case study templates'],
    intro: ['A case study is a story with proof. These templates lay out the situation, the challenge, your approach, the results, the lessons and the recommendations, so a client or a hiring panel can follow your thinking.', 'Use them for client stories, consulting findings and project reviews. These case study PPT templates also work for an MBA case presentation or a portfolio review, where the panel wants to see how you reasoned, not only the result.', 'Keep each case to one story: one client, one problem, one measurable result. The templates give the result its own slide so the number is not lost in the detail.'],
    tips: [{ title: 'Make the result concrete', text: 'Put a before and after number on the results slide.' }, { title: 'Explain your approach simply', text: 'Show the three or four steps you took, not every detail.' }, { title: 'Quote the client', text: 'A short quote makes the result feel real.' }],
    faqs: [{ q: 'How do I structure a case study presentation?', a: 'Situation, challenge, approach, results, lessons and recommendations. These templates follow that structure.' }, { q: 'Can I use these for consulting deliverables?', a: 'Yes. They are built for findings and recommendations that need clear evidence.' }, { q: 'Can I add client logos?', a: 'Yes. Upload images in the editor and place them anywhere on the slide.' }, { q: 'How long should a case study presentation be?', a: 'Eight to twelve slides is enough for most client stories: situation, challenge, approach, results and lessons, with one slide each for the key evidence.' }, { q: 'Can I use a case study template for a college case presentation?', a: 'Yes. The Consulting Presentation and Research Case Study templates lay out the question, the analysis and the answer, which is what a case panel wants to follow.' }],
    meetings: [
      ['case-studies-client-story', 'Sales meeting with a new prospect', 'A client story with the headline result up front'],
      ['case-studies-success-story', 'Customer success review', 'The result, before and after, and the numbers month by month'],
      ['case-studies-consulting-brief', 'Consulting findings to a client', 'The question asked, the analysis, the answer and the decision requested'],
      ['case-studies-before-and-after', 'Project close-out', 'The same process before and after, in numbers'],
      ['case-studies-research-case', 'Research case presentation', 'Hypotheses, study design, evidence and the primary result'],
      ['case-studies-impact-report', 'Impact report to funders', 'Impact in numbers, how every dollar is spent and the goals ahead'],
      ['case-studies-portfolio', 'Portfolio or job interview', 'Several projects, one slide each, and how you work with clients'],
    ],
  },
  {
    category: 'team', slug: 'team-and-hr-presentation-templates', noun: 'Team and HR', keyword: 'HR Presentation Templates', also: ['employee onboarding presentation templates', 'team introduction templates', 'team meeting templates'],
    intro: ['Onboarding and company updates work best when they feel human. These team and HR templates cover the welcome, mission and values, the team, how you work, benefits, current priorities and a Q&A.', 'Use them for new-hire onboarding, culture decks and all-hands updates. These HR PPT templates also cover hiring plans, benefits guides, policy updates and team offsites.', 'People slides work best with real faces and plain words. Replace the sample photos with your team, keep each slide to one message, and end with who to ask.'],
    tips: [{ title: 'Start with a welcome', text: 'A warm first slide sets the tone for everything after it.' }, { title: 'Put faces to names', text: 'Use photos of the team so new people recognise them.' }, { title: 'Leave room for questions', text: 'End with a Q&A slide and a point of contact.' }],
    faqs: [{ q: 'What should an onboarding presentation include?', a: 'A welcome, your mission and values, the team, how you work, benefits, current priorities and where to ask questions.' }, { q: 'Can I use these for all-hands meetings?', a: 'Yes. The priorities and Q&A slides suit regular company updates.' }, { q: 'Can I change the colours to match my company?', a: 'Yes. Choose a palette in the Style panel and the deck updates.' }, { q: 'Which template is best for a new-hire onboarding session?', a: 'The Employee Onboarding template covers the first week, what you care about, the people they will meet, the first 90 days, tools and access, and how to get help, which is what a new person needs on day one.' }, { q: 'Can I use these for an HR policy announcement?', a: 'Yes. The HR Policy Update template says what is changing, who it applies to, what people need to do and the key dates, one point per slide.' }],
    meetings: [
      ['team-welcome-aboard', 'New-hire onboarding', 'Your first week, people to meet, the first 90 days and how to get help'],
      ['team-all-hands', 'Monthly all-hands meeting', 'The quarter in numbers, milestones, new faces and your questions'],
      ['team-culture-deck', 'Culture or values session', 'What you care about, how decisions get made and who thrives here'],
      ['team-hiring-plan', 'Hiring plan review', 'Headcount by team, the roles, hiring by quarter and the approval asked for'],
      ['team-benefits-guide', 'Benefits briefing', 'Health, time off, family support, money and how to enrol'],
      ['team-policy-update', 'HR policy update', 'What changes, who it applies to, key dates and what to do'],
      ['team-offsite', 'Team offsite', 'Why you are going, the schedule, the workshops and what to know before you travel'],
    ],
  },
]

export const landingBySlug = (slug: string) => LANDINGS.find((l) => l.slug === slug)
/** the category's own page (never a topic collection that borrows the category) */
export const landingByCategory = (id: string) => LANDINGS.find((l) => !l.designs && l.category === id)

/** The designs a page lists: a topic collection's own ids in its order, or the whole category newest first. Pass the catalogue NEWEST FIRST. */
export function landingDesigns<T extends { id: string; category: string }>(l: Landing, newestFirst: readonly T[]): T[] {
  if (!l.designs) return newestFirst.filter((d) => d.category === l.category)
  const byId = new Map(newestFirst.map((d) => [d.id, d]))
  return l.designs.flatMap((id) => { const d = byId.get(id); return d ? [d] : [] })
}
