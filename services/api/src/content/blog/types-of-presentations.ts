import type { BlogArticle } from './index.ts'

/**
 * Written 2026-12-24 from the competitor study ("types of presentations" brings MagicSlides readers in India); extended the same day against presentations.ai's longer article
 * (formats and delivery styles, a choose-by-audience table, a mini-outline per type, all written fresh). General advice only: no statistic, study or claim about another product,
 * so nothing needs a source. No outside links (seed-blog.test.ts).
 */
const article: BlogArticle = {
  slug: 'types-of-presentations',
  title: 'Types of Presentations: 8 Kinds, Formats and Example Outlines',
  summary: 'The eight main types of presentations, from informative talks to pitches and training, plus formats such as online, hybrid, group and seminar, a table to choose by audience, and a slide-by-slide outline for each type.',
  seoTitle: 'Types of Presentations: 8 Kinds With Examples',
  seoDescription: 'Presentation types explained: 8 kinds of presentations, when to use each, formats like online, hybrid and group, and a slide-by-slide outline for every type.',
  tags: ['presentations', 'tutorials', 'students'],
  coverUrl: '/blog-media/types-of-presentations/cover.jpg',
  coverAlt: 'A big yellow 8 with the words types of presentations, beside eight slides labelled inform, persuade, teach, pitch, report, update, train and celebrate',
  featured: false,
  sortOrder: 15,
  plannedFor: '2026-12-24',
  authorName: 'Rupen Bhimani',
  body: `Before you write a single slide, decide which type of presentation you are giving. A talk meant to inform needs a different shape from one meant to persuade, and a pitch needs a different shape from a training session. Choosing the type first tells you how long to speak, how many slides to use and what the audience should do afterwards.

This guide covers the eight most common presentation types, the formats you can deliver them in (in person, online, hybrid, group, seminar, poster and timed talks), a table to choose by audience, and a slide-by-slide mini-outline for each type that you can copy.

## The eight types at a glance

| Type | Main purpose | Typical audience | Usual length |
| --- | --- | --- | --- |
| Informative | Explain a topic or share findings | Classmates, colleagues, the public | 5 to 15 slides |
| Persuasive | Change an opinion or win a decision | Managers, clients, a panel | 8 to 12 slides |
| Instructional | Teach how to do something | Learners, new team members | 8 to 15 slides |
| Pitch | Win support, funding or a customer | Investors, buyers, a committee | 10 to 12 slides |
| Progress report | Show where a project stands | Team, manager, sponsors | 5 to 8 slides |
| Demonstration | Show a product or process working | Customers, trainees | 5 to 8 slides plus the demo |
| Training | Build a skill over a longer session | Employees, students | 15 slides or more, with activities |
| Storytelling | Make an idea memorable through a story | Any audience | 6 to 10 slides |

The slide counts are a starting point, not a rule. A good test is one main idea per slide and about one to two slides for each minute you speak.

## 1. Informative presentation

The goal is understanding. You explain a subject, share research or report what you found. Most school and college talks are of this kind.

**Structure:** the question or topic, background, three to five main points, a summary.
**Tip:** one idea per slide, and a simple chart where numbers help.

## 2. Persuasive presentation

The goal is to change what the audience thinks or decides. Sales talks, policy proposals, debates and budget requests fall here.

**Structure:** the problem, your proposal, the evidence, the objections and your answer to them, the decision you want.
**Tip:** name the decision you want on the first slide, so everyone knows where you are heading.

## 3. Instructional presentation

The goal is to teach people to do something, such as use a tool, fill in a form or follow a lab procedure.

**Structure:** what they will be able to do, the steps in order, a worked example, common mistakes, a practice task.
**Tip:** show each step with a picture or screenshot, and keep the words short.

## 4. Pitch presentation

The goal is a yes: an investment, a contract or approval for a project. A pitch is short and clear, and it is often followed by hard questions.

**Structure:** the problem, your solution, the market or need, how it works, proof, the team, the ask.
**Tip:** end with one specific request, such as an amount, a date or a next meeting.

## 5. Progress report presentation

The goal is to keep people informed and let them decide. Teams use it for weekly or monthly updates, and students use it for project reviews with a guide or mentor.

**Structure:** the goal, what is done, what is next, risks and what you need from the audience.
**Tip:** keep the same layout every time, so people can compare one report with the last.

## 6. Demonstration presentation

The goal is to let people see something work. It can be a product, a process, an app or a science experiment.

**Structure:** the need, a live or recorded walk-through, the result, questions.
**Tip:** rehearse the demo and keep a recording or screenshots in case the live version fails.

## 7. Training presentation

The goal is to build a skill over a longer session, with practice and questions along the way. Induction sessions, workshops and faculty development programmes are common examples.

**Structure:** objectives, short sections of teaching followed by an activity, a recap, a quick check of what people learned.
**Tip:** plan the activities first and then fit the slides around them.

## 8. Storytelling presentation

The goal is to make an idea stick by wrapping it in a story: a person, a problem, a turning point and an outcome. Keynotes, awareness talks and founder stories often use this shape.

**Structure:** the setting, the challenge, what happened, what changed, what it means for the audience.
**Tip:** use one clear picture per scene, and let the story carry the slides, not the other way around.

## Presentation formats and delivery styles

The type is about *why* you speak. The format is about *how and where* you deliver it. Any of the eight types can be given in any of these formats, but each format changes how you build the slides.

| Format | What it is | What to change in your slides |
| --- | --- | --- |
| In person | You and the audience in one room, often with a projector | Large text, high contrast, few words; you carry the detail |
| Online or virtual | Delivered over a video call to people on their own screens | Simpler slides, more of them, and a question or poll every few minutes |
| Hybrid | Some people in the room, some joining online | Repeat room questions aloud, and keep key text away from the edges where call windows sit |
| Group | Two or more speakers share one talk | One design, a clear owner for each section, and a slide that hands over to the next speaker |
| Academic or seminar | A college seminar, viva or conference paper | Method, results and references; numbered slides so examiners can point back |
| Poster | A single large sheet you stand beside at an event | One headline finding, a figure, and short sections people can read from a step away |
| Timed talk | Slides move on by themselves after a fixed time, as in PechaKucha-style events | One picture and very few words per slide; practise until your words match the timing |

### In-person presentations

This is still the most common format in schools, colleges and offices. Check the room before you start: the projector, the cable, the light, and whether people at the back can read your smallest text. Light designs usually read better in a bright room.

### Online and virtual presentations

People watching on a laptop are one click away from their email. Keep each slide on screen for a shorter time, use more slides with fewer words, and ask a question or show a quick poll every few minutes. Share your slides, not your whole screen, so notifications stay private.

### Hybrid presentations

Hybrid is the hardest format because two audiences need different things. Look at the camera when you speak to the online group, repeat every question from the room, and ask one person to watch the chat for you.

### Group presentations

In a college group project, the slides should look like one person made them. Agree on one template and one style for titles and charts before anyone starts. Give each speaker a section, and rehearse the hand-overs, because that is where group talks usually lose time.

### Academic and seminar presentations

Seminars, project vivas and conference talks follow a fixed order: the question, what others have found, your method, your results, what they mean, and your references. Examiners often ask about a specific slide, so number your slides and keep a backup slide for each likely question.

### Poster presentations

A poster is a presentation that has to work without you. Put the main finding in the largest text, use one strong figure, and keep each section short. Prepare a short spoken summary for people who stop at your poster.

### Timed talks

In a timed format, each slide moves on after a set time whether you are ready or not. The best-known version is PechaKucha: 20 slides, 20 seconds each. It rewards practice and pictures, and it punishes long sentences on slides.

## How to choose the right type for your audience

Ask three questions:

1. **What should the audience know, feel or do afterwards?** Know points to informative, feel to storytelling or persuasive, do to instructional, pitch or training.
2. **How much time do you have?** A five-minute talk fits one main idea. A workshop fits several sections with activities.
3. **Who decides?** If someone must say yes, the talk is a pitch or a persuasive one, even if you call it an update.

Then use this table as a quick guide:

| Your audience | What they want | Best type to lead with |
| --- | --- | --- |
| Classmates and a teacher | To understand your topic clearly | Informative |
| A project guide or examiner | Your method, results and what you learned | Informative or progress report, in seminar format |
| A manager or senior team | The status and the decision they need to make | Progress report or persuasive |
| Investors or a startup jury | A reason to back you | Pitch |
| Customers | To see that it works for them | Demonstration, ending with a short pitch |
| New joiners or trainees | A skill they can use next week | Training or instructional |
| A general audience at an event | A memorable idea | Storytelling |

Many real talks mix two kinds of presentations, such as an informative talk with a short persuasive ending. That works as long as you know which type leads.

## Example mini-outlines for each type

Here is a compact slide-by-slide outline for each of the eight types. Change the number of slides to fit your time, but keep the order. Each one starts with a title slide, so it is not listed.

### Informative: "Renewable energy in India" (8 slides)

1. The question: where does our electricity come from?
2. Why it matters: cost, air quality, jobs
3. Solar: how it works, one key figure
4. Wind: how it works, one key figure
5. Hydro and other sources
6. A simple chart comparing the sources
7. Summary in three lines
8. Sources and questions

### Persuasive: "Our college should go paperless for assignments" (8 slides)

1. The decision we are asking for
2. The problem today: paper, printing, lost submissions
3. The proposal in one sentence
4. Evidence: what other departments or colleges have done
5. Cost and effort, honestly stated
6. Objections and our answers
7. The plan for one trial semester
8. The ask, repeated

### Instructional: "How to file a lab report" (8 slides)

1. What you will be able to do by the end
2. The parts of a lab report
3. Step 1: aim and hypothesis
4. Step 2: method and observations
5. Step 3: results, tables and graphs
6. Step 4: conclusion
7. Common mistakes
8. Practice task and checklist

### Pitch: "A campus food-delivery app" (10 slides)

1. The problem students face
2. Our solution, shown in one screen
3. Who needs it and how many
4. How it works in three steps
5. Proof: a pilot, sign-ups or survey results
6. How we earn money
7. Competition and why we are different
8. The team
9. The plan and milestones
10. The ask: amount, time or approval

### Progress report: "Website project, month 2" (6 slides)

1. The goal, unchanged
2. Done this month
3. Next month
4. Risks and blockers
5. Key numbers against the plan
6. What we need from you

### Demonstration: "Our new attendance app" (6 slides)

1. The problem with the current register
2. What you are about to see
3. The live or recorded demo
4. The result: what changed
5. How to get started
6. Questions

### Training: "Customer support basics" (12 slides)

1. Objectives for the session
2. Section 1: who our customers are
3. Activity: sort five sample tickets
4. Section 2: tone and language
5. Activity: rewrite a rude reply
6. Section 3: when to escalate
7. Activity: role play
8. Common mistakes
9. Recap of the three sections
10. Quick quiz
11. Where to get help
12. Feedback

### Storytelling: "Why we started a reading club" (7 slides)

1. The setting: a library nobody used
2. The person: one student who wanted to read
3. The challenge: no time, no books, no friends who read
4. The turning point: the first meeting of five people
5. What changed a year later
6. What it means for you
7. The invitation to join

If you want a starting outline for your own topic, the free [presentation outline generator](/free-tools/presentation-outline-generator) gives you one to edit, and the [speaker notes generator](/free-tools/speaker-notes-generator) helps you plan what to say on each slide.

## Design tips that apply to every type

Whatever the type, the same few rules keep slides easy to follow:

- **One idea per slide.** If a slide needs two titles, split it.
- **Big, readable text.** If the back row cannot read it, it is too small.
- **Pictures and charts over paragraphs.** Put the detail in your notes and say it aloud.
- **A clear last slide.** A summary, a question or an ask works better than a plain "The End". Our guide to the [thank you slide](/blog/thank-you-slide-for-presentation) has ideas.

For more on layout, colour and type, read our [presentation design principles](/blog/presentation-design-principles), and for delivery, our [presentation skills guide](/blog/presentation-skills).

## Turning the type into slides

When you start with a clear type, a tool can draft the deck for you. In SlidesDone you describe the topic and the type of talk, for example "a ten-slide pitch for a school app" or "an informative talk on renewable energy for Class 9", and the AI plans an outline you can check before it builds the slides. Then you edit each slide, or ask Edit with AI to change it in plain words, such as "make this shorter" or "add speaker notes".

If you already have material, start from it: a report, notes or a PDF can become a deck with the [PDF to PPT tool](/free-tools/pdf-to-ppt). Pick a look from the [templates](/templates), or browse [PPT topic ideas](/ppt-topics) if you still need a subject. [Try SlidesDone free](/signup?from=blog-types-of-presentations) with your next talk.

## Frequently asked questions

### What are the main types of presentations?

The most common are informative, persuasive, instructional, pitch, progress report, demonstration, training and storytelling presentations. Each has its own purpose and structure.

### What are the different kinds of presentations by format?

By format, presentations can be in person, online or virtual, hybrid, group, academic or seminar, poster, and timed talks such as PechaKucha. Any type can be delivered in any format.

### What type of presentation is used in schools?

Mostly informative presentations, where a student explains a topic or shares what they found, and sometimes persuasive ones for debates or projects.

### What is the difference between informative and persuasive presentations?

An informative presentation helps the audience understand. A persuasive presentation asks them to agree or act. The facts may be the same, but a persuasive talk ends with a clear request.

### Can one presentation be of more than one type?

Yes. Many talks combine two, such as a demonstration that ends with a pitch. Choose the leading type and let it set the structure.

### Which type of presentation is best for a business meeting?

It depends on the goal. A progress report suits a regular update, a persuasive talk suits a decision, and a pitch suits a request for approval or funding.

### How many slides should a presentation have?

A useful guide is one to two slides for each minute you speak, with one idea per slide. A ten-minute informative talk usually needs eight to twelve slides.

### How do I make a group presentation look consistent?

Agree on one template, one title style and one chart style before anyone starts, and let one person do a final pass on the whole deck before you present.
`
}
export default article
