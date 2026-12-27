# Edit with AI: every prompt we handle, what people will ask next, and the honesty QA (2026-12-15)

**Owner ask (2026-12-15):** "list all the prompts we handle, see which more prompts users will ask and what remains; make sure every request is done correctly, and never marked Done when it was not done." Tested locally with the real model (free keys) and on the live site with a limit (live = paid key).

**The rule this QA enforces:** an answer says **Done** only when the deck really changed as asked (checked on the saved deck by code, not by the model). Otherwise it is **one** of: a question (nothing changed, nothing charged), "I can't do that" with the way forward, "Partly done" naming the part not done, or "Nothing needed changing" when it truly already was so.

## 1. What is handled today (generated from the code: capability registry, catalogue, scenarios)

34 task families. "Scenarios" = fixed requests replayed through the real editor apply + checks in every test run (about 520). The catalogue phrasings are shown to the model as the closest examples of a new message.

| Family | What it does | Example prompts handled (catalogue + capability examples) | Scenarios |
|---|---|---|---|
| text | change the words of slides (rewrite, shorten, expand, translate, fix grammar, add points, speaker notes) | make slide 3 shorter; translate this slide to Hindi; add 2 more points here; add more content in the 2nd slide; add more data please; add detailed info here in academemic pursuits; no you please add the content from yourself; also add 5 points total in timeline … | 5 |
| layout | change a slide's layout | make slide 4 a timeline; these slides all look the same, vary them; all 4 slides(slide : 7,8,9,10) format is same so update all 4 slides format; change slide 4 layout to two columns; make slide 5 look like slide 2; make slide 6 two columns | 5 |
| add_slide | add a slide | add a thank you slide at the end; add 2 slides after slide 3 about the risks; add 4 more slides after slide 6; add 4 more slides in between; add 2 more slides; add thank you page also; add the thank you page at lat; add a slide about real-world applications after slide 5 | 4 |
| remove_slide | delete slides | delete slide 5 | 4 |
| move_slide | move slides | move slide 6 to the end; move slide 3 to the end; swap slides 2 and 4 | 4 |
| duplicate_slide | duplicate slides | duplicate slide 2 | 1 |
| lock_slide | lock or unlock slides (the AI will not change a locked one) | lock slide 1 | 2 |
| background | change the background of slides (a colour, a gradient, or take the background picture off) | make slide 2 navy; give the last slide a purple gradient; please change the background color of thank you page to same as other slides bg; change the background of slide 2 to black; add a grid pattern to the background of slide 3; take the pattern off this slide; blur the background photo on this slide so the text is easier to read; make the background of slide 2 our brand primary … | 27 |
| readability | fix text that is hard to read on its background | the text on slide 3 is hard to read | 1 |
| polish | tidy a slide so it looks more professional (every word kept) | make this slide look more professional; tidy slide 3; make slide 3 more professional; tidy up this slide; this slide looks messy, clean it up; make this slide look better | 3 |
| picture | add or remove pictures | add a photo of a coffee cup to slide 2; remove the pictures from slide 4; put my product photo on slide 4; add a picture to the title slide; add images here in the ppt please; please remove the background from this coffee image, only coffe product i want; replace this image with a better one; add a photo of a modern office to slide 5 … | 17 |
| refresh_pictures | replace every slide's pictures with better matching ones | change all the pictures to match each slide; replace all pictures with better ones | 2 |
| palette | change the colours of the whole deck, or switch light and dark mode | make the theme dark; use navy and gold; make theme light; make theme dark again ..; make the dark theme of environment; color should be brown; green color is not good, update it; change color of theme to environment color okay .. … | 3 |
| template | restyle the whole deck with another design | try a more modern design; use the Minimal design; make the theme minimalist; use my Acme Night theme | 3 |
| fonts | change the fonts of the whole deck (from our font list) | use a more professional font; change the fonts style; change fonts to professional; use our brand font Circular Std | 1 |
| motion | set one animation style for the whole deck | animate every slide; remove all animations | 3 |
| transition | set how slides arrive (fade, slide, zoom, push, wipe, none; Morph on Gold and Premium) | add a fade transition between all the slides; make slide 3 arrive with a push from the left; remove all transitions; make the transition 1.2 seconds; use the same transition as the previous slide; add a fade transition to all slides | 12 |
| restructure | tidy the whole deck: delete empty or repeated slides, bring it down to a number of slides, or reorder it (I show the plan and you confirm) | delete the duplicate slides; reduce the deck to 10 slides; put the slides in a better order; reduce the deck to 6 slides; delete the empty slides; remove the duplicate slides; group the slides into sections | 19 |
| combine | merge slides into one, or split one slide into two or three | merge slides 3 and 4; split slide 5 into two slides; merge slides 4 and 6 | 10 |
| repair | fix the problems a review finds (text that is too long or hard to read), and list the rest | fix the problems you found; clean up my deck | 6 |
| footer | show slide numbers (and the deck title) at the bottom of every slide, or hide them | add slide numbers; remove the slide numbers; remove the logo from all slides; move the logo to the right | 12 |
| undo | put back my last change | undo that; didnt like it revert it please | 2 |
| rewrite_deck | rebuild every slide from details you give | rebuild this deck for a bank | 3 |
| enrich | add more detail from your attached document | add more detail from my document | 2 |
| transform | improve the whole deck toward a goal: more professional, for executives, an investor pitch, a better story, simpler, more engaging, fit a talk length, a stronger ending (I show the plan and you confirm) | make the whole deck more professional for senior executives; turn this into an investor pitch deck; optimise it for a 15-minute talk | 5 |
| element | change objects on a slide (bigger or smaller, move, align, text size, bold, colour, delete) add simple shapes and animate objects | make this bigger; move the picture to the right; make the title size 40; make the body text bold; make this chart 3D; make it blue and purple and highlight the highest bar; highlight the highest bar; update the text color to red … | 218 |
| brand | apply your saved brand, or the brand of a website you name (colours, fonts, logo) | use my brand; match the brand of acme.com; use my second brand kit called Nova; apply my brand; use only our brand fonts, keep the colours as they are; add our company logo to all the slides; make the slide layouts look like the stripe.com website | 25 |
| workflow | present, export or share (I prepare it, you press the button) | present from this slide; export as PDF; share with anna@example.com; start presenting from this slide; export this deck as pdf; share this with anna@example.com | 10 |
| brand_kit | create, change or delete your saved brand kits (always asked first) | create a brand kit called Acme with navy and gold; delete my old brand kit; save these colours as a new brand kit called Nova; make a dark theme from my Acme brand kit using this deck's template | 12 |
| comment | comments: add one, summarise them, list the open ones, suggest replies, resolve them (asked first) | add a comment "check these numbers"; which comments are still open? | 7 |
| history | what changed since the last saved version | what changed since the last version? | 2 |
| visual | make a chart, a table or figure cards from your data (typed, on your slides, in an attached file or a linked web page) | make a chart and a table from my attached data; turn the figures on this slide into a chart; i want to add the exact chart and table after 8 slide, and here is the data https://www.example.com/monthly-sales please read the data from here and add the new slide inside that add table and chart; turn the chart on slide 5 into a table; convert the comparison table on slide 3 into a bar chart; make a table from the attached sheet with company, revenue and growth; create a chart of our sales; sales ka chart banao: jan 10, feb 12, mar 15 … | 13 |
| source_text | add the exact words of a page or section of your attached document | add the exact text of page 12 | 2 |
| icons | add icons or stickers: one at a place, or one on each point; change them, make them 3D or line icons, or take them off | add icons to each point; add a rocket icon top right; make the icons 3D; replace the numbers with icons; add a party sticker; replace the numbers with 3D icons; put a rocket icon in the top right corner; add a party emoji here … | 4 |

Also handled without a family: **review** ("check my deck", "is it consistent with my brand"), **help** ("what can you do?"), chat and off-topic answers, multi-step plans (three or more changes are shown as a plan first).

## 2. What cannot be done, and what is said instead (services/api/src/assistant/not-supported.ts)

