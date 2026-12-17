import type { CategoryId } from '@prompttoppt/theme'

/**
 * Search landing pages, one per template category. The copy is written per category (not templated) so every page is genuinely
 * different. Slides, counts and designs come from the live template data; only the words live here.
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
export const landingByCategory = (id: string) => LANDINGS.find((l) => l.category === id)
