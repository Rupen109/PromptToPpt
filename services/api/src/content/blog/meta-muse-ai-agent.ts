import type { BlogArticle } from './index.ts'

/**
 * "Meta Muse" (owner's request, 2026-12-24: "write blog and trending on Muse, the AI agent by Meta: its best features, how to create X in Muse, proper info; check what is
 * trending"). Searches it answers: "meta muse", "muse ai agent", "how to use meta muse", "muse spaces", "muse india". Every statement about Meta's product was read on Meta's
 * OWN pages on 24 December 2026 (no outside link is allowed in an article, so they are named, not linked):
 *  - about.fb.com: "Introducing Muse" (8 September 2026), "Design the Muse App, Just for You" (Spaces, 6 November), "Muse Is Rolling Out to More People Around the World: Muse
 *    Does the Work. You Stay in Control" (23 November), "Muse Is Now Available in India" and "Muse is Now in India and Connects People with the Brands they Love" (15 December),
 *    "Tell Your Story With New Muse Image and Video Features" (16 December), "Muse Network" (21 December), "Meta's 2026 Highlights" (18 December);
 *  - ai.meta.com/muse (app on mobile and desktop, or in WhatsApp; Secure VM; goals; connectors) and muse.ai/blog/how-we-designed-muse (8 September: documents, PDFs, web pages,
 *    trackers, study guides, dashboards; Goals tab; activity log; approval cards).
 * Meta's Help Center pages did not render their text for us, so no step is taken from them. LEFT OUT: prices (Meta's posts say "free for most of what people need, with
 * subscription plans"; we print no figures), Muse on smart glasses (only third-party sites said it), anything about slides or PowerPoint from Muse (no Meta page we read says it).
 * The example requests in "Requests to try" are ours and are labelled as such. "The world's first personal AI agent" is Meta's own claim and is attributed.
 */
