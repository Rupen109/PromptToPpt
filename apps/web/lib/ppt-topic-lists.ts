import type { Faq } from './seo'
import type { TopicContext, TopicIdea } from './topic-ideas'

/**
 * The written presentation-topic lists behind /ppt-topics (competitor study 2026-12-23: a competitor's "easy presentation topics" list ranks for 95 phrases and its "funny topics"
 * list for 19, each a table of topics with a "create" link). Here every topic is a real question a presenter can build 6 to 12 slides on, with an angle and a type, written by hand,
 * with NO figures (a number would need a source). Each topic's "Make this PPT" button hands the editor the prompt from lib/topic-ideas.ts ideaPrompt().
 * Plain data (node --test runs lib/ppt-topic-lists.test.mjs against it).
 */
export interface TopicGroup { id: string; heading: string; intro: string; ctx: TopicContext; ideas: TopicIdea[] }
export interface TopicList {
  slug: string
  /** the language of the list when it is not English ('hi'): the page marks its own text with it */
  lang?: string
  /** the page's H1 */
  title: string
  /** the <title> (at most 47 characters: the site adds " | SlidesDone") */
  seoTitle: string
  /** 110 to 160 characters */
  description: string
  /** one short line for the hub's card */
  blurb: string
  intro: string
  groups: TopicGroup[]
  tips: { title: string; points: string[] }
  faqs: Faq[]
}

type T = TopicIdea['type']
const t = (title: string, angle: string, type: T): TopicIdea => ({ title, angle, type })