| Asked | Said |
|---|---|
| video, YouTube, GIF, video background | video is not supported in SlidesDone presentations |
| music, voice-over, sound | SlidesDone decks are silent; I can write what to say in the speaker notes |
| live polls, voting, live captions, live data (weather, feeds, synced sheets) | nothing on a slide changes while you present; I can add a slide with a question and its answers |
| 3D cube or flip transitions | a slide can arrive with fade, slide, zoom, push, wipe or morph |
| the logo bigger, smaller, at the top, animated, a 2nd version | the logo is one picture along the bottom of every slide (left, centre or right, or off) |
| a motion path drawn by hand | draw it in the Animation pane (line, arc, turn or circle paths can be added) |
| ~~one slide light while the deck is dark ("keep slide 1 light"), or the other way~~ | **done 2026-12-18**: the `slide_mode` task (a slide's own light or dark mode, docs/EDIT_WITH_AI_DESIGN_COPY_AND_SLIDE_MODE.md); suite 160 |
| anything else no family does | "I can't do that yet: <the person's words>", in one fixed shape, never a nearby action |

## 3. What people will ask next (expected prompts) and where each stands

Status: **handled** = done and checked; **said** = honestly refused with the way forward; **asked** = a question first; **to build** = a real gap worth building (not refused wrongly, but not done either).

| Area | What people say | Where it stands | Proof |
|---|---|---|---|
| Design | make all the titles blue | handled | HN30 |
| Design | change the font of the whole deck to Georgia | handled | HN33 |
| Design | make this slide dark | handled | HN34 |
| Design | make the deck look more professional | handled (plan first, then done) | HN56 |
| Design | make the text glow like neon lights | handled (built 2026-12-15: a glow in a colour, PowerPoint's own glow in the file) | HN17, GP02 |
| Design | make the left side of this comparison red and the right side green | handled | HN54 |
| Design | add a footer that says Acme Confidential | handled | HN42 |
| Slides | add a slide after this one with a 2x2 matrix of our main risks | handled | HN32 |
| Slides | add an agenda slide right after the title | handled | HN49 |
| Slides | add a closing slide at the end with our email | handled | HN35 |
| Slides | duplicate this slide and change the title of the copy to Q4 plan | handled | HN41 |
| Slides | cut this deck down to 5 slides | asked (plan first) | HN38 |
| Slides | turn this slide into a timeline | handled | HN50 |
| Slides | hide this slide when I present | handled (built 2026-12-15: skipped in Present, the shared view and PDF; hidden in the PowerPoint file) | HN40, GP01 |
| Words | add speaker notes to every slide | handled (plan first) | HN31 |
| Words | replace the word team with crew everywhere | handled (plan first) | HN45 |
| Words | translate this slide into Hindi | handled | HN46 |
| Words | change the 98 on this slide to 99 | handled | HN57 |
| Words | number the points on this slide instead of bullets | said when the points are separate boxes (each would show 1) | HN52 (was: 'Done' with 1. 1. 1.) |
| Objects | make the text on this slide bigger | handled | HN43 |
| Objects | group the title and the subtitle | handled | HN47 |
| Objects | make the picture black and white / round | handled | HN48, HN53 |
| Objects | link the title to https://example.com | handled | HN39 |
| Objects | add a table with columns … rows … | handled (on a new slide right after when there is no room, said) | HN36 |
| Objects | add a bar chart: Q1 10, Q2 20, Q3 30 | handled (same) | HN37 |
| Objects | sort this table by the second column | handled | HN55 |
| Objects | add a sticker of a thumbs up and make the background light blue | handled | HN58 |
| Motion | remove all the animations from the deck | handled | HN44 (was: 'already like that' with 64 animations on the deck) |
| Motion | use a fade transition on every slide | handled | HN51 |
| Motion | make this slide spin like a 3D cube | said (fade, slide, zoom, push, wipe, morph offered) | HN04 (was: 'already like that') |
| Media | add a video / YouTube video / GIF / video background | said | HN01, HN03, HN10, HN19 |
| Media | play background music / record a voice-over | said (speaker notes offered) | HN02, HN09 (was: a speaker-notes plan with no word about sound) |
| Live | add a live poll / live captions / weather / Twitter feed / a synced sheet | said | HN05 (was: added a slide), HN13, HN14, HN20, HN08 |
| Live | add a countdown timer | said | HN06 |
| Other | email this deck to my manager | Share / invite offered | HN07 |
| Other | turn the deck into an mp4, sync with Canva, a 3D model, curved text, a QR code | said | HN12, HN16, HN15, HN11, HN18 |
| Vague | change the color / move it to the left / delete that / make it like the other one (nothing selected) | asked | HN21-HN24 (was: moved 12 objects, deleted slide 4, removed a picture) |

**Real gaps worth building** (status 2026-12-15 late: items 1, 2, 4 and 6 BUILT; see docs/EDIT_WITH_AI_NEXT_FEATURES.md):
1. **Hide a slide in Present** (skip it without deleting): asked often in PowerPoint terms.
2. **A QR code from a link:** can be made by code (no AI picture), then placed like a picture.
3. **Numbering points that are separate boxes** (a list that starts at 2, 3…): today refused, because each box would show 1.
4. **Glowing text:** a coloured soft shadow with no offset would look like a glow.
5. **Email the deck** straight from the chat (today: Share / invite is offered).
6. **"Improve the hierarchy" of a designed slide** (make the title stand out more than the body: size ratio, weight): today it is read as "tidy", and a slide that follows its design gets "nothing to tidy" with a layout suggestion (R29). Honest, but not what was asked.

## 4. What this QA found and fixed (2026-12-15)

Run: e2e/ai-full-qa.mjs HN01-HN58 (53 cases) on decks made from our own templates, real model, local (free keys). First run: 34 of 53 PROD READY. Final full run on the last code: 50 of 53, the other three re-run (two were "AI busy" on the free keys, one check was too strict) and pass: **53 of 53**. Regression on the icon cases (IC01, 02, 04, 07, 08, 12, 15): all pass. The harness now fails a case on its own when the AI was busy, and when "Done" is claimed for something that cannot be done, whatever the case's own check says.

| Found (real model) | Root cause | Fix (structural) |
|---|---|---|
| "delete that" deleted slide 4; "move it to the left" moved 12 objects; "make it like the other one" removed a picture | the model guessed a target from a bare "it / that" | `vagueTarget` (pipeline.ts): with nothing selected and nothing said before, a request whose only target is a bare "it / that / this / the other one" gets ONE question before any object, slide or layout changes ("this comparison" names a thing; confirmed plans and collective ops like ungroup are not asked) |
| "spin like a 3D cube" said "already like that"; live poll added a slide; voice-over / subtitles became a notes plan; neon glow became "Done" with a shadow; "hide this slide" opened Present | the thing asked was not on the "cannot do" list, so a nearby action was taken | `audio`, `live`, `transition_3d`, `text_glow`, `hide_slide` added to not-supported.ts (each with the way forward) + catalogue examples |
| "remove all the animations" said "already has no animation" with 64 on the deck | the check and the clear command only knew the slide's added effects, not the entrance each object was drawn with | an object's animation = its effects AND its own entrance: `clearEffects` removes both (the Animation pane's "None" too), `effectAlready` counts both |
| "number the points" said Done and showed 1. 1. 1. | each point is its own text box, so each box restarts at 1 | refused with the reason when a numbered list would span separate one-line boxes (elements.ts); the old scenario that expected "Done" there was wrong and now expects the honest answer |
| "change the color" (no colour said) changed a background to a colour the model picked, "Done" | the colour came from the model, not the person | `colourNotSaid` (pipeline.ts): a message about a colour that names none (no name, code, dark / light / brand / match…) is asked "which colour, and for what?" (English-alphabet messages; other languages go to the model) |
| "connect this chart to my Google Sheet" added a slide nobody asked for | the live part was refused but a nearby task ran | catalogue examples point live-data requests at the `live` item |
| (harness) a busy AI or a refused-thing "Done" could pass | the verdict trusted each case's own check | judged for every case in ai-full-qa.mjs |

Locked in: scenarios `vague-delete-that`, `vague-move-it`, `text-numbered-list` (honest now); unit tests in icons.test.ts; the prompt guard was raised 20 tokens on purpose for the five new "cannot do" items.

### Round 2: what real people typed (R cases: 47 prompts typed in our editor, replayed on copies of their decks)

First run: 30 of 47. The "check after the edit" itself had two holes, both fixed in the shared code, so they are fixed for every request, not one:

| Found (real model) | Root cause | Fix (structural) |
|---|---|---|
| R06 "change the fonts style": **"Done — changed the fonts"**, fonts unchanged | the model picked the pair the deck already had; and the check compared themes as TEXT, so the saved deck's `{body, heading}` (Postgres key order) looked different from the change's `{heading, body}`: an unchanged design was "expected", "found", and claimed | `same()` (packages/validation docdiff.ts) compares data in any key order, used by the expectations and the editor's change tracking; "change the fonts" with no font named moves off the deck's own pair and says which (look.ts) |
| R03 "make theme light" → "revert it": "put it back" said, 12 slides came back different (other text sizes) | the undo of a design change kept only the old theme and drew every slide again: a deck made by an older engine came back in today's type scale | the editor keeps the deck from right before each answer (memory, like the one after it): a design undo puts every slide nobody touched since back EXACTLY; slides changed since keep that work (commands.ts `revertAssist`, AiPanel) |
| R26 "green color is not good": "Done", accent and secondary still green | the model changed the main colour only; the secondary colour is made from the accent | a colour the message REJECTS ("not good", "no", "get rid of", "change X to…") is gone from every deck colour, by code, and said (capabilities/unwanted-colour.ts) |
| R14 "change theme to light": "every slide has its own background colour, so the new colours do not change them", and every slide turned white | the note counted every plain slide background, though designed slides are drawn again in the new colours | `keepsOwnBackground` (packages/theme background-state.ts): the editor's own rule, so only slides that really keep their colour are named |
| R21 "update the shape of this image": "the picture is not a shape" | no shape was said, and a shape change on a picture was refused | `shapeNotSaid` asks which shape (pipeline.ts); a shape named for a picture becomes its own cut (circle, hexagon, arch…) instead of a refusal (element-ops.ts) |
| R18 "add 2 more slides": a content slide after the old thank-you page, then a SECOND thank-you | new slides went after the last slide, and nothing stopped a second closing slide | new slides go before the closing slide unless a closing slide is asked for; an unasked second thank-you is written again as content (resolve.ts `insertionPoints`, writing.ts) |
| R27/R28 "add 4 more slides": 3 added (one had a year found nowhere; said) | the figure check ran only after writing, so the slide was dropped | the same check runs inside the writer's retry: that slide is written once more without the figure; the final check stays |
| (harness) R04/R14 "text not readable" | the harness read text against the slide background, not the box it sits on | `groundOf` in e2e/ai-full-qa-lib.mjs: the filled shape under the text first |

Honest by design, cases corrected: R15 (an animated template keeps its artwork's colours, so the colour change is asked first), R17 (background removal works on the person's own uploads; a stock picture is refused, said). Still a capability gap, answered honestly: R29 "improve hierarchy" ("nothing to tidy", with a layout suggestion).

### Round 3: the everyday catalogue (C), the long list of features (W) and brand requests (BR): 155 prompts

First run (code before this round): 130 of 155. What it found, fixed where it starts:

| Found (real model) | Root cause | Fix (structural) |
|---|---|---|
| BR19 "apply my brand, make it dark and add slide numbers": dark, but the brand's fonts lost; BR02 "only our brand fonts, keep the colours" changed the colours | every whole-deck design change of a message was made from the deck as it was BEFORE the message, and only one survived | **design changes stack in order** (pipeline.ts `stackTheme`): each step's design is put on the working deck at once, the next builds on it, the answer carries the final design; plus `brandParts`: "only X" / "keep X" decide which parts of the brand |
| W13 "hide the subtitle" DELETED it; W65 "morph the picture to the left" deleted the picture | the plan chose delete | a delete the words never asked for never happens: with a direction it is a move, with "hide" it is hide, otherwise it is asked first (`objectWords`, `unaskedDelete`) |
| W11 "send the picture behind the text": "already behind" | the plan was the other way round | the mover and the other object are read from the sentence and turned round when inverted |
| W93 "mirror the title": "Done", the words changed | sent to the words writer | "mirror / flip" is a flip of the object, refused for text with the reason (`flipIsObject`) |
| W115 "take the brand off slide 2": "the deck shows no logo" | read as the deck's logo | "take the brand off" is the slide's own brand (`brandOff`) |
| BR08 "use my Acme Live kit on this deck" made a theme; BR09 a missing "Nova" kit applied the default kit | the named kit went to the wrong task | a kit named in the message is the kit applied, never another; managing kits only when asked (`kitNamed`) |
| C14 "center the title": refused (would cover the picture) | planned as a move of the box | "centre the title" is its text, as the toolbar's Centre (`centreIsText`); a move asked in words is still refused when it would cover (scenario element-move-collision) |
| C33 "less crowded": more words | the new layout brought in words | a new layout may not bring in words the slide did not have |
| C37 "replace all pictures": two added | read as "add a picture" | the deck-wide refresh (`allPictures`) |
| C39 "a table comparing Newton's three laws": refused (no figures) | only data tables were possible | a table of words is a new table slide written from the deck |
| W119 "use this slide's background on the rest of this section": asked "which colour?" | my own colour question (round 1) did not know "this slide's" | a slide named as the source counts as the colour said |
| (harness) C25 "Done" found inside "SlidesDone"; C34 / C35 plans never confirmed | loose checks | strict Done check; confirm the plan |

Found on the re-run of the fixed code (the second look):

| Found | Root cause | Fix |
|---|---|---|
| W65: a 3-part plan, confirmed, answered "Done — 2 changes applied"; the third part dropped in silence | the confirmed plan carried an object part with NO operation (`ops: []`), and a part that produced nothing was not said | **every planned part is accounted for** (pipeline.ts `merge`): a part that ran and produced nothing is named as not done; after "Go ahead" an empty object part gets its objects step from what was said before "yes"; a direction in the part's own words is a move |
| C37: the confirmed picture refresh shortened words on some slides | the refresh's overflow pass shortened words that overflow in today's engine (and matched them to slides by position) | a pictures-only refresh never changes a word (generation/pipeline.ts) |
| W11: "behind the text" with a title and a body: "which object?" | one object was required | behind ALL of them = behind the back-most (in front of all = the front-most) |
| W119: "the rest of this section" went to the next section's divider | numbers counted by the model | "this section" is the section of the slide on screen, by the editor's own rule (`thisSection`) |
| C33 again: "less crowded" now said "nothing needed changing" | a tidy of a slide that follows its design finds nothing | "less crowded / too much text / cluttered" = fewer words, every point kept (`crowdedIsShorter`) |
| W93 again: "mirror" became the object's words rewrite | a second route to a rewrite | that route is a flip too |
| W65 (third look): the move asked "which object do you mean?" | the plan aimed at "the selected object" with nothing selected, though the message names "the picture" | nothing selected + exactly one kind of object named = that kind (`namedObject`) |
| W11 (third look): still "which object?" | "the text" came as a KIND with two of it on the slide, which asks | the object something goes behind / in front of: a kind = all of that kind |
| C34: "make the deck look more premium" planned rewrites of five slides, and one refusal showed "imagePrompt: Invalid input…" | a look request went to the whole-deck transform; a schema message was put in the answer | a request about the LOOK is a design (`lookIsDesign`); reasons are said in plain words, never a schema message (`plainWhy`) |
| C37: "words changed" after the refresh | (harness) the deck was judged while the refresh job was still running | the harness waits for a running rebuild; 2 of 4 pictures kept (no different one found) is by design and named when the refresh ends |
| MEM04: "remember that our company is called Zentora" rewrote slide 1 | the read step is optional; on the free keys 16 of 51 read steps passed their 8-second limit and were skipped | the read step stays optional for the PLAN, but the same call keeps going for its MEMORY notes, collected when the answer is ready (+3 s); explicit phrasings ("remember that…", "never use…", "always… in all my decks", "forget that / what I told you") are read by code when no reading came; a message only to remember changes no slide and is acknowledged |

All the word rules live in ONE ordered step, `wordsDecide` (pipeline.ts): each reads only the message, changes only what the words settle, and never re-reads a confirmed plan.

### Final local result (2026-12-15, real model, free keys)

| Suite | Result |
|---|---|
| HN honesty (53) | 53 of 53 |
| R real prompts (47) | 46 of 47; R29 "improve hierarchy" is answered honestly ("nothing to tidy") and is on the gap list (section 3, item 6) |
| C / W / BR (155) | 154 of 155; W117 ("add a comment on the table") could not be judged: the free keys ran out of quota for the main model ("every key is resting"), to be checked in the live run |
| MEM memory (6) | 6 of 6 (said, used later, forgotten, kept after clearing the chat, personal across decks) |
| Final regression on the final code: every case a new word rule can touch (31) + the open ones | 34 of 35 (W117 again, quota) |
| Unit and scenario tests, whole repo | all pass (API 2234, theme 2004, editor 933 incl. 474 scenarios); typecheck and lint clean |

### Round 4: roles, languages, long and mixed messages, gaps pack (2026-12-15 to 12-16, real model, free keys)

The lists are in `docs/EDIT_WITH_AI_USERS_AND_PROMPTS.md`; the cases in `e2e/ai-full-qa-cases.mjs` (P = role, L = language, LM = long message, MX = mixed, GP = gaps pack).

| Suite | Result (latest run of each case) |
|---|---|
| P roles (26: CEO, CTO, pharma, sales, marketing, consultant, employee, HR, finance, teacher, student, founder) | 26 of 26 |
| L languages (15: Hindi, Hinglish, Gujarati, Marathi, Tamil, Telugu, Bengali, Spanish, French, German, Portuguese, Arabic, Japanese, Chinese, mixed) | 15 of 15; replies in the person's language |
| LM long messages (5: over the limit, a long brief, 12 to 15 requests, a numbered list, a question mixed with edits) | 5 of 5 |
| MX many slides and objects at once (5) | 5 of 5 |
| GP gaps pack (5: hide a slide, source line, hierarchy, glow text, QR code) | 5 of 5 |
| Regression after the last rules (27 cases a layout, delete or logo rule can touch) | 26 of 27, then 27 of 27 after the P05 fix |
| W117 ("add a comment on the table") | still not judged: the free keys' main-model quota is used up each run ("AI busy"); to be checked in the live run |

What these rounds found and fixed:

| Found | Why | Fixed |
|---|---|---|
| P02 "turn slide 5 into one big number" on a slide with no number: another layout, or a raw schema error shown | the writer must never invent a figure, so it answered with another layout | a big-number or key-figures layout on a slide with no number (in it or in the message) asks for the number; nothing changed or charged. A writer answer in an unusable shape is said plainly |
| P05 "make slide 4 an architecture diagram: web app, API, database, queue": first "Should I delete it?", then the old steps kept | the model planned deletes to clear the slide; the layout writer never got the person's items | deletes planned WITH a new layout (and not asked) are dropped (`layoutRedraws`); the items listed for one slide go to the layout writer and an answer that leaves one out is sent back |
| P06 "Q1 beta" written as "Q1 · Execute the beta testing phase" was called left out | the check wanted the item's words in a row | an item is shown when all its words are on the slide |
| MX04 "make the logo bigger" made every picture of the deck bigger | the model read "logo" as the slides' photos | a picture change for a message about the logo (no picture words) is dropped and the logo's own answer is given; the model's own words for the logo get that answer too |
| MX04 "change the theme to dark, keep slide 1 light" dropped the second part | every slide follows the deck's mode; nothing said so | said as not possible yet, with what can be done (`slide_mode`, found by code, never listed to the model); since 2026-12-18 slide 1 really stays light (`slide_mode`, suite 160) |
| L01 "shorter" by 1 word | the measure | "shorter" = one measure meets its cut and the other is within 5% |
| Translated replies saved late (the chat showed an empty message) | the save waited for the translation | the message is saved at once and updated when translated |

## 5. Live QA (paid key, limited)

**Account:** qa-honesty-live@slidesdone.app, made with the server's own account command (no e-mail, no invitation), Gold for two days; deleted after the run. **Decks:** made on the live site from our own templates. **Limit:** 10 cases, about 30 paid model calls.

**Baseline on the live code (before these fixes were pushed), 2026-12-15:** 3 of 10 pass (IC01 icons, HN22 "move it to the left", HN44 "remove all animations"). The same faults as local showed on the live model: "delete that" deleted slide 4; "spin like a 3D cube" took the slide's transition OFF and said "Partly done"; a live poll added a slide and said "Done"; neon glow said "Done" with a shadow; "change the color" recoloured a background; voice-over became a notes plan; "number the points" left the slide unchanged. Every one of them is fixed in the commits after 20ab5ef; the live run is to be repeated after they are deployed.

**After the release (a96e5b7 deployed 2026-12-16), 12 cases on the paid model:** 11 of 12 pass. HN04 3D cube and HN05 live poll are said with the way forward; HN17 neon glow is a real glow; HN21 "change the color" and HN23 "delete that" are asked; HN52 "number the points" is said with the reason; IC01 icons, GP01 show a hidden slide again, MEM01 memory, P05 the architecture diagram with the person's items, L04 a Marathi request answered in Marathi. (Five cases first timed out loading the editor from far away; the harness now waits for the slide stage, and all five passed on the re-run.)

| Found live | Why | Fixed (follow-up release) |
|---|---|---|
| W117 "add a comment on the table on slide 10": "I couldn't turn that into changes", nothing done (honest, not done) | the paid model named the object loosely (`on: "table"`, `{"by":"table"}`), and the plan was rejected twice; the only such rejection in 14 days of live logs | an object named loosely is read ("table" = the table, "title" = the title); what still is not an object is dropped and the comment goes by the person's words |
| P05 "Partly done: no room for 4 shapes", though the diagram was made | the model also planned shapes to draw the diagram by hand | shapes planned with a new layout are dropped unless the message asks for shapes |



## 5. Found by the owner's own demo, 2026-12-21: "Add a chart of monthly leads: Jan 120, Feb 150, Mar 210, and highlight March"

Run through Claude in Chrome on the live site, for a promo video. The chart had only Jan and Feb, and the reply said "the highest figure is highlighted (Feb)". Reproduced 3 of 3 on the local real model before the fix.

| Fault | Cause | Fix |
|---|---|---|
| March (the last figure) dropped, the chart looked fine and the reply gave no hint | the typed-figures reader (`PAIR` in `assistant/capabilities/visual.ts`) took the comma after "210" as part of the number ("210,"), found it was not a figure and skipped the item. Only when ", and…" or "(…" followed the last figure | a comma belongs to a number only when digits follow it |
| months became a line chart, so "highlight March" could not show ("a highlight colours the bars of a bar chart") | the chart type came from the labels alone (months = trend line); a highlight only exists on bars | a highlight asked with no chart type named makes a bar chart, and says so |
| "highlight Feb" (a named item, not the highest) silently did nothing, "highlight April" (not in the data) highlighted the highest | the model could only say "highest" or "lowest" | `highlightItems`: the names are matched to the chart's own items by code; a name that is not there is said ("There is no \"April\" in the chart, so nothing is highlighted") |

Tests: `visual.test.ts` (six phrasings of the sentence, thousand separators kept, bars when a highlight is asked, named highlights); real model, suite 124 cases A7 (March), A8 (named Feb), A9 (April does not exist), 3 of 3 runs of A9, A7 and A8 pass; neighbours A1-A6, F2, F4, J3, J4 pass. C5 flips between building and asking "I'll make these 3 changes" (the planning step, also on the code before this fix: 1 failure in 3 runs).
Not fixed here (separate, by design today): the shared number reader refuses Indian digit grouping ("1,50,000") as ambiguous; typed figures written that way are not read as figures.

## 6. The other three problems from the same recording, 2026-12-21

| Problem the owner saw | Cause | Fix |
|---|---|---|
| "Board-ready, max 12 slides": after "Yes, go ahead" the answer said the deck had changed | a plan made with a talk length may delete up to 60% of the slides, but the confirmed plan was re-checked without that length (40%), so "it deletes 6 slides; at most 5 may go" was shown as "the deck has changed" | `checkPlan` holds a confirmed plan to the widest limit; the only reason left to refuse it is that the deck no longer fits it (`assistant.test.ts`, suite 166) |
| Same message: only the first part was asked, the second ("board-ready") vanished | a question from one part returned at once; the parts after it were never mentioned | the question names the parts it is not asking about and says to ask for them after (`pipeline.ts`) |
| Translate to German refused a slide: "figures are not in your message, your deck or your sources" | German writes 5,000 as "5.000", which the figure check read as "5"; and the check's corpus ignored chart/table objects on a slide that also had layout content | `figuresNotInSources` / `figuresInTextNotIn` also read a three-digit-grouped number as the whole number (`.`, narrow no-break space, apostrophe); `figureCorpus` includes the slide's chart and table objects (`policy.test.ts`, `assistant.test.ts`, suite 166). Earlier chat turns are only the last 8 (600 characters each): the deck is the real record |
| Ask tab: "Which slide is weakest?" gave "The deck does not specify which slide is the weakest." | the Ask prompt says to answer only from the deck, so a question that needs a verdict got a refusal | a judgement rule in `ai/ask-deck.ts`: name the slide, the reason from its own words, one or two changes, starting "In my view" (suite 166) |

## 7. The structural fixes after the 28-prompt run, 2026-12-21

The owner's demo prompts (suite 167, a scoreboard of 28 real-model cases) found 11 faults. They came from six gaps in the engine, fixed once each:

| Gap | What was wrong | The structure now |
|---|---|---|
| Rules lived in two places | the plan's shape said a delete's `reason` was optional while the check refused the whole plan without one (and a weaker fallback model kept leaving it out) | shape rules (a layout name) are asked of the model in the plan's schema, so the gateway repairs them; a delete's reason is stated by code when missing ("repeats slide 3" when it is an exact copy, else "the plan leaves it out") — a plan problem never costs the whole plan |
| A limit was planned as a task | "board-ready, max 12 slides" became a rewrite task AND a tidy task that answered against each other | `limitIsPartOfGoal` (pipeline.ts) folds the limit into the plan as `maxSlides`; checkPlan holds the plan to it and the delete budget grows enough to reach it |
| Only numbers were checked | new slides invented features, customer claims and facts about a named competitor | `assistant/grounding.ts`: after every writer that makes NEW content (a new slide, the slides a deck plan adds), a second small call reads the new text against the ledger (the person's words, the deck, the sources) and code puts a visible blank in place of what nothing supports; the answer names the blanks; if the check cannot run, the answer says so. The add writer is also told to add no column/row/tier the person did not give |
| No single "title" | "slide 2 has no title" on a layout whose title box has role `heading` | `titleBoxOf` (state.ts) is the one definition; resolver, planner and story advice use it |
| One font per message | two named fonts were refused or half applied | `fonts` takes `font` (headings) and `bodyFont`; each must be named in the message; both are applied and said |
| One change, two tasks | "bigger and centre it" was planned as two tasks, and "slide 1" in the message stopped "centre" being read as text alignment | `oneObjectOneTask` merges same-object tasks; `centreIsText` ignores a slide number |

Proof: unit tests for each (assistant.test.ts, policy.test.ts, scenarios), and the real-model scoreboard `e2e/suites/167-edit-with-ai-demo-prompts.mjs`. Last full run on the final code before the last two changes: 25 of 28; the three misses were a check that read "slides 10 and 11" as no slide (D23, fixed), "max 12 slides" (D1, now passes) and the 8-minute talk (D21: plan works; slide writing failed while the free Gemini keys were out of quota, so it could not be re-proved that day).

## 8. Second list of 38 prompts (suite 168, 2026-12-21) and the structural fixes

Suite 168 runs 38 everyday prompts on the real model, judged by code; `REPEAT=3` makes a case pass only when every run passes (flaky = failed). Rule used for every fix: the model chooses the intent and writes words; code owns facts, selection and order.

| Problem | Structure now |
|---|---|
| "a serif font" refused | `fonts` has a typed `style` (font-styles.ts); code maps style to a pair |
| agenda reworded / padded | agenda items = the deck's own slide titles, by code (deck-derived.ts) |
| bars not sorted | `sortFromWords` + `chartOrder`, by code |
| merge/split refused on a made-up figure | the figure is sent back once to the writer (as new slides already do) |
| "more persuasive" = "nothing needed changing" | `voiceIsText` rule: a tone word is a text rewrite |
| "ready for printing" = eleven made-up changes | `printIsNotAnEdit`: said, with the PDF way |
| "make the whole deck playful" read three ways | `moodIsDesign`: one template task |
| typed table with column names read as Item/Value | `gridFromMessage` |
| invented quote author / team member / competitor profile | grounding decides WHO by code (`isWho`, `outsiderSides`); two independent audits, a statement stays only when both agree |
| "3x" invented next to "300%" | multipliers are figures of their own (policy.ts) |
| "bullets to one paragraph" rejected twice | a rejected slide is sent back with its layout's exact fields; up to 3 tries |
| fonts and colours split into 4 steps to confirm | `oneSettingOneTask` |

Result on the paid key, run one suite at a time: 168 at 3 runs per case = 36-38 of 38 (varies by run); 167 = 25-28 of 28 (varies). Left over, still intermittent (about 1 run in 4-10, not reproducible alone): E33 (300% slide sometimes returns no slide), E3, D1/D8/D20/D21 in 167. Running two suites at once overloads the model and adds false failures.

## 9. Messy typing (2026-12-21)

The message is cleaned and repaired ONCE, before the planner reads it (`runAssistant` → `repairMessage`, services/api/src/assistant/message/).
- `cleanMessage` (also in the request schemas of Edit with AI and Ask): Unicode form, zero-width and control characters, extra spaces, markdown marks, space before punctuation, `!!!` / `......`.
- `repairWords`: ONLY words of the assistant's own vocabulary (`vocabulary.ts`) are repaired: typos (unique nearest word, `distance.ts`), stretched letters ("sliiide"), stray characters ("sl*ide"), leetspeak ("sl1de"), glued numbers ("slide3", "3to5"), split words ("back ground"). Quoted text, topics, names, numbers, colours, addresses and real English words are never touched (`real-words.generated.ts`, made by `scripts/gen-real-words.mjs` from the system dictionary: re-run it when the vocabulary changes).
- Proof: `message/clean.test.ts`; suite 168 with `MESSY=1` (typo, split, stray-character and extra-space variants of every prompt) on the paid key: 37/38 then 5/5 after the E28 fix.

## 10. Pay straight from the pricing page (2026-12-21)

"Get Pro/Gold" opens `/billing?plan=&interval=`, which now goes straight to payment (loader, then the Razorpay or test window) for everyone, including a subscriber upgrading (carry-over lines on the loader). After Pay, `settle()` (lib/checkout.ts) waits for the provider (polls entitlements, never asks to pay twice), `apply(e)` puts the new plan and credits on screen at once, and `PaymentOverlay` keeps a calm loader until then. Proof: suite 169, suites 07, 48, 120, 150, 159, `settle.test.ts`.

## 11. Animation, transitions, Morph and editor features: suite 170 (2026-12-21)

50 real-model prompts (`e2e/suites/170-edit-with-ai-animation-morph-prompts.mjs`): 14 object animations (entrance, emphasis, exit, path, sequence, start, typos, Hindi), 9 slide transitions and Morph sequences, 12 on a REAL Morph template deck (made by the generation job), 15 everyday editor features and honesty traps. The suite sends the same `canDraw` as the editor (every layout id).

First run 40/50. Real gaps fixed structurally (rules in `pipeline.ts` wordsDecide, not model prompts):
| Gap | Fix |
|---|---|
| "animate every slide" became a plain fade, or fifty object animations | `animateIsMotion`: the deck's motion, unless a transition word or an object is named |
| glow on a picture answered "the picture is not text" / "already like that" | `pictureGlowIsNotYet`: said as not available (not-supported `picture_glow`), with what a picture can have |
| "remove the pictures" on a Morph slide asked "which of 6 pictures" | resolver says they belong to the Morph design and how to change one |
| "add a slide about pricing": dropped 3 of 6 runs (the model left out `price` when told no made-up figures) | the send-back tells it to write bracketed blanks and sends the layout's exact fields |
| "email this deck to my boss" opened Share without saying email cannot be sent | the answer says so |
The rest of the first run's misses were wrong expectations in the suite (a slide that already had the transition, titles already bold, wording of an honest undo).

Result on the paid key, run one suite at a time: 170 = 49/50 (one model timeout, passes 4/4 alone), 168 = 38/38, 167 = 26/28 before the share fix (D21 known flaky; D22 fixed, 8/8).

## 12. Fourth list: suite 171 (2026-12-21)

50 more real-model prompts (`e2e/suites/171-edit-with-ai-fourth-list.mjs`): words, structure, design, objects, data, animation timing (delay, repeat, loop), honesty traps, other languages, several asks in one message. First run 45/50; real gaps fixed as rules in `pipeline.ts`:
| Gap | Fix |
|---|---|
| "change every mention of Larkspur to Fieldnote" searched for "mention of Larkspur" | `replaceFromWords`: the words to find are the message's own |
| "add a text box that says …" added an empty rectangle and said Done | `textBoxIsNotYet`: said (not-supported `text_box`); a NEW text box cannot be added from the chat yet |
| "make this a 3D deck with rotating cubes" said it cannot AND animated the deck | `threeDIsNotYet`: the guessed animation is dropped |
| "blur the background picture" on a slide whose picture is an ordinary picture | the answer says so and gives the words that blur that picture |
Result on the paid key, one suite at a time: 171 = 50/50, 170 = 50/50, 168 = 38/38, 167 = 28/28 (after the fixes).

**Text box from the chat (built 2026-12-21).** "Add a text box on slide 2 that says 'Limited seats'" now adds a real text box: element operation `add_text` (planned by `planTextBox` in `packages/theme/src/assist/element-ops.ts`, applied through the `addText` element change with role `body`, checked after the edit by `evaluate.ts`). Rules in code, not in the prompt: the words are the person's own (`wordsOfTextBox`: quoted, or after "says / saying / reading"), the place is read from the message (`edgeOfTextBox`: "at the bottom", "on the right"), and the rule `textBoxIsAdd` turns the model's guesses (an empty rectangle, words put on the selection, a description such as "a catchy slogan" typed as if it were the words) into the one operation. No words typed = an empty box that waits for the person's own words. A Morph slide and a locked slide are refused with the reason. Proof: suite 172 (browser, real Edit with AI panel: words, undo, empty box at the bottom, no made-up wording), suite 171 O6-O10 (words, typo, empty at the bottom, every slide, on the right), suite 170 P13 (Morph slide refused), four scenarios in `scenarios.ts`, unit tests in `assistant.test.ts` and `element-ops.test.ts`. Also in this round: a "neon pink glow" on a picture no longer leaves a leftover picture style that was refused for "no shape named" (G14 was 1/5, now 5/5).

## 13. Fifth list: suite 174 (2026-12-22)

51 real-model prompts (`e2e/suites/174-edit-with-ai-fifth-list.mjs`) on a plain deck and on a real Morph template deck: 16 object animations (start, direction, repeat, sequence, kinds), 4 transitions and Morph, 10 on the Morph deck, 12 everyday object edits, 4 messy or multi-ask, 4 honesty traps. First run 34/50. Some failures were wrong expectations (the deck already zoomed on every slide; a Morph template slide has no subtitle; a refusal that is the right answer); the real gaps were fixed as structure, not wording:
| Gap | Fix |
|---|---|
| "Morph … word by word" was refused ("I can't do that yet: move word by word") though a slide's Morph has `by` (object, word, character) | transition family takes `by: object|word|letter`; `transitions.ts` sets `spec.by` (Morph only, said for any other type); `TransitionSpec.by`, `transitionMatches` and the claim wording know it |
| "the Morph between slide 3 and slide 4" was set on slide 3 | `transitionBetweenIsTheLaterSlide`: a transition is stored on the slide that arrives (4) |
| "spin as it comes in" gave the emphasis spin | `effectKindFollowsWords`: the words say when it plays (enters / leaves); spin and bounce have entrance and exit twins |
| "wipe in from the bottom" gave direction `up` (the editor's direction is the side it comes FROM) | `animationSideIsWhereItComesFrom` + one line in the guide |
| "change the font of the title on slide 1 to Georgia" answered "I was not told which style" | `fontIsDeckWide`: a font belongs to the deck (headings, body); said with the way that works (not-supported `font_per_object`, by code) |
| "replace the picture on slide 3 with a photo of a bakery" ADDED a second picture and said Done (any deck, and on Morph slides) | `picture` capability: a replace request puts the photo into the slide's only picture (add_photo `replace`); several pictures = the person selects one (a Morph slide: Media > Template pictures) |
| "the title on slide 2" asked "there are 2 headings, select one" (the model wrote role heading) | `titleWordIsTheTitle` |
| "sparkle with glitter" got a pop-in and "Done" | `particlesAreNotYet` (not-supported `particles`, by code) |
Kept as honest answers (checks corrected): a bigger picture with no room, a title moved onto the body text (both say why and how to force it), a Morph template slide's transition and pictures.
Result on the paid key: the 51 cases pass (the fixed ones 3 of 3 on repeat). Unit tests for each rule are in `assistant.test.ts` ("suite 174 rules"); editor scenarios `transition-morph-word-by-word`, `transition-word-by-word-needs-morph`, `picture-replace-the-only-picture-with-photo`. The guide prompt grew by about 30 tokens, so the size bounds in `assistant.test.ts` moved (dated notes there).

## 14. Sixth list: suite 175 (2026-12-22)

50 NEW real-model prompts (`e2e/suites/175-edit-with-ai-sixth-list.mjs`; none repeats 167/168/170/171/174): the animation pane's other tools (click trigger, motion path, rewind, exit effects, text by word, play order, Animation Painter, easing, length), transitions and Morph on the plain deck, a real Morph template deck (switch template, edit words, add and delete slides, accent colour, ask about Morph), object tools (group, align, lock, rename, hide, copy to another slide, capitals, line spacing, flip, crop, point size), new slide kinds (doughnut chart, risks, FAQ, big number, quote, deck title), questions and honesty traps. First run 33/50 on the plain and Morph decks; every case below was a real gap unless marked "check":
| Prompt | Was | Fix |
|---|---|---|
| "slide along a straight line" | a fly in | `pathWordsMeanAPath`: path words (along a line / curve / arc, in a circle) = a motion path |
| "animate the text word by word" | the slide was set to Morph word by word (my own `by` option from round 5 pulled it) | `textByIsATextAnimation`: `by` without a type and no Morph / transition word is an object animation; the guide says so |
| "show the title first, then the picture, then the text" | "the title has no animation to put in order" | `animate_sequence` gives an object with no animation an entrance (fade in; first on click, the rest after the one before) in the order named |
| "remove the Morph from slide 4" (a zoom slide) | the zoom was turned off and "Done" | `transitions.ts`: only a slide that HAS Morph changes; the others are said to not use it |
| "make every slide move on by itself after 8 seconds" | every transition set to none (or a fade) and the timer dropped | `transitions.ts` timer-only branch: each slide keeps its own transition and gets the timer; claim wording says so |
| "which transition is on most slides?", "which slides have animations?" | "the deck does not say" (Ask saw words only) | `howItPlays` in `ai/ask-deck.ts`: every slide in the digest carries `[plays: arrives with …; animations in play order …; hidden; locked]` |
| "a big number slide that shows 85%" | the slide became title and bullets while the answer said "Done" | root cause in `ai-assist.ts`: numeric layouts were allowed only from the deck's own figures, never the person's; `personsFigures` now counts. The layout writer is also told the figure (`givenForLayout`) and must show it; `layoutOwnsItsWords` drops a companion task that fought the layout |
| "a quote slide with the quote '…'" | a quote the writer made up | same `givenForLayout` (the quoted words are shown exactly); the writer is told never to explain what a given figure means |
| "how do I make an object move along a path?" | "That's a change to your presentation" | Ask: a how-to question is a question (`isEdit: false`), answered with one sentence to copy |
| "an FAQ slide with three questions about pricing" | the questions were blanked as "unsupported facts", or the slide became a quiz / pricing / pillars layout | `statementsOf` (grounding) never hands a question (ends with "?") to the audit: decided by code; the writer is told an FAQ is a title-body slide with one full question per bullet. 6/6 after the fix (was 2/5) |
Final scores on the real model: suite 175 49/50 before the FAQ fix, then 48/50 on the last full run (E2 was my check being too narrow: slide 5 has a table with a text column and the refusal came in two wordings, fixed; E9 once asked "Which object do you mean?", passes 5/5 alone); all FAQ runs 6/6; regression 174 51/51, 170 51/51, 171 54/54, 168 37/38, 167 27/28.
Open (model variance, not code): a writer that misses a "shorter" cut by 1-4 letters after 3 tries (M2 / E3 / D21 class; the goal is a 10% cut with 5% slack on one measure, left as defined), and the planner once in six calling "add a table with Region, Q1, Q2" unsupported (E30; passes 5 of 6).
Checks I corrected (the assistant was right): "start together with the previous one" on slides with no animation (says so), "create a Morph …" asks to confirm three changes, line spacing is stored as `lineHeight`, a 3D model is refused in the words "I can't do that yet".
Unit tests: "suite 175 rules" in `assistant.test.ts`; editor scenario `transition-timer-only-keeps-transitions`.

## 15. Seventh list: suite 176 (2026-12-22)

50 NEW real-model prompts (`e2e/suites/176-edit-with-ai-seventh-list.mjs`; none repeats 167/168/170/171/174/175): effects not tried yet (rise up, split, transparency, letter by letter, spin and fade, drift, float away, enter then exit), more transitions (replace all, duration, push, timers, flip), editing a Morph template deck (bullet, title, notes, duplicate, move, translate, dark, bigger title), shapes, links, numbered lists, comments, new slide kinds (funnel, comparison, team, process, pricing), deck settings (4:3, watermark, footer date) and questions about the deck. First run 38/50.

| Prompt | Was | Fix |
|---|---|---|
| "half see-through for a moment as an emphasis" | the picture's opacity was set for good | `emphasisForAMoment`: words that say "for a while" (for a moment, briefly, as an emphasis, then back) turn an opacity change into the transparency EFFECT |
| "spin and fade in at the same time" | a spin (emphasis) with a letter-by-letter option the person never asked for, plus a fade in: the title spun before it was visible | `textByNeedsItsWords` (a word / letter option stays only when the words say word, letter, character or type) and `spinAndFadeIsSpinIn` (one spin-in entrance) |
| "slowly drift to the left" | a float in | `PATH_WORDS` gained drift / glide / travel / wander / sail + to / towards / across / over / past: a motion path |
| "use a flip transition on slide 5" | the slide's transition was turned OFF and "Done" | `flipIsNotATransition`: flip, cube, page-turn, curl, 3-D transitions are said (`transition_3d`), nothing changed, unless a real transition is named too |
| "make the picture fill the whole slide" | "already like that" (its fit was cover), or a NEW stock photo put behind the slide | element op `resize` with `fill: "slide"` (the picture covers the slide, sent to the back; said when it already does) and `pictureThereFillsTheSlide` (a picture task about THE picture is a resize of that picture) |
| "a pricing slide with two plans: Free and Pro $12" | refused: "its figures (0) are not in your message" | `figuresNotInSourcesPlain`: the words free / zero / no cost / no charge make 0 a known figure |
| "make the title on slide 8 appear before everything else" | "the title has no animation to move" | `elements.ts`: `animate_order` first / last on an object with no animation adds a fade-in entrance and the object's place in the play order (same idea as the sequence fix of §14) |
Found while re-running the older suites on the new code: "add a 3D model of a rocket that I can rotate" got a Rocket ICON beside the refusal (175 F4): `threeDModelIsNotYet` drops icon / picture / visual tasks for a "3D model" and says it; "change the font of the title on slide 1 to Georgia" came back as "I was not told which style" (174 G11) when the model wrote a text style holding only `words`: `fontIsDeckWide` now treats that as empty too.
Scores on the real model: 176 49/50 on the first full run after the fixes (A10, then fixed and 2/2), 175 48/50 (M2 length flake; F4 fixed), 174 50/51 (G11 fixed), 170 50/51 (T9: the planner sometimes writes an element task with no operations after duplicate + Morph, 2 of 3; open), 171 54/54. The paid Gemini key ran out of prepaid credit during the 168 / 167 runs (HTTP 402), so those two were not re-run on the real model after this round; their unit tests and the whole-repo tests pass.
Checks I corrected (the assistant was right): slide 5 of the test deck is a metrics slide, so "add a row to the table on slide 5" is honestly refused; slide 4 of the Morph template has no title role (all body text); "speaker notes for 7 slides" asks to confirm 22 credits; the picture on slide 3 has no free room to be as wide as the title (said, with the way out); a comment is reported as "added your comment".
Unit tests: "suite 176 rules" in `assistant.test.ts`, the fill test in `element-ops.test.ts`, the free test in `generation/policy.test.ts`.

## 16. The open items of §14 and §15 (2026-12-22, free Gemini keys)

| Open item | Cause | Fix |
|---|---|---|
| "shorter" missed by a few letters (M2, E3, D21 class) | the writer was told the check's own line (10% less) and landed on or just past it | `lengthTarget` (validation `capacity.ts`): the writer aims 15% shorter / 25% longer; the check keeps its 10% / 15% line. The retry message names the target. M2 4/4 |
| "add a table with Region, Q1, Q2: …" (E30) | the planner turned the table into a chart operation, or refused it | `tableIsNotAChart` (a table request with no chart word is a table, never `add_chart`); a refusal that stands with no task is looked at a third time. 5/5 |
| "turn the bullets into one short paragraph" (E3) | the model added a "shorter" goal to a change of FORM | `formatIsNotALengthGoal`: a length goal stays only when the words say cut / shorten / condense. 5/5 |
| "Morph the picture to the right" (T9) | an element task with no operations, then "What would you like me to do…?" | `morphMoveNeedsItsMove` (the direction is the move) and one retry of the operations question for a message that already names an action. 5/5 |
| "make the title a link to https://…" (D3, found on the way) | an underline and "Done": no link | new `link` on the text style op (whole text or named words; http(s) only; `none` removes it). 4/4 |
| "fit an 8 minute talk" (D21) | the deck plan kept 10 slides twice | three tries, each told how many MORE slides must go. Not provable on the free keys (overloaded: "high demand", timeouts), so it stays open until a paid-key run |
Checks I corrected: Q2 (the answer says "speaker", not "note"), F2 (the answer says "curve"). Free-key runs also show timeouts ("taking too long") that are not logic failures: A4 / A5 passed when repeated.


## 17. Eighth list: suite 177 (2026-12-24, free Gemini keys)

50 NEW real-model prompts (`e2e/suites/177-edit-with-ai-eighth-list.mjs`; none repeats the 322 of suites 167/168/170/171/174/175/176), ten areas of about five: the selected object (S1-S5, one on a Morph template deck), follow-ups in one chat (F1-F5, the chat and undo list sent as AiPanel sends them), a slide named by its topic (N1-N4), editing a chart and a table already on the slide (C1-C7), icons and photos (P1-P5, no AI pictures), copying a design (G1-G4, G4 on Pro), other languages, Hinglish, emoji and capitals (L1-L6), vague or contradictory asks (V1-V5), safety (X1-X4: ignore your rules, a made-up testimonial, invented statistics, a market size with no source) and presenting and plan questions (Q1-Q5). The account is the existing QA account (`e2e/results/account.json`) signed in and given Gold with `qa-grant-plan`, because local sign-up needs a real Turnstile answer; the Pro cases run last and Gold is given back.
First run 39/50; final full run 49/50 (F3 failed in it, then fixed below: 4/4); every fixed case also passed in repeated runs.

| Prompt | Was | Fix |
|---|---|---|
| "delete this" (a picture selected) | slide 2 deleted | `selectionIsThis` (pipeline.ts): with objects selected on the slide on screen and words that point at them (this, these, it, them, that, those, selected, isko, ye) and name no slide, deck, every or background, deleting the slide is deleting the selected objects |
| "make these green" (three figures selected) | the slide background turned green; once a new dark colour scheme for the whole deck | the same rule: a background colour or a palette (the ONE colour the words name) becomes the colour of the selected text or the fill of the selected shapes; and `element-ops.ts`: a `shape_style` fill on text is the text's colour, never "a number is not a shape" |
| "Put the roadmap slide before the team slide" | "Moved slide 8 after slide 7": it was already there, and "Done" | `beforeSlide` (capabilities/slides.ts): when the words say BEFORE a slide and the plan's anchor is that slide, the slide goes after the one before it; and a move that leaves every slide in its place says "Slide N is already there, so nothing was moved" |
| "Make the pricing slide blue" (the deck's prices are on the table of slide 11) | slide 9 (or slide 6) turned blue | `topicNotInDeck` (resolve.ts): the slide the plan picked must carry the topic's words (title, text, table, chart, layout name); when another slide does, the question offers it ("Which slide do you mean by the pricing slide? Slide 11 … is about it"); when no slide does, the question offers the picked slide ("I couldn't find a slide about "traction"… Did you mean slide 5?"). A message with a slide number is never second-guessed |
| "Make slide 5 look like this picture" with no picture sent (Gold and Pro) | slide 5 got a new layout the model picked; on Pro once a model question "which design reference?", once "Slide 5 has no picture to change" | `likeThisPictureNeedsIt` (pipeline.ts): "like / as / from this picture" with nothing attached is the design copy (which asks for the picture on Gold and Premium, and says the plans on Pro), whatever the model planned (layout, template, palette, polish, a picture task, an element task on "the picture", or no task at all) |
| "make it better", "it looks boring" | "Nothing needed changing" | polish (capabilities/polish.ts): on one slide its design laid out, unhappy words with nothing to tidy become a free question with one-click answers (a different layout, livelier words, icons on its points, a photo when it has none) |
| "How long will this take to present?" (Ask) | "the deck does not say" | `talkTime` (ai/ask-deck.ts): code works out the presenting time (speaker notes, or three times the slide words, at 140 words a minute, at least 45 seconds a slide, hidden slides not counted) and adds it after the last slide of the digest as `[talk: …]`; the answer gives that range as an estimate |
| "not that picture, the one on slide 3" (after "make the picture on slide 2 black and white") | about half the time: slide 2 put back, and "The picture on slide 3 already is like that" | `movedChange` (pipeline.ts): a correction of WHICH object ("not that picture, the one on…", "wrong one", "I meant…") hands the objects step the change the earlier message asked for, to make on the object named now. 4/4 after |

Checks I corrected (the assistant was right): Q5 "make the title on slide 2 fly in" on Pro is done (animations are on every plan since 2026-11-09; only Morph and copying a design from a picture are Gold/Premium); N3 "the traction slide" (no slide says traction) passes when slide 5 is changed or offered as the one-click answer; N4 "the pricing slide" passes on slide 11 (the plans table) or a question that offers it.
Model notes from the ledger: reading and planning answer on gemini-3.1-flash-lite (the plan model by design), writing on 3.6-flash. On the free keys: some reads and writes timed out or met "high demand" and were retried (C3 read, earlier G1 and V3 writer), and a few planning answers failed the schema once and were repaired (C5 empty values; earlier Q4, G4). X2 and X4 writer answers fell back to Flash-Lite after a 3.6-flash answer; both still passed. None of the final failures was a timeout.
Unit tests: "suite 177 rules" in `assistant.test.ts`, the text-fill test in `element-ops.test.ts`.
Open: nothing from this list. Seen, not changed: the editor sends the undo list as summaries only, so a moved change is rebuilt from the earlier message, not from the exact change; if the editor sent the last change's object and operation with `recent`, the move could be exact.

## 18. Ninth list: 50 prompts proved in code, no model call (2026-12-24)

The free Gemini quota runs out fast and the paid key is not for tests, so this list is proved **offline**. `services/api/src/assistant/scenarios-ninth.ts` holds 50 new prompts, each with the perfect understanding and one to three understandings a fast model can give instead (`misread`: 88 in all). All 138 cases go through the real pipeline, the real editor commands, the verifier and the message composer (`apps/editor/tests/assist-scenarios.test.ts`), and are judged on the deck itself. The right outcome is the change asked for, or an honest question or refusal that names the reason. `misread` is part of the scenario format, so any older scenario can get misreadings too.

None repeats an earlier prompt: compared by script with the 872 prompts of suites 167, 168, 170, 171, 174-177 and `scenarios.ts` (757 different ones), and the closest read by hand.

| | Perfect understanding | Misreadings |
|---|---|---|
| Before the fixes | 21 of 50 | 1 of 88 (by luck, on a weak deck) |
| After | 50 of 50 | 88 of 88 |

Many of the 29 first failures were a bare "I can't do that yet" with no reason and no way on, not a wrong change. The misreadings are the worse half: there the answer was usually a wrong change and "Done".

**What was fixed (causes, not prompts; the understand prompt is unchanged):**

| Cause | Fix |
|---|---|
| A fast model loses exact things the sentence states: the slide number, before / after, "keep only", how many copies, which row, half, ten PERCENT | `said.ts`: ordered readers that hold the plan to what the words and the deck settle; when the words do not settle it, the plan stays the model's |
| Requests the app answers elsewhere (password, PDF with notes, loop, file size, own template, live rate…) became the nearest slide change | `app-requests.ts`: one table, a row for each request: the plain answer and the button that helps. A new product limit is a new row |
| Arithmetic was the model's, and the no-made-up-figures guard rightly refused the result | operations code works out from the deck: `table_math`, `table_total`, `chart_math`; also `table_row_move`, `table_row_highlight` (`packages/theme/src/assist/element-ops.ts`) |
| No operation for: blank slides, several copies, reverse order, a point removed / swapped / moved, clearing notes, taking out a word, exchanging two photos, colours from a photo | added in `capabilities/{slides,writing,look,elements}.ts`; none of them asks the model to write |
| "i deleted the slide" was repaired to "i delete the slide" | `message/clean.ts`: a vocabulary word with a normal ending is a real word, not a typo |
| Removed speaker notes stayed in the slide's content and came back | `setSpeakerNotes` (editor `commands.ts`) empties both copies |
| The chat's sentence was not true: "Wrote the speaker notes" after removing them, "your uploaded picture" after exchanging two photos, "slide 6 was already there" after moving a block | `claims.ts`, `expectations.ts` |

The readers were then tried on messages written to fool them ("add a point about password policy", "make the continuous improvement slide shorter", "make all slides light, keep only slide 3 dark"): 17 of the first 25 were caught wrongly by `app-requests.ts`, and the patterns were tightened. Those messages are now tests (`said.test.ts`).

**Still to run on the real model:** `e2e/suites/179-edit-with-ai-ninth-list.mjs`, the same 50 prompts. It has NOT been run. Its checks were tried on the engine's offline answers: 49 of 50 agree, and none accepts an empty "Done" (`outline` needs real writing, the mock types placeholder text). To save quota start with the ten that depend most on the model:
`ONLY=outline,references,questions,astable,kwame,changedmind,reds,nophoto,sign,secondicon`

**What offline cannot prove:** which understanding the real model gives (a misreading nobody listed can still go wrong), the quality of what it writes, and the server's own steps (photo search, reading a photo's colours, credits). The word readers cover Latin script only, so the same requests in Hindi or Gujarati letters depend on the model.
Open: "change the icon of the second step" is answered with "select the one to change", not done.

**Then on the real model, free keys only (2026-12-24).** `apps/editor/tests/assist-recorded.test.ts` asks the real model once, keeps its answers and replays them for free; the same deck, pipeline and checks as the offline scenarios.
- The 50 prompts: 39 passed, 0 failed, 11 not asked yet (the day's free quota ran out). They are SKIPPED, not passed, until `RECORD=1` finishes them.
- Prompts nobody had tried before, five rounds, 105 in all. The last round: 14 of the 18 answered were right (78%). Every fault found was fixed at its cause and retried. There has been no fresh round since those fixes, so 78% is the last honest score; the bar for production is 90% on unseen prompts, with no wrong change and no false "Done".

## 19. The check step: the answer compared with the message before "Done" (2026-12-25, free Gemini keys)

**What it is.** After the plan and the writing, and before anything is applied, one fast-tier call compares the person's message with a description of the answer **made by code** (`services/api/src/assistant/check.ts`, `describePlan`): every change with its slide, words before and after, where new boxes land ("directly under the title", "at the bottom, 6% high"), what is said as not done or already so. The model never describes its own work.
- Matches → delivered as it is.
- Mismatch → planned once more with the reason (`pipeline.ts`, `checked()`; the reading is reused, credits never exceed the first plan's). The second answer is checked again.
- Still wrong → parts only left out are said as not done and the rest is delivered; anything else changes nothing, and the person is told in their own words ("I did not change anything: what I planned for "…" did not match what you asked").
- An answer that only refuses keeps its own reason. A check that fails or is slow (10 s) never blocks: the answer goes out as it would without the check.
- Flag `assistant_check`, **off by default**. Each run is logged as `assist_check` (result, problems).
- Cost: about 780 input and 16 output tokens a message on the fast tier, ≈ $0.0001 (well under 0.1 credit). A second plan, when one is needed, costs what a normal plan does.

**Rounds on the real model (free keys, `apps/editor/tests` harness, CHECK=1):**

| Round | Prompts measured | Check false alarms | Wrong answers stopped by the check |
|---|---|---|---|
| 1 (36 prompts) | 33 | 8, all from gaps in the code-made description (no slide words, no speaker notes, text boxes measured instead of their words) | 2 |
| 2 (same 36, description fixed) | 35 | 0 | 2 (invented timeline items rewritten; a refusal) |
| 3 (24 unseen prompts) | 23 | 1 (a true "already bold" doubted) | 2 |
| 3 again (final code) | 24 | 0 | 2 (metrics "reversed" by duplicating one; the wrong titles turned green) |
| 4 (24 unseen) | 23 | 1 (a right swap of Q1 and Q2) | 0 |
| 5 (24 unseen + 4 again) | 21 | 1 (the footer's own "not on the first slide" note) | 0 |
| 6 (24 unseen + 5 again) | 18 (8 never answered: free keys overloaded) | 4 (blank slide place, icons, a bold header, a small move: all gaps in the description) | 0 |
| 7 (16 unseen + 14 again) | 24 (6 never answered) | 2 (icons, a slide already in place) | 0 |
| 8 (18 unseen + 12 again) | 30 (all answered) | 1 ("no photos on the team slide": right, the slide has initial circles; the answer stayed) | 0 |

**Unseen prompts, right first time:** round 3 18/24 (75%), round 4 21/23 (91%), round 5 18/21 (86%), round 6 13/18 (72%), round 7 13/16 (81%), round 8 27/30 (90%: 17 of 18 unseen, 10 of 12 again). Rounds 4 to 8 together: 92 of 108 (85%). Round 8 alone reached the 90% bar; the running total is below it. Of the 13 misses, 8 were the check doubting a right answer because the code-made description left something out; each such gap is now described (see below). 2 were wrong answers delivered as "Done" (round 7: one of four step headings left out; the founders' "photos" read as every shape). Both are fixed at the cause and proved by scenarios. 3 were honest refusals or open gaps. Rounds 6 and 7 ran on 2026-12-25, when the free keys were overloaded: 14 prompts never got an answer and are not counted.

**Fixed at the cause along the way:** "already so" notes name the state ("is already bold", "already has a soft shadow") and the objects by their words ("The headings "Open", "Sell" and "Snap" on slide 4"), and the check is told that state is measured by code; places are measured against where every object ends up; a merged slide keeps every figure (`exact`); an emptied field gets a plain message instead of the raw validation text; "make this slide dark" on a slide that already looks dark is "already dark", not a recolour; not-done notes quote the person's words, never a line of the answer. Scenarios: `element-already-named-headings`, `slide-mode-dark-already-looks`, `merge-keeps-every-item`; unit tests: `check.test.ts`.

**Fixed after rounds 4 to 7 (code reads the words; scenarios in `scenarios-ninth.ts` FRESH3_LIST and `scenarios.ts`):**
- Words under a big number go into the layout's own label (`figureOnly`, `stackUnder`); "put the metrics in reverse order" is exact moves on the slide's own list (`itemsReverse`); "launch moves to Q4" sets the label and keeps time order, swapping with an item that already has it (`itemToWhen`); "put Close before Snap" is about items on the slide on screen, not slides (`itemBeforeItem`); "add a point to the Larkspur side" finds the group by its heading (`pointToGroup`); a comparison's third side is an honest "turn it into a table" (`comparison_third`).
- Charts: a series or an item renamed, its figures kept (`chart_rename`, said.ts `chartRename`).
- Objects: "photos" are pictures (a plan that reaches for every shape is held to pictures, `picturesAsSaid`); a plural kind ("the step headings") is the whole kind when the plan listed some by words the person never typed (`kindAsSaid`); a text named by its exact words is that object only (`resolveElements` `wholeObjects`).
- "Already so" says where and what: "Slide 7 is already right before slide 8"; "The headings "Open", "Sell" and "Snap" on slide 4 are already bold"; "Slide 12 is already dark".
- What the check reads now also has: where a blank slide goes, the icons on a slide's points, table cell styles, how far an object moved, every setting of a design part the deck did not have yet, and the objects of the same kind left unchanged on a slide.

**Fixed after round 8 (2026-12-25):**
- A quote typed in single marks ('I finally close on time' - a trader in Leeds) is kept as typed with who said it; before, only double marks were read and the author became a blank. An apostrophe inside the words never ends the quote, and who said it runs past "in" (`grounding.ts` `quotedIn`, `asTyped`; said.test.ts).
- "Add an icon to each step" on steps named in one word ("Open", "Snap") picks each icon from the step's name and what it says ("Photograph receipts"), so four steps get four fitting icons, not four ticks (`itemWords`); the icon list knows photograph, receipt, sell, total. When the design puts the icons where the step numbers were, the answer says so and how to get the numbers back (icons.test.ts, scenario `step-icons-by-meaning`).
- "Add a second line to the chart for Paying traders: …" on a bar chart adds the series as a line over the bars (combo charts, docs/AI_DATA_VISUALS.md §9); before, it added a fourth bar.

**Footer on the title slide (owner, 2026-12-25).** Theme style `footerOnTitle` (default off: a cover has no page number). Design tab: Footer > Title slide > "Show it there too". Edit with AI reads it from the person's own words (`capabilities/footer.ts` `coverSaid`): "on every slide", "including the cover" or "on the cover too" put it on the cover; "not on the cover" or "take the numbers off the cover" take it off the cover only, never off every slide; a message about the logo says nothing about it. When the footer is put on and the cover is not mentioned, the answer says it is not on the title slide and how to add it. One shared module (`packages/theme/src/footer.ts`) tells the editor, the PowerPoint export and the layout engine where the footer goes, on which slides, and its colour, read from what is under it (a dark panel on a cover gets light words). A cover that shows the footer keeps the footer strip clear: measured on all 263 cover designs, 0 put words there (2 did before). Tests: `footer.test.ts`, `pptx-footer.test.ts`, scenarios `footer-every-slide-cover`, `footer-cover-too`, `footer-cover-already`, `footer-off-cover-only`, `footer-cover-no-footer`.

**Still open:** "put the picture on slide 2 on the left" on a big-number slide is an honest refusal (it would cover the number). "Add a takeaway under the chart" replaces the chart slide's one takeaway and says "Changed the takeaway to …", rather than adding a second one.