const article: BlogArticle = {
  slug: 'meta-muse-ai-agent',
  title: 'Meta Muse: What the AI Agent Does and How to Create Spaces, Trackers, Videos and Plans With It',
  summary: 'Meta Muse is a personal AI agent that does tasks for you, now in India. What it is, how to start, how to create spaces, study guides, trackers, videos and plans with friends, how its approvals work, and how to turn its work into a presentation.',
  seoTitle: 'Meta Muse AI Agent: How to Use It in India',
  seoDescription: 'Meta Muse explained: what the AI agent does, how to use it in India, how to create spaces, trackers, study guides and videos, Muse Network and its controls.',
  tags: ['ai', 'tools', 'meta'],
  coverUrl: '/blog-media/meta-muse-ai-agent/cover.jpg',
  coverAlt: 'A request to plan a three-day Goa trip, an arrow, and a phone showing a trip planner space with flights, hotel and a day-by-day itinerary',
  featured: false,
  sortOrder: 19,
  plannedFor: '2026-12-24',
  authorName: 'Rupen Bhimani',
  body: `**Muse** is Meta's personal AI agent. Unlike a chatbot that only answers questions, Muse is built to carry out tasks for you: booking, ordering, planning, tracking and making things, while it asks for your approval before anything sensitive. Meta launched it on 8 September 2026, calling it "the world's first personal AI agent built for everyone", and brought it to India on 15 December 2026.

This guide explains what Muse is, how to start using it in India, and how to create the things it is best at: spaces, trackers, study guides, goal plans, short videos and plans with friends. Everything about Muse below was read on Meta's own pages (its newsroom, the Muse product page and the Muse design blog) on 24 December 2026. Muse is changing every few weeks, so check the app for what is available to you.

## What is Meta Muse?

Muse is an AI agent: you give it a task or a goal, and it works on it on your behalf. Meta's launch post puts it simply: "It doesn't just answer questions, it actually does the work." It turns long-term goals into action plans and keeps working on them over time.

Three things make it different from a chat assistant:

- **It has its own computer.** Muse runs on **Muse Secure VM**, which Meta describes as a dedicated computer in the cloud with its own browser and file system. Muse can open websites, fill in forms and even write the small tools a task needs, and you can watch it work and take over at any point.
- **It connects to your apps.** You can connect email, calendar, Instagram and other services, so Muse can act with real information.
- **It keeps going.** Muse works on a schedule and in response to new events, and notifies you only when something is new or needs your input.

Muse is powered by **Muse Spark**, a model in Meta's Muse family. Meta says Muse is "free for most of what people need, with subscription plans for people who want to do more".

## Is Muse available in India?

Yes. Meta announced on 15 December 2026 that Muse is available in India. According to Meta's India announcement:

- it is for people **aged 18 and over**
- it works on **iPhone (iOS)**, and you can also **sign up and chat with Muse inside WhatsApp** without downloading another app
- **Android is coming soon**

Muse in India launched with connectors to nearly 20 brands people use every day, including **Zomato, Swiggy (with Instamart and Dineout), Blinkit, BigBasket, MakeMyTrip, ixigo, Paytm Travel, BookMyShow, District, Urban Company, Uber Parcel, Practo, cult.fit, Ultrahuman and Orange Health Labs**, plus Aditya Birla Lifestyle Brands and Woohoo gift cards. Meta says Shop by Razorpay is coming soon.

## How to get started with Muse

1. **Open Muse.** Download the Muse app, or start chatting with Muse in WhatsApp. On the Muse product page, Meta says you can chat with your agent in the app on mobile or desktop, or in WhatsApp, by message or by voice.
2. **Sign in with your Meta account.** Meta says Facebook, Instagram and Threads are connected automatically if they are in the same Accounts Center.
3. **Connect the apps you want it to use.** Meta's India post says you can simply mention a brand in your conversation, or check the full list of connectors in the app settings.
4. **Set how often it checks with you.** In Settings you can choose when Muse asks for approval. Purchases always need your approval.
5. **Give it a first task.** Start with something small and low-risk, like a shopping list or a trip plan, and watch how it works.

## How to create things in Muse: the best features

### 1. Create a space (your own mini app)

A **space** is the feature most people talk about. Meta describes it as "a custom experience you create inside Muse by describing your idea". You describe what you want, and Muse builds it.

**How to create a space:**

1. Tell Muse what you want, in plain words, for example a trip planner or a wedding planner.
2. Muse builds it. Your first idea is just the starting point.
3. Keep adjusting it by talking to Muse: add what is missing, try a new look, or change how it works.
4. Place it where you want: in your sidebar or main tabs, hidden for now, or scheduled to appear at certain times (Meta's example is a weekly planner during the week and weekend plans on Saturday).
5. Connect the apps it needs, and the space keeps itself up to date in the background. You can tick things off, add notes and make edits right inside it.

**Spaces Meta lists as examples:**

| Space | What it holds |
|---|---|
| Trip planner | Flights, hotel, reservations and a day-by-day itinerary |
| Wedding planner | RSVP list, vendor invoices and to-dos |
| School dashboard | Events for your children, found in school emails |
| Shopping hub | Wishlists from your Instagram saves |
| Client hub | Projects, deadlines and invoices for freelance work |
| Order tracker | New orders and customer messages for a small business |
| Podcast studio | Episode ideas, research and scripts in one place |
| Music tracker | New releases and upcoming shows from artists you love |

Spaces are also becoming **shareable**: Meta's Muse Network post of 21 December 2026 says spaces can be private or public and shared with anyone, so a family can run one shopping list or friends can track concerts together.

### 2. Create a tracker, study guide or dashboard

Meta's design post says Muse can produce "documents, PDFs, web pages, and more", and gives three examples: a tracker for your spending, an interactive study guide, and a dashboard to find patterns in your sleep. These are interactive outputs sent in the chat that can also live outside it.

This is useful for students and working people alike: a study guide for an exam chapter, a budget tracker for the month, or a dashboard for a project's tasks.

### 3. Create a plan for a goal

Give Muse a goal, like getting fit before a wedding or saving for a trip, and it builds an action plan, tracks your progress and takes tasks off your plate along the way. The **Goals** tab is where Muse keeps track of your goals.

### 4. Create a short video or an image

Meta announced on 16 December 2026 its newer Muse image and video models. **Muse Video 2** makes clips up to 30 seconds long with audio that matches what is on screen, can join clips for several scenes into one story, and can follow an image or video you give it as a reference. Meta suggests the **Ideas** tab for presets to try. The image model makes portraits, products, posters, places and illustrations.

Meta's example request shows how to direct it: "Make the lighting warmer here, then switch to a wide shot of the room." Meta says its outputs carry **Content Seal**, its invisible watermark, and that you can share them to chats and feeds across Meta's apps.

### 5. Get everyday tasks done (ordering, booking, travel)

In India, Muse can work with the connected brands: suggest a dinner party menu before it sends the invites, order groceries, book a table or a movie, plan travel, or find an outfit on sale. Before it completes a purchase or booking, it shows you what it is about to do and waits for your approval. Meta says the agent never sees your passwords or payment details.

### 6. Make plans with friends: Muse Network

Announced on 21 December 2026, **Muse Network** lets your Muse work with the Muses of people you trust. They can compare plans, pass on updates and handle follow-ups, for example school pickups, a birthday dinner, a group trip, or a team's content calendar.

To start, open the **Network** tab in the Muse app's side menu, or ask your Muse to send an invite. Meta says connected Muses talk over an encrypted channel, you can follow their full conversation on the connection page as it happens, and by default your Muse checks with you before sharing anything beyond what you allowed. Meta says Muse Network will also be available in WhatsApp.

## Requests to try in Muse

These are our own examples, written the way Meta describes using Muse: plain words, one clear outcome.

- "Build me a trip planner for 3 days in Goa in February, with flights, a hotel near the beach and a day-by-day plan."
- "Make an interactive study guide for Class 12 physics, chapter 3, with a short quiz at the end."
- "Create a monthly spending tracker from the receipts in my email."
- "Make a wedding planner space with the guest list, vendor payments and a to-do list."
- "Order the groceries on this list and show me the cart before you pay."
- "Make a 20-second video of a sunrise over a tea garden, then switch to a close-up of a cup of chai."

## How Muse keeps you in control

An agent that acts for you needs clear limits. Meta's pages describe these controls:

- **Approval before sensitive actions.** Muse asks before things like sending an email or making a purchase, and shows exactly what it is about to do. Purchases need your approval every time.
- **A second checker.** A separate security agent checks Muse's actions against the permissions you gave.
- **A full record.** Muse keeps a log of everything it has done, plans to do, and every permission you approved. Tap your Muse avatar to see it.
- **Memory you can edit.** You can see and edit what it remembers, tell it to forget a topic or a person, or reset Muse to delete all your Muse data.
- **Passwords stay hidden.** Muse can complete an approved action without the AI model seeing your password, and it ignores one-time codes and password-reset links in your email.
- **Your data and ads.** Meta says your Muse conversations and data are not shared with its advertising systems, and you can switch training on your interactions on or off in Settings.

## Can Muse make a presentation?

Meta's Muse pages we read describe documents, PDFs, web pages, trackers, study guides, dashboards, spaces, images and videos. They do not mention slides, presentations or PowerPoint files. So if you need a deck for class, a client or a review meeting, use Muse for what it is great at, such as research, planning and organising, and then turn that material into slides.

A simple way to do it:

1. **Ask Muse for the material**, for example a study guide, a trip itinerary or a project summary, and save it as a document or PDF.
2. **Make the deck in SlidesDone.** Attach the PDF or paste the text into the [AI PPT maker](/ai-ppt-maker), or use the free [notes to PPT](/free-tools/notes-to-ppt) and [PDF to PPT](/free-tools/pdf-to-ppt) tools. SlidesDone builds a designed, editable deck with a template that suits the topic.
3. **Change any slide by asking.** With Edit with AI you select a slide and type what you want, such as "shorten this", "turn these numbers into a chart" or "add a thank you slide". It is on every plan, the free one included.

Our guide on [how to write a presentation prompt](/blog/prompt-to-ppt-how-to-write-a-presentation-prompt) shows how to brief any AI tool so the first draft is close to what you need.

## Frequently asked questions

### What does Meta Muse do?

Muse is Meta's personal AI agent. It carries out tasks for you, such as booking, ordering, planning and tracking, on its own secure cloud computer, and asks for your approval before sensitive actions.

### Is Muse free?

Meta says Muse is "free for most of what people need, with subscription plans for people who want to do more". Check the app for the plans in your country.

### How do I use Muse in India?

Muse is available in India for people aged 18 and over on iPhone, and you can also sign up and chat with it in WhatsApp. Meta says Android is coming soon.

### What is a Muse space?

A space is a custom mini app you create inside Muse by describing your idea, such as a trip planner, a school dashboard or a shopping hub. Muse builds it, keeps it up to date from your connected apps, and you can keep changing it by asking. Meta says spaces are becoming shareable, private or public.

### What is Muse Network?

Muse Network, announced on 21 December 2026, connects your Muse with the Muses of people you trust so they can coordinate plans together, over an encrypted channel you can watch.

### Is Muse safe to use?

Meta describes several controls: approval before sensitive actions and every purchase, a separate security checker, a full activity log, editable memory, and passwords the AI model does not see. As with any agent, connect only the apps you need and review each approval card before you accept it.

### Can Muse make PowerPoint slides?

The Meta pages we read do not mention slides or PowerPoint. Muse can make documents and PDFs, which you can turn into a designed deck in an AI presentation maker such as [SlidesDone](/signup?from=blog-meta-muse-ai-agent).

## The short version

Muse is Meta's AI agent that does tasks for you, and it is now in India on iPhone and WhatsApp. Its best features are spaces you create by describing them, trackers and study guides, goal plans, short videos, everyday ordering and booking with approval, and Muse Network for plans with friends. When the work needs to become a presentation, take the material to SlidesDone and [make your deck](/signup?from=blog-meta-muse-ai-agent). If you also use Google's tools, our guide to [Gemini Notebook](/blog/gemini-notebook) covers the same route from sources to slides.`,
}

export default article