export const TOPIC_LISTS: TopicList[] = [
  {
    slug: 'easy-presentation-topics',
    title: 'Easy Presentation Topics: 60 Ideas for Students and Beginners',
    seoTitle: 'Easy Presentation Topics: 60 Ideas for Students',
    description: 'Easy presentation topics for school, college and work: 60 ideas with an angle for each, from daily life to technology. Pick one and make the PPT in one click.',
    blurb: '60 simple topics a beginner can explain in five minutes.',
    intro: 'An easy presentation topic is one with a single clear question, material you can find in an hour and a point you can make in five to eight minutes. Every idea below has a ready angle and a type, so you can choose, adjust and start building slides right away. Press “Make this PPT” on any topic to open the editor with the topic filled in.',
    groups: [
      {
        id: 'everyday', heading: 'Easy topics from everyday life', intro: 'Things your audience already knows, looked at more closely.', ctx: { audience: 'general' },
        ideas: [
          t('How a mobile phone battery really works', 'Follows charge from the plug to the screen and explains the habits that make a battery last.', 'informative'),
          t('Why we should drink water before we feel thirsty', 'Explains what water does in the body and gives a simple daily routine.', 'persuasive'),
          t('The journey of a letter through the post', 'Traces one letter from the box to the door and what happens at each sorting stop.', 'story'),
          t('How to make a daily timetable that you actually follow', 'Shows a step-by-step way to plan study, rest and play with a sample timetable.', 'how-to'),
          t('Tea or coffee: which is better for a morning?', 'Compares taste, tradition and effects fairly, then lets the audience vote.', 'comparison'),
          t('How a refrigerator keeps food cold', 'Explains the cycle of the coolant in plain steps with one diagram.', 'informative'),
          t('Why queues form and how to make them shorter', 'Uses a canteen or a ticket counter to show what slows a line and what speeds it up.', 'research'),
          t('How to save pocket money for something you want', 'Walks through a goal, a weekly amount and the temptations that get in the way.', 'how-to'),
          t('The story of the bicycle', 'Shows how the bicycle changed from a wooden frame to today’s designs and why it still matters.', 'story'),
          t('Should we use cloth bags instead of plastic ones?', 'Weighs cost, convenience and waste, and ends with a habit the class can start.', 'debate'),
        ],
      },
      {
        id: 'school', heading: 'Easy topics for school students', intro: 'Topics a class 6 to 10 student can research from the textbook and the library.', ctx: { audience: 'school', level: 'Classes 6 to 10' },
        ideas: [
          t('How plants make their own food', 'Explains photosynthesis with a leaf, sunlight, water and air, drawn as one picture.', 'informative'),
          t('Why the moon changes shape', 'Uses a torch and a ball to show the phases and why we always see the same face.', 'informative'),
          t('The water cycle in our town', 'Follows a raindrop from the cloud to the river and back, with local places on the map.', 'story'),
          t('A day in the life of a honeybee', 'Shows the jobs in a hive and why bees matter for the food on our plate.', 'story'),
          t('How to study smarter, not longer', 'Gives five study habits with a small example of each and asks the class to try one.', 'how-to'),
          t('Why we should read a book every month', 'Makes the case with the benefits of reading and a plan for a busy student.', 'persuasive'),
          t('The importance of sleep for students', 'Connects sleep to memory and mood and ends with a bedtime routine.', 'informative'),
          t('Forests: the lungs of the Earth', 'Explains what forests do for air, water and animals and what happens when they shrink.', 'informative'),
          t('Is a pet a good friend for a child?', 'Weighs the joy and the responsibility and gives tips for caring for a pet.', 'debate'),
          t('A great person I admire', 'Tells a short life story and the one lesson the speaker takes from it.', 'story'),
        ],
      },
      {
        id: 'technology', heading: 'Easy topics about technology and the internet', intro: 'Simple explanations of things students use every day.', ctx: { audience: 'general' },
        ideas: [
          t('What happens when you search on the internet', 'Follows a search from the keyboard to the results page in a few clear steps.', 'how-to'),
          t('How to create a strong password', 'Shows what makes a password easy to guess and a simple way to make a better one.', 'how-to'),
          t('What is artificial intelligence, in plain words', 'Explains learning from examples with everyday cases like spam filters and maps.', 'informative'),
          t('Online safety for teenagers', 'Lists the habits that keep an account and a person safe and what to do when something feels wrong.', 'informative'),
          t('How a digital camera turns light into a picture', 'Explains the lens, the sensor and the file in a way a beginner can follow.', 'informative'),
          t('Smartphones: a help or a distraction?', 'Gives both sides with examples and ends with simple rules for balanced use.', 'debate'),
          t('How GPS finds where you are', 'Explains satellites and timing without the maths and shows why maps sometimes drift.', 'informative'),
          t('A short history of the computer', 'Takes the audience from room-sized machines to the phone in a pocket.', 'story'),
          t('How video calls work', 'Explains how your voice and face become data and travel to another screen.', 'informative'),
          t('Why we should back up our files', 'Tells a short story of lost work and shows an easy three-step backup habit.', 'persuasive'),
        ],
      },
      {
        id: 'health', heading: 'Easy topics about health and wellbeing', intro: 'Useful, positive topics that every audience can relate to.', ctx: { audience: 'general' },
        ideas: [
          t('The benefits of a morning walk', 'Describes what a short walk does for body and mind and how to start one.', 'persuasive'),
          t('How to build a balanced plate', 'Shows the parts of a balanced meal with local food examples.', 'how-to'),
          t('Managing exam stress', 'Gives practical ways to stay calm before and during exams and when to ask for help.', 'how-to'),
          t('Why hand washing matters', 'Explains how germs spread and the steps of washing hands properly.', 'informative'),
          t('Yoga for beginners', 'Introduces five simple poses with their benefits and a safe way to begin.', 'how-to'),
          t('Screen time and healthy eyes', 'Explains eye strain and the simple habits that reduce it.', 'informative'),
          t('The power of a good posture', 'Shows how sitting and standing affect the back and neck and how to correct them.', 'informative'),
          t('How to say no politely', 'Gives words and examples for saying no without hurting a friendship.', 'how-to'),
          t('Is breakfast really the most important meal?', 'Looks at what is known, what is myth and what to eat if you are short of time.', 'debate'),
          t('Simple first aid everyone should know', 'Covers a few basic steps for small cuts, burns and nosebleeds.', 'how-to'),
        ],
      },
      {
        id: 'nature', heading: 'Easy topics about nature and the environment', intro: 'Topics with local examples a class can see and discuss.', ctx: { audience: 'school', level: 'Classes 6 to 10' },
        ideas: [
          t('How to reduce, reuse and recycle at home', 'Shows what can be done in a kitchen, a bedroom and a school bag.', 'how-to'),
          t('Why we should save water', 'Makes the case with everyday uses of water and easy ways to use less.', 'persuasive'),
          t('The life cycle of a butterfly', 'Shows the four stages with one picture each and why each stage matters.', 'informative'),
          t('Solar energy: power from the sun', 'Explains how sunlight becomes electricity and where it is used near us.', 'informative'),
          t('Why we need to protect tigers and other big animals', 'Explains food chains and what happens when a top animal disappears.', 'persuasive'),
          t('How to start a small garden on a balcony', 'Lists what to grow, the pots, the sun and the care a beginner needs.', 'how-to'),
          t('What causes rainbows', 'Uses water drops and sunlight to explain colours in plain steps.', 'informative'),
          t('Plastic in the ocean: where does it come from?', 'Follows a bottle from a street to a river to the sea and what each of us can change.', 'story'),
          t('Why is the sky blue and the sunset red?', 'Explains scattering of light with one simple demonstration.', 'informative'),
          t('Compost: turning kitchen waste into soil', 'Describes what goes in, what stays out and how long it takes to work.', 'how-to'),
        ],
      },
      {
        id: 'society', heading: 'Easy topics about society, culture and money', intro: 'For college students and first-time presenters at work.', ctx: { audience: 'college' },
        ideas: [
          t('How to make a monthly budget', 'Walks through income, needs, wants and savings with a sample budget.', 'how-to'),
          t('Why festivals matter in our culture', 'Looks at what festivals teach about community, food and tradition.', 'informative'),
          t('The rise of online shopping', 'Shows what changed for shoppers and shops and what stayed the same.', 'case-study'),
          t('How to prepare for your first job interview', 'Covers research, practice answers and questions to ask, step by step.', 'how-to'),
          t('Is a college degree still worth it?', 'Weighs learning, skills and cost and gives a balanced answer.', 'debate'),
          t('Time management for busy people', 'Compares three simple methods and helps the audience pick one.', 'comparison'),
          t('The importance of teamwork', 'Uses one group project to show what makes teams succeed or stall.', 'persuasive'),
          t('How a startup begins: from idea to first customer', 'Follows a small business through its first steps with a made-up example.', 'story'),
          t('Public speaking: how to beat the fear', 'Gives practice techniques and a plan for the first minute of a talk.', 'how-to'),
          t('Volunteering: why giving time matters', 'Shows what volunteering gives to a community and to the volunteer.', 'persuasive'),
        ],
      },
    ],
    tips: {
      title: 'How to pick the right easy topic',
      points: [
        'Choose a topic you can explain in one sentence. If you cannot, it is still too big.',
        'Look for a question, not just a subject: “Why does the moon change shape?” is easier to present than “The moon”.',
        'Check that you can find two or three reliable sources in an hour before you commit.',
        'Match the time: five minutes holds one idea, ten minutes holds one idea with a clear example for each point.',
        'Pick something your audience cares about or can see in their own life.',
      ],
    },
    faqs: [
      { q: 'What are some easy presentation topics for students?', a: 'Topics with one clear question and sources you can find quickly: how something works (a refrigerator, GPS), why something happens (the moon’s phases, rainbows), or a habit worth building (a study timetable, a balanced plate). This page lists 60, grouped by school, technology, health, nature and society.' },
      { q: 'How do I choose a good presentation topic?', a: 'Pick a question you can answer in one sentence, check that two or three sources exist, and make sure it fits the time you have. A narrow topic explained well beats a broad topic skimmed.' },
      { q: 'Can I turn a topic into a PPT in one click?', a: 'Yes. Press “Make this PPT” under any topic. It opens the editor with the topic, its angle and the audience filled in, and the AI writes and designs the slides. Making and editing decks is free to start.' },
      { q: 'How many slides do I need for a five-minute talk?', a: 'About five to eight slides: a title, the question, three or four points with one example each, and a closing slide. One idea per slide keeps you on time.' },
      { q: 'Are these topics free to use?', a: 'Yes. Use them for class, work or practice. For marks or publication, add your own research and cite your sources.' },
    ],
  },
  {
    slug: 'funny-presentation-topics',
    title: 'Funny Presentation Topics: 30 Ideas That Make Everyone Laugh',
    seoTitle: 'Funny Presentation Topics: 30 Fun Ideas for PPT',
    description: 'Funny presentation topics for school, college and work: 30 fun, safe ideas with an angle for each. Pick a topic and make the PPT in one click.',
    blurb: '30 light-hearted topics that still have a real point.',
    intro: 'Searching for funny topics for presentation PPT, or fun topics to present in class? A funny presentation works when it is built on a real point and a gentle joke about something everyone has seen. Every topic below is friendly (nobody is the butt of the joke) and comes with an angle you can follow. Press “Make this PPT” on any topic to open the editor with it filled in, then add your own examples.',
    groups: [
      {
        id: 'school-college', heading: 'Funny topics for school and college life', intro: 'Shared experiences that every student recognises.', ctx: { audience: 'college' },
        ideas: [
          t('Why the last bench is the best seat in the classroom', 'Makes a mock case for the last bench, then reveals what the front bench has going for it.', 'persuasive'),
          t('The five stages of an exam night', 'Walks through hope, panic, snacks and sunrise as if they were a scientific process.', 'story'),
          t('How to look busy during a group project', 'A tongue-in-cheek guide that ends with how to genuinely contribute.', 'how-to'),
          t('A field guide to the types of students in a class', 'Describes the note-taker, the last-minute genius and the one who always has a charger.', 'informative'),
          t('Why every assignment is due at midnight', 'Explains the science of deadlines with a graph of effort against time left.', 'research'),
          t('Canteen food: a review in five stars', 'Reviews the menu like a food critic and finds the one dish that deserves the praise.', 'comparison'),
          t('Excuses we give for not doing homework, ranked', 'Ranks classic excuses by creativity and ends with a plan to stop needing them.', 'comparison'),
          t('The great charger shortage in the library', 'Treats a missing charger as a mystery to be solved with evidence.', 'story'),
          t('If our teachers were superheroes', 'Gives each teacher a power and a weakness, kindly.', 'story'),
          t('How to survive a Monday morning lecture', 'A comic survival guide with real tips for staying awake and focused.', 'how-to'),
        ],
      },
      {
        id: 'tech-life', heading: 'Funny topics about technology and modern life', intro: 'The small absurd things about the gadgets we cannot live without.', ctx: { audience: 'general' },
        ideas: [
          t('Why the Wi-Fi is always weakest where you need it most', 'A mock investigation into walls, routers and bad luck, with a few real fixes at the end.', 'research'),
          t('Autocorrect: the world’s most confident mistake', 'Shows funny autocorrect moments and how to stop it changing what you meant.', 'informative'),
          t('A user manual for a smartphone nobody reads', 'Reads a manual aloud as if it were a drama and then shows the three settings worth knowing.', 'how-to'),
          t('Why we say “I’m on my way” when we haven’t left', 'Explores white lies of messaging and what polite honesty could sound like.', 'persuasive'),
          t('The life story of a lost TV remote', 'Follows a remote through the sofa, the cushions and the drawer.', 'story'),
          t('Group chats: a survival guide', 'Describes the roles in a group chat and tips for muting with love.', 'how-to'),
          t('What if the internet went down for one day?', 'Imagines a normal day without the internet and finds what people would do instead.', 'story'),
          t('Robots in the kitchen: promises and reality', 'Compares what kitchen robots promise with what they do, with a smile.', 'comparison'),
          t('The mystery of the phone that is always at one percent', 'Explains battery habits with humour and gives real ways to avoid the panic.', 'informative'),
          t('How to explain your job to your grandparents', 'A warm, funny look at translating modern work into simple words.', 'how-to'),
        ],
      },
      {
        id: 'food-pets', heading: 'Funny topics about food, pets and everyday life', intro: 'Safe, friendly humour for any audience.', ctx: { audience: 'general' },
        ideas: [
          t('The great debate: should pineapple be on pizza?', 'Presents both sides with mock seriousness and ends with a vote.', 'debate'),
          t('Why every family has one relative who knows the recipe but never writes it down', 'A loving look at family recipes and a plan for finally writing one down.', 'story'),
          t('What my dog thinks about Mondays', 'Imagines a dog’s week and finds what people can learn from it.', 'story'),
          t('Cats: the original project managers', 'Compares cat behaviour with management habits, kindly.', 'comparison'),
          t('The art of packing a suitcase you will not need', 'A funny guide to over-packing and a short list of what matters.', 'how-to'),
          t('Why we all need a nap', 'Makes a serious case for afternoon naps with a light touch.', 'persuasive'),
          t('Chai versus coffee: the final showdown', 'Stages a mock debate with a winner chosen by the audience.', 'debate'),
          t('How to win an argument about where to eat', 'A gentle guide to group decision making that works for any group.', 'how-to'),
          t('Things that sound fake but are true about everyday objects', 'Shares surprising, checkable facts about common objects and where to verify them.', 'informative'),
          t('The traffic jam as a learning opportunity', 'Finds what a jam can teach about patience, planning and podcasts.', 'persuasive'),
        ],
      },
    ],
    tips: {
      title: 'How to keep a funny presentation professional',
      points: [
        'Build the joke around a real point. The audience should leave with something they can use as well as something that made them smile.',
        'Laugh at a shared situation, not at a person. Keep every example friendly.',
        'Keep slides simple: one picture and one line per slide gives your timing room.',
        'Rehearse the pauses. A joke lands on the pause after it, not the words.',
        'Know your audience: what is funny in a class group may not suit a work meeting.',
      ],
    },
    faqs: [
      { q: 'What are good funny topics for a presentation?', a: 'Shared everyday experiences work best: exam nights, group projects, group chats, Wi-Fi that fails at the wrong moment. This page lists 30 friendly topics for school, technology and everyday life, each with an angle.' },
      { q: 'How do I make a funny presentation still serious enough for class?', a: 'Give it a real point. Pick a topic, make the audience laugh at the situation, then end with something useful, such as tips or a lesson. Your teacher sees a structured talk; your classmates enjoy it.' },
      { q: 'Can I make a funny PPT in one click?', a: 'Yes. Press “Make this PPT” under a topic and the editor opens with the topic and its angle filled in. The AI writes and designs the slides, and you can ask it to make the tone lighter or add jokes.' },
      { q: 'How long should a funny presentation be?', a: 'Short: three to five minutes, with five to seven slides. Humour works best when it does not outstay its welcome.' },
      { q: 'Are the topics safe for school and work?', a: 'They are written to be friendly and free of jokes about people, so they suit school, college and most workplaces. Adjust the tone to your own audience.' },
    ],
  },
  {
    slug: 'seminar-topics-for-students',
    title: 'Seminar Topics for Students: 50 Ideas for Every Branch',
    seoTitle: 'Seminar Topics for Students: 50 Ideas',
    description: 'Seminar topics for students in computer science, engineering, commerce, science and medicine: 50 current ideas, each with an angle. Make the PPT in one click.',
    blurb: '50 current seminar topics for computer science, engineering, commerce and medicine.',
    intro: 'A good seminar topic is current enough to interest the panel and narrow enough to explain properly in the time you have. Every idea below comes with an angle that shows how to build it, grouped by branch. Press “Make this PPT” on any topic to open the editor with it filled in, then add your own sources and examples.',
    groups: [
      {
        id: 'computer-science', heading: 'Seminar topics for computer science and IT', intro: 'Current ideas with a clear mechanism to explain.', ctx: { audience: 'college', level: 'Computer science and IT' },
        ideas: [
          t('Retrieval-augmented generation: how AI answers from your own documents', 'Explains how a model looks up passages first and then writes an answer, and why that reduces made-up facts.', 'informative'),
          t('Zero-trust security: never trust, always verify', 'Shows how checking every request replaces the old idea of a safe internal network.', 'informative'),
          t('How blockchain records stay tamper-evident', 'Walks through blocks, hashes and agreement between computers without the hype.', 'informative'),
          t('Serverless computing versus virtual machines', 'Compares cost, control and speed of setup, and says which jobs suit each.', 'comparison'),
          t('Federated learning: training AI without moving the data', 'Explains how phones or hospitals can train a shared model while their data stays where it is.', 'research'),
          t('Explainable AI: can we trust a model we cannot read?', 'Weighs the need for explanations in medicine and finance against the cost in accuracy.', 'debate'),
          t('Digital public infrastructure: how open payment and identity systems fit together', 'Shows how shared, open building blocks let many apps and services work on one base.', 'case-study'),
          t('Edge AI: running models on a phone instead of the cloud', 'Explains why privacy and speed push models onto devices and what had to be shrunk to fit.', 'informative'),
          t('Quantum computing in plain words: what it can and cannot do', 'Separates the real strengths of quantum machines from the popular myths.', 'informative'),
          t('Ethical hacking: how companies test their own defences', 'Describes the steps of a penetration test and the rules that keep it legal and safe.', 'how-to'),
        ],
      },
      {
        id: 'engineering', heading: 'Seminar topics for mechanical, civil and electrical engineering', intro: 'Topics that connect classroom theory to what is being built today.', ctx: { audience: 'college', level: 'Engineering' },
        ideas: [
          t('Regenerative braking: turning stopping into power', 'Explains how a motor works backwards to feed energy to the battery and where it helps most.', 'informative'),
          t('3D printing in manufacturing: from prototype to final part', 'Follows one part from design file to finished product and compares it with casting and machining.', 'case-study'),
          t('Green hydrogen as a fuel for heavy transport', 'Explains how it is made and used, and weighs its promise against storage and cost problems.', 'research'),
          t('Smart grids: how they balance supply and demand', 'Shows how sensors and software help the grid cope with solar, wind and peak evenings.', 'informative'),
          t('Earthquake-resistant building design', 'Explains base isolation, flexible frames and the simple rules that make a building safer.', 'informative'),
          t('Self-healing concrete', 'Describes how embedded bacteria or capsules seal cracks and where it makes sense to use them.', 'research'),
          t('Wind turbine design: why the blades look the way they do', 'Explains lift, pitch and spacing with one diagram and what limits turbine size.', 'informative'),
          t('Electric vehicle charging: fast, slow and battery swapping compared', 'Compares the three approaches on convenience, cost and the strain on the grid.', 'comparison'),
          t('Robots on the assembly line: where people still matter', 'Argues what robots do best, what they struggle with and how jobs change.', 'debate'),
          t('Rainwater harvesting and smart metering for a campus', 'Sizes a simple system and shows how metering could cut wasted water on a campus like yours.', 'case-study'),
        ],
      },
      {
        id: 'commerce', heading: 'Seminar topics for commerce and management', intro: 'For B.Com, BBA and MBA seminars and viva presentations.', ctx: { audience: 'college', level: 'Commerce and management' },
        ideas: [
          t('Buy now, pay later: how it changes spending habits', 'Explains how the model works, why it appeals, and what responsible use looks like.', 'informative'),
          t('Quick commerce: how dark stores make fast delivery work', 'Breaks down the stores, the stock and the riders behind a fast delivery promise.', 'case-study'),
          t('ESG reporting: why investors ask for it', 'Explains the three letters, what companies disclose and how to read a report critically.', 'informative'),
          t('Gig work: freedom or insecurity?', 'Weighs flexibility against protection and proposes what a fair arrangement could include.', 'debate'),
          t('Brand storytelling: how small businesses compete with big ones', 'Uses one small brand to show how a clear story builds loyalty without a large budget.', 'case-study'),
          t('Digital payments and the cash economy', 'Looks at how digital payments spread, who still relies on cash and why.', 'informative'),
          t('Remote, hybrid or office: choosing a work model', 'Compares the three on productivity, culture and cost and gives a way to choose.', 'comparison'),
          t('How startups use customer interviews before building', 'Shows the questions to ask and the answers that change a product plan.', 'how-to'),
          t('Behavioural economics: why defaults decide so many choices', 'Explains defaults, framing and loss aversion with everyday money examples.', 'informative'),
          t('Sustainable supply chains: what customers can check', 'Explains traceability and labels and which claims deserve a second look.', 'research'),
        ],
      },
      {
        id: 'science-medical', heading: 'Seminar topics for science, pharmacy and medical students', intro: 'Topics with a clear mechanism and honest limits.', ctx: { audience: 'college', level: 'Science and medicine' },
        ideas: [
          t('Gene editing explained: the tool, the promise, the questions', 'Explains how a cut and repair of DNA works and the ethical questions it raises.', 'informative'),
          t('Telemedicine: bringing the doctor to the village', 'Follows a remote consultation end to end and what it can and cannot replace.', 'case-study'),
          t('Personalised medicine: treatment fitted to the patient', 'Shows how genes and history can guide the choice and dose of a medicine.', 'informative'),
          t('Antimicrobial resistance and the responsible use of antibiotics', 'Explains how resistance spreads and what clinicians and patients can each do.', 'persuasive'),
          t('Wearable health devices: what they measure and what they miss', 'Compares sensors with clinical tests and says what a reading can and cannot tell you.', 'comparison'),
          t('The gut microbiome and health', 'Explains what lives in the gut, what research suggests and what is still uncertain.', 'research'),
          t('Nanotechnology in drug delivery', 'Describes how tiny carriers deliver a drug to the right place and what has to be proven first.', 'research'),
          t('Mental health in college: signs, support and stigma', 'Gives signs to notice, ways to help a friend and where to find professional support.', 'persuasive'),
          t('Biodegradable plastics: promise and limits', 'Explains what breaks down, where and how fast, and why labels can mislead.', 'research'),
          t('How a new vaccine is tested before it reaches people', 'Walks through the trial phases and the checks at each step in plain language.', 'informative'),
        ],
      },
      {
        id: 'general', heading: 'Seminar topics on society and the future', intro: 'Open topics that suit any branch.', ctx: { audience: 'college' },
        ideas: [
          t('Digital detox: do we really need one?', 'Looks at what constant notifications do to attention and tests simple ways to cut back.', 'debate'),
          t('Fake news: how to check before you share', 'Teaches a short routine for checking a claim, a picture and a source.', 'how-to'),
          t('Women in STEM: barriers and role models', 'Describes the obstacles, what has helped and the people who changed the field.', 'persuasive'),
          t('How cities can prepare for heat waves', 'Explains shade, cool roofs, water points and early warnings with simple examples.', 'case-study'),
          t('The future of work and the skills that last', 'Separates skills that tools will replace from those that stay valuable.', 'informative'),
          t('Social media and attention: what research suggests', 'Summarises what is known and unknown about attention, mood and screen habits.', 'research'),
          t('Financial literacy for young adults', 'Covers budgeting, saving, credit and common scams in a practical order.', 'how-to'),
          t('Open source: how shared code runs the world', 'Explains how volunteers and companies build software that everyone uses.', 'informative'),
          t('Sustainable fashion: what to look for before you buy', 'Compares fast and slow fashion and gives a short checklist for shoppers.', 'comparison'),
          t('Surveillance cameras in public places: safety or privacy?', 'Weighs the benefits and the risks and proposes rules that balance both.', 'debate'),
        ],
      },
    ],
    tips: {
      title: 'How to prepare a seminar presentation',
      points: [
        'Start with the question your seminar answers, and state it on the second slide.',
        'Use two or three reliable sources and name them on a final slide.',
        'Show one diagram that carries the main idea, instead of many small pictures.',
        'Prepare for questions: write the three hardest ones you can imagine and answer them.',
        'Keep to the time you are given. One idea per slide helps you stay on schedule.',
      ],
    },
    faqs: [
      { q: 'What are good seminar topics for students?', a: 'A good seminar topic is current, has a clear mechanism to explain and is narrow enough for your time slot. This page lists 50 across computer science, engineering, commerce, science and medicine, and general topics on society and the future.' },
      { q: 'How do I choose a seminar topic?', a: 'Pick a topic you can explain to a classmate in two minutes, check that you can find recent, reliable sources, and ask your guide to approve the angle before you start.' },
      { q: 'How many slides should a seminar have?', a: 'Plan about one slide a minute: a title, the question, background, three to five content slides, a summary and references. Fewer, clearer slides beat a long deck.' },
      { q: 'Can I make the seminar PPT in one click?', a: 'Yes. Press “Make this PPT” under any topic and the editor opens with the topic, its angle and the audience filled in. Making and editing decks is free to start.' },
      { q: 'Should I cite sources in a seminar presentation?', a: 'Yes. Put the sources on the last slide, and check any figure or claim against them. The AI writes the slides, but you are responsible for what you present.' },
    ],
  },
  {
    slug: 'science-presentation-topics',
    title: 'Science Presentation Topics: 40 Ideas for Class and College',
    seoTitle: 'Science Presentation Topics: 40 Ideas for PPT',
    description: 'Science presentation topics in physics, chemistry, biology and earth science: 40 ideas with an angle for each, for school and college. Make the PPT in a click.',
    blurb: '40 topics in physics, chemistry, biology and earth science.',
    intro: 'A science presentation works best when it explains one mechanism clearly: what happens, why it happens and how you could see it for yourself. The ideas below are grouped by subject, and each has an angle that shows how to build it. Press “Make this PPT” on any topic to open the editor with it filled in.',
    groups: [
      {
        id: 'physics', heading: 'Physics presentation topics', intro: 'Everyday machines and forces explained.', ctx: { audience: 'school', level: 'Classes 9 to 12' },
        ideas: [
          t('How magnets work and why some metals are not magnetic', 'Explains magnetic fields and domains with a simple demonstration the class can try.', 'informative'),
          t('Why aeroplanes stay in the air: lift explained', 'Uses the shape of a wing and the flow of air to explain lift and the role of speed.', 'informative'),
          t('How a microwave oven heats food', 'Shows how waves make water molecules move and why some foods heat unevenly.', 'informative'),
          t('Sound waves: why we hear an echo', 'Explains reflection, the time delay and why some rooms sound different from others.', 'informative'),
          t('Newton’s three laws in a cricket match', 'Uses a bat, a ball and a fielder to show each law in action.', 'story'),
          t('Why ice floats: the strange behaviour of water', 'Explains the structure of ice and why this matters for life in lakes.', 'informative'),
          t('How solar panels turn light into electric current', 'Follows a photon into a cell and out as a current, with a simple circuit.', 'informative'),
          t('Electric motors: the idea behind every fan', 'Shows how a magnetic field and a current make something spin.', 'informative'),
          t('Black holes explained simply', 'Explains gravity, escape speed and what we can and cannot observe.', 'informative'),
          t('Friction: friend and enemy', 'Compares the times when we want more friction and the times we want less.', 'comparison'),
        ],
      },
      {
        id: 'chemistry', heading: 'Chemistry presentation topics', intro: 'Reactions you can see in the kitchen and the lab.', ctx: { audience: 'school', level: 'Classes 9 to 12' },
        ideas: [
          t('Why iron rusts and how to stop it', 'Explains the reaction with oxygen and water and compares paint, galvanising and oil.', 'informative'),
          t('Acids and bases in the kitchen', 'Uses lemon, soda and tea to show how acidity changes taste and colour.', 'informative'),
          t('How soap cleans: the molecule with two ends', 'Explains how one end attaches to oil and the other to water, with a simple drawing.', 'informative'),
          t('The periodic table: how patterns were discovered', 'Tells the story of the people who saw order in the elements and predicted missing ones.', 'story'),
          t('Fireworks: the chemistry of colour', 'Explains which metal salts give which colours and why safety matters.', 'informative'),
          t('Fuel cells versus batteries', 'Compares how each stores or makes energy and where each is used.', 'comparison'),
          t('How water is purified for our taps', 'Follows water through screening, settling, filtering and disinfection.', 'how-to'),
          t('Polymers: from carry bags to car parts', 'Explains long chain molecules and why different plastics behave differently.', 'informative'),
          t('Fermentation: how curd, bread and idli are made', 'Shows the microbes at work and why warmth and time matter.', 'informative'),
          t('Green chemistry: designing less waste', 'Explains simple principles that make products and processes cleaner.', 'persuasive'),
        ],
      },
      {
        id: 'biology', heading: 'Biology presentation topics', intro: 'Living systems from cells to ecosystems.', ctx: { audience: 'school', level: 'Classes 9 to 12' },
        ideas: [
          t('How vaccines teach the body to fight germs', 'Explains memory in the immune system with a simple before-and-after picture.', 'informative'),
          t('The human heart: a pump that never rests', 'Follows blood through the four chambers and the valves that keep it moving one way.', 'informative'),
          t('DNA: the instruction book inside every cell', 'Explains genes, copying and mistakes with a simple analogy.', 'informative'),
          t('How bees communicate', 'Describes the waggle dance and what it tells other bees about food.', 'story'),
          t('Why we need biodiversity', 'Shows what a varied ecosystem does for food, water and medicine.', 'persuasive'),
          t('The immune system as a team of defenders', 'Introduces the main cells as characters in one clear story.', 'story'),
          t('How plants sense light and gravity', 'Explains growth towards light and roots downwards with a simple experiment.', 'informative'),
          t('Food chains and what happens when one link breaks', 'Uses one local ecosystem to show how a missing species affects the rest.', 'case-study'),
          t('Photosynthesis and respiration compared', 'Lays the two processes side by side and shows how they balance each other.', 'comparison'),
          t('How the brain learns a new skill', 'Explains practice, sleep and feedback in simple terms with study tips.', 'informative'),
        ],
      },
      {
        id: 'earth-space', heading: 'Earth and space presentation topics', intro: 'Our planet and what lies beyond it.', ctx: { audience: 'school', level: 'Classes 9 to 12' },
        ideas: [
          t('Why we have seasons', 'Corrects the common idea about distance from the Sun and explains the tilt of the Earth.', 'informative'),
          t('How earthquakes are measured and what can be predicted', 'Explains seismographs and scales and what scientists can and cannot forecast.', 'research'),
          t('The life cycle of a star', 'Tells the story from gas cloud to the final stage, with one picture per stage.', 'story'),
          t('What causes the monsoon', 'Explains heating of land and sea and the winds that bring seasonal rain.', 'informative'),
          t('Why leap years exist', 'Shows how the calendar keeps pace with the seasons and why the fix is needed.', 'informative'),
          t('How the Moon moves the tides', 'Explains gravity, the two bulges and why tides differ across a month.', 'informative'),
          t('The rock cycle: how one rock becomes another', 'Follows a rock through melting, pressing and weathering.', 'story'),
          t('Climate and weather: what is the difference?', 'Compares them with examples and shows why one cold day does not disprove a trend.', 'comparison'),
          t('How satellites help farmers and forecasters', 'Shows images and measurements from space turned into rain alerts and crop advice.', 'case-study'),
          t('Could people live on Mars?', 'Weighs the challenges of air, water and radiation against the reasons to try.', 'debate'),
        ],
      },
    ],
    tips: {
      title: 'How to present a science topic clearly',
      points: [
        'Explain one mechanism: what happens, why, and how to see it yourself.',
        'Use one clear diagram per idea and label it in your own words.',
        'Include a small demonstration or a question for the class to answer.',
        'State your sources, and check every number against them.',
        'End with what the idea explains in daily life, so it stays in memory.',
      ],
    },
    faqs: [
      { q: 'What are good science presentation topics?', a: 'Topics that explain one mechanism clearly, such as how magnets work, why iron rusts or how vaccines train the immune system. This page lists 40 across physics, chemistry, biology and earth science.' },
      { q: 'How do I make a science presentation interesting?', a: 'Start with a question people can relate to, show one clear diagram, add a small demonstration or surprise, and finish with how the idea shows up in daily life.' },
      { q: 'Can I make a science PPT in one click?', a: 'Yes. Press “Make this PPT” under a topic and the editor opens with the topic, its angle and the level filled in. Making and editing decks is free to start.' },
      { q: 'How long should a school science presentation be?', a: 'Usually five to eight minutes with five to eight slides: the question, the explanation, one example or demonstration and a summary.' },
    ],
  },
  {
    slug: 'it-and-technology-presentation-topics',
    title: 'IT and Technology Presentation Topics: 40 Ideas',
    seoTitle: 'IT & Technology Presentation Topics: 40 Ideas',
    description: 'IT and technology presentation topics on AI, data, security, cloud, software and careers: 40 ideas with an angle for each. Make the PPT in one click.',
    blurb: '40 topics on AI, security, cloud, software and IT careers.',
    intro: 'Technology topics age quickly, so the best ones explain a lasting idea with a current example. Every topic below has an angle that shows how to build it, grouped into AI and data, security and cloud, software and the web, and careers and the future. Press “Make this PPT” on any topic to open the editor with it filled in.',
    groups: [
      {
        id: 'ai-data', heading: 'AI and data presentation topics', intro: 'Machine learning and data work explained plainly.', ctx: { audience: 'college', level: 'IT' },
        ideas: [
          t('Machine learning versus deep learning', 'Draws the line between the two with one example each and when to use which.', 'comparison'),
          t('How chatbots understand and answer questions', 'Follows a question through tokens, a model and a reply, without the maths.', 'informative'),
          t('Bias in AI: where it comes from and how to reduce it', 'Shows how skewed data creates unfair results and the checks that help.', 'research'),
          t('Computer vision: how a camera learns to see', 'Explains how a model learns shapes from examples and where it still fails.', 'informative'),
          t('Recommendation systems: why you see what you see', 'Explains how shows and products are suggested and how to take back some control.', 'informative'),
          t('Prompt writing: getting better answers from AI', 'Gives a repeatable way to write a clear request, with before and after examples.', 'how-to'),
          t('Data cleaning: the unglamorous work behind every chart', 'Shows common problems in raw data and a simple routine for fixing them.', 'how-to'),
          t('AI in healthcare: promises and limits', 'Weighs faster scans and triage against errors, privacy and accountability.', 'debate'),
          t('Big data versus small data', 'Compares what each can answer and why more data is not always better.', 'comparison'),
          t('Responsible AI rules for a company', 'Sets out a short list of rules: purpose, data, testing, human review and appeal.', 'persuasive'),
        ],
      },
      {
        id: 'security-cloud', heading: 'Cyber security and cloud presentation topics', intro: 'Protecting systems and running them online.', ctx: { audience: 'college', level: 'IT' },
        ideas: [
          t('Phishing: how to spot a trap', 'Shows real-looking messages and the small clues that give them away.', 'how-to'),
          t('Two-factor authentication: why a password is not enough', 'Explains how a second check blocks most stolen-password attacks.', 'persuasive'),
          t('Cloud computing basics: public, private and hybrid', 'Compares the three models with a simple analogy and a use for each.', 'informative'),
          t('Ransomware: how it works and how to prepare', 'Follows an attack step by step and the backups and habits that limit the damage.', 'case-study'),
          t('Encryption in everyday life', 'Explains how messages, payments and websites stay private.', 'informative'),
          t('Data privacy laws: what they ask companies to do', 'Summarises consent, access and deletion rights in plain language.', 'informative'),
          t('Backup strategies that actually work', 'Explains copies, locations and test restores, and the mistakes people make.', 'how-to'),
          t('Containers and Docker explained', 'Compares a container with a virtual machine and shows why teams use them.', 'informative'),
          t('How websites stay up during updates', 'Explains rolling releases and why users rarely notice a change.', 'informative'),
          t('Password managers: are they safe to use?', 'Weighs the risks of one vault against the risks of reused passwords.', 'debate'),
        ],
      },
      {
        id: 'software-web', heading: 'Software and web presentation topics', intro: 'How the apps and sites we use are built.', ctx: { audience: 'college', level: 'IT' },
        ideas: [
          t('How a website loads: from address to screen', 'Follows a request through the address lookup, the server and the browser.', 'informative'),
          t('Progressive web apps versus native apps', 'Compares install, speed, features and cost, and when each is the better choice.', 'comparison'),
          t('APIs: how apps talk to each other', 'Explains requests and responses with a restaurant analogy and one real example.', 'informative'),
          t('Version control with Git: working without fear', 'Shows commits, branches and merges in a simple team scenario.', 'how-to'),
          t('Low-code and no-code: who is it really for?', 'Looks at what it does well, where it hits limits and who benefits.', 'debate'),
          t('Accessibility: building software everyone can use', 'Shows common barriers and the small design choices that remove them.', 'persuasive'),
          t('Agile versus waterfall', 'Compares planning, change and delivery in the two approaches and when to use each.', 'comparison'),
          t('Open source licences in plain words', 'Explains what each kind of licence lets you do and what it asks in return.', 'informative'),
          t('Testing: why bugs are cheaper to fix early', 'Shows how the cost of a defect grows and the kinds of tests that catch it.', 'persuasive'),
          t('How free apps make money', 'Explains advertising, subscriptions and data, and what users can check.', 'case-study'),
        ],
      },
      {
        id: 'careers-future', heading: 'IT careers and future technology topics', intro: 'Where technology and jobs are heading.', ctx: { audience: 'college', level: 'IT' },
        ideas: [
          t('Skills a fresher needs for an IT job', 'Lists the basics employers look for and a plan to build them in a few months.', 'how-to'),
          t('The Internet of Things at home: convenience versus risk', 'Weighs smart devices against privacy and security and gives safe-use tips.', 'debate'),
          t('The rise of the cloud engineer', 'Describes what the job involves, the skills required and how to begin.', 'informative'),
          t('Blockchain beyond cryptocurrency', 'Looks at supply chains, records and credentials and where it is not needed.', 'informative'),
          t('Augmented and virtual reality in classrooms', 'Shows lessons that work better when students can walk around a model, and what it takes to run them.', 'case-study'),
          t('5G and what it makes possible', 'Explains speed, latency and capacity and the uses that depend on them.', 'informative'),
          t('Green IT: the energy cost of data centres', 'Explains where the energy goes and how companies reduce it.', 'research'),
          t('Digital twins in industry', 'Explains how a live software copy of a machine or a building supports decisions.', 'informative'),
          t('Careers in cyber security', 'Compares the roles from analyst to engineer and the first steps into each.', 'informative'),
          t('Will AI replace programmers?', 'Separates tasks that tools speed up from the work that still needs a person.', 'debate'),
        ],
      },
    ],
    tips: {
      title: 'How to present a technology topic well',
      points: [
        'Explain the idea first and the product name second. Ideas last longer than tools.',
        'Use one analogy from daily life for each new concept.',
        'Show a real example or a short demo; a screenshot is better than a paragraph.',
        'Name the limits and risks as well as the benefits, so the talk is trusted.',
        'Check anything time-sensitive, such as versions and dates, on the day you present.',
      ],
    },
    faqs: [
      { q: 'What are good IT presentation topics?', a: 'Topics that explain a lasting idea with a current example: how chatbots answer questions, why two-factor authentication works, how APIs let apps talk to each other. This page lists 40 across AI and data, security and cloud, software and the web, and careers.' },
      { q: 'How do I present a technical topic to a non-technical audience?', a: 'Start with the problem it solves, use one everyday analogy, show one example, and keep terms to a minimum. Define any word you cannot avoid.' },
      { q: 'Can I make an IT PPT in one click?', a: 'Yes. Press “Make this PPT” under a topic and the editor opens with the topic, its angle and the audience filled in. Making and editing decks is free to start.' },
      { q: 'How current should a technology topic be?', a: 'Current enough that your examples are recognisable, but built on ideas that will still hold next year. Check dates and version numbers on the day you present.' },
    ],
  },
  {
    slug: 'presentation-topics-in-hindi',
    lang: 'hi',
    title: 'Presentation Topics in Hindi: 30 हिंदी PPT टॉपिक',
    seoTitle: 'Presentation Topics in Hindi: 30 PPT Ideas',
    description: 'Presentation topics in Hindi: 30 PPT topic ideas for school and college, written in Hindi with an angle for each. Make the PPT in Hindi in one click.',
    blurb: '30 हिंदी PPT टॉपिक: स्कूल, कॉलेज और समाज के लिए।',
    intro: 'ये 30 प्रेज़ेंटेशन टॉपिक हिंदी में हैं, हर एक के साथ बताया गया है कि उस पर PPT कैसे बनाएं। किसी भी टॉपिक के नीचे “Make this PPT” दबाइए: एडिटर खुलेगा और पूरी PPT हिंदी में लिखी जाएगी। फिर अपने उदाहरण और स्रोत जोड़ें। (Presentation topics in Hindi for school and college, each with an angle and a one-click way to make the PPT in Hindi.)',
    groups: [
      {
        id: 'school', heading: 'स्कूल के विद्यार्थियों के लिए हिंदी PPT टॉपिक', intro: 'कक्षा 6 से 10 के लिए आसान और जाने-पहचाने विषय।', ctx: { audience: 'school', level: 'कक्षा 6 से 10', language: 'Hindi' },
        ideas: [
          t('हमारे जीवन में पानी का महत्व', 'पानी कहाँ से आता है, हम उसका उपयोग कैसे करते हैं और उसे बचाने के आसान तरीके क्या हैं।', 'informative'),
          t('पेड़ लगाओ, जीवन बचाओ', 'पेड़ हवा, पानी और पशु-पक्षियों के लिए क्या करते हैं और हम अपने आसपास कैसे पेड़ लगा सकते हैं।', 'persuasive'),
          t('मोबाइल फ़ोन: वरदान या अभिशाप?', 'मोबाइल के फायदे और नुकसान दोनों रखिए और अंत में संतुलित उपयोग के नियम बताइए।', 'debate'),
          t('मेरे जीवन के आदर्श व्यक्ति', 'एक प्रेरणादायक व्यक्ति की छोटी कहानी और वह एक सीख जो आप उनसे लेते हैं।', 'story'),
          t('स्वच्छता: हमारी ज़िम्मेदारी', 'घर, स्कूल और मोहल्ले में सफ़ाई के आसान उपाय और हर बच्चा क्या कर सकता है।', 'persuasive'),
          t('सौर ऊर्जा: सूरज से बिजली', 'सूरज की रोशनी बिजली कैसे बनती है और यह हमारे आसपास कहाँ काम आती है।', 'informative'),
          t('विद्यार्थी जीवन में अनुशासन का महत्व', 'अनुशासन से पढ़ाई, समय और स्वास्थ्य पर क्या असर पड़ता है, उदाहरण के साथ।', 'persuasive'),
          t('भारतीय त्योहार और उनके संदेश', 'कुछ प्रमुख त्योहार, उनकी कहानियाँ और वे हमें एकता और खुशी के बारे में क्या सिखाते हैं।', 'informative'),
          t('योग और स्वस्थ जीवन', 'कुछ आसान आसन, उनके लाभ और रोज़ अभ्यास शुरू करने का सही तरीका।', 'how-to'),
          t('समय का सही उपयोग कैसे करें', 'दैनिक समय-सारणी बनाने के चरण और ध्यान भटकाने वाली चीज़ों से बचने के उपाय।', 'how-to'),
        ],
      },
      {
        id: 'society', heading: 'समाज और संस्कृति पर हिंदी PPT टॉपिक', intro: 'कॉलेज, भाषण और समूह चर्चा के लिए।', ctx: { audience: 'college', language: 'Hindi' },
        ideas: [
          t('डिजिटल इंडिया: बदलता भारत', 'डिजिटल भुगतान, ऑनलाइन सेवाओं और तकनीक से आम लोगों के जीवन में आए बदलाव।', 'informative'),
          t('महिला सशक्तिकरण', 'शिक्षा, रोज़गार और समान अवसरों के ज़रिए महिलाओं की भागीदारी कैसे बढ़ सकती है।', 'persuasive'),
          t('बाल श्रम की समस्या और समाधान', 'इसके कारण, बच्चों पर प्रभाव और शिक्षा व जागरूकता से मिलने वाले समाधान।', 'research'),
          t('भ्रष्टाचार: कारण और रोकथाम', 'भ्रष्टाचार क्यों होता है और पारदर्शिता व जागरूकता से उसे कैसे घटाया जा सकता है।', 'research'),
          t('ऑनलाइन खरीदारी के फायदे और नुकसान', 'सुविधा, कीमत और सुरक्षा की तुलना करें और सुरक्षित खरीदारी के सुझाव दें।', 'comparison'),
          t('विविधता में एकता', 'भाषाओं, परंपराओं और खान-पान की विविधता और वह कैसे हमें जोड़ती है।', 'informative'),
          t('सड़क सुरक्षा के नियम', 'हेलमेट, सीट बेल्ट और यातायात संकेतों का महत्व और हर नागरिक की भूमिका।', 'how-to'),
          t('किसानों की समस्याएँ और आधुनिक खेती', 'किसानों की मुख्य चुनौतियाँ और नई तकनीक व तरीके जो उनकी मदद कर सकते हैं।', 'case-study'),
          t('बेरोज़गारी: कारण और उपाय', 'कारणों की पड़ताल करें और कौशल विकास व स्वरोज़गार जैसे उपाय सुझाएँ।', 'research'),
          t('स्वयंसेवा का महत्व', 'समाज और खुद स्वयंसेवक को इससे क्या मिलता है और शुरुआत कैसे करें।', 'persuasive'),
        ],
      },
      {
        id: 'science-tech', heading: 'विज्ञान, तकनीक और पर्यावरण पर हिंदी PPT टॉपिक', intro: 'आज के विषय जिन पर बोलना और समझाना आसान है।', ctx: { audience: 'college', language: 'Hindi' },
        ideas: [
          t('कृत्रिम बुद्धिमत्ता (AI) क्या है?', 'AI को सरल शब्दों में समझाएँ, रोज़मर्रा के उदाहरण दें और उसकी सीमाएँ भी बताएँ।', 'informative'),
          t('जलवायु परिवर्तन: कारण और प्रभाव', 'तापमान, मौसम और जीवन पर असर और हम क्या कर सकते हैं।', 'informative'),
          t('इंटरनेट सुरक्षा: ज़रूरी सावधानियाँ', 'मज़बूत पासवर्ड, फ़िशिंग से बचाव और बच्चों व परिवार के लिए सुरक्षित आदतें।', 'how-to'),
          t('प्लास्टिक प्रदूषण और उसका समाधान', 'प्लास्टिक कहाँ से आता है, कहाँ जाता है और उसे घटाने के व्यावहारिक तरीके।', 'informative'),
          t('इलेक्ट्रिक वाहन: भविष्य की सवारी', 'ये वाहन कैसे चलते हैं, इनके फायदे क्या हैं और चार्जिंग की चुनौतियाँ क्या हैं।', 'informative'),
          t('अंतरिक्ष अनुसंधान में भारत की कहानी', 'भारत के अंतरिक्ष कार्यक्रम की शुरुआत से आज तक की प्रेरक कहानी।', 'story'),
          t('सोशल मीडिया के लाभ और हानियाँ', 'जुड़ाव और जानकारी के फायदे और समय व मन पर पड़ने वाले असर, दोनों की चर्चा।', 'debate'),
          t('जल संरक्षण के आसान तरीके', 'घर, खेत और स्कूल में पानी बचाने के सरल और असरदार उपाय।', 'how-to'),
          t('ऑनलाइन पढ़ाई: चुनौतियाँ और अवसर', 'ऑनलाइन और कक्षा की पढ़ाई की तुलना और दोनों को साथ चलाने का तरीका।', 'comparison'),
          t('नवीकरणीय ऊर्जा का भविष्य', 'सौर, पवन और जल ऊर्जा की तुलना और वे कहाँ सबसे उपयोगी हैं।', 'informative'),
        ],
      },
    ],
    tips: {
      title: 'हिंदी में अच्छी PPT के लिए सुझाव',
      points: [
        'एक स्लाइड पर एक ही बात रखिए और वाक्य छोटे रखिए।',
        'हर स्लाइड पर तीन से पाँच बिंदु काफ़ी हैं; बाकी बोलकर समझाइए।',
        'फ़ॉन्ट बड़ा रखिए ताकि आख़िरी पंक्ति तक सबको दिखे।',
        'जहाँ संभव हो, स्थानीय उदाहरण दीजिए: बात दिल तक पहुँचती है।',
        'अंत में सारांश और स्रोतों की स्लाइड ज़रूर रखिए।',
      ],
    },
    faqs: [
      { q: 'हिंदी में PPT के लिए अच्छे टॉपिक कौन से हैं?', a: 'जिन विषयों के बारे में आप आसानी से बोल सकें और जिनके स्रोत आसानी से मिलें, जैसे जल संरक्षण, डिजिटल इंडिया, योग और स्वस्थ जीवन या कृत्रिम बुद्धिमत्ता। इस पेज पर स्कूल, समाज और तकनीक के 30 टॉपिक हैं।' },
      { q: 'क्या एक क्लिक में हिंदी में PPT बन सकती है?', a: 'हाँ। किसी भी टॉपिक के नीचे “Make this PPT” दबाइए। एडिटर टॉपिक और उसके कोण के साथ खुलता है और AI पूरी PPT हिंदी में लिखता है। PPT बनाना और एडिट करना फ्री प्लान पर फ्री है।' },
      { q: 'हिंदी PPT में कितनी स्लाइड होनी चाहिए?', a: 'पाँच मिनट के लिए पाँच से आठ स्लाइड काफ़ी हैं: शीर्षक, मुख्य प्रश्न, तीन-चार मुख्य बिंदु, सारांश और स्रोत।' },
      { q: 'क्या मैं अपना टॉपिक भी चुन सकता हूँ?', a: 'हाँ। अपने विषय के टॉपिक पाने के लिए फ्री प्रेज़ेंटेशन टॉपिक जेनरेटर का उपयोग कीजिए, या सीधे होम पेज पर अपना टॉपिक लिखकर PPT बनाइए।' },
    ],
  },
]

export const topicListBySlug = (slug: string) => TOPIC_LISTS.find((l) => l.slug === slug)
export const topicCount = (l: TopicList) => l.groups.reduce((n, g) => n + g.ideas.length, 0)
