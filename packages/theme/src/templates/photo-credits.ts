/**
 * Templates' OWN photos (row option `photos`), each from Unsplash under the Unsplash License (https://unsplash.com/license).
 * Picked by hand per template (owner, 2026-12-18: "add the photos from unsplash"). Every file was fetched through the
 * Unsplash API with its download event triggered, and is stored in apps/web/public/template-assets/<key>.jpg (+ w768/w1280 copies).
 * The template's page credits every photographer (photoCreditsFor), as the Unsplash API guidelines ask.
 */
export interface PhotoCredit {
  /** what the picture shows: the slide's alt text */
  alt: string
  /** the photographer's name and Unsplash profile */
  name: string
  profile: string
  /** the photo's own Unsplash page */
  page: string
}

export const PHOTO_CREDITS: Record<string, PhotoCredit> = {
  'u-thesis-ready-1': { alt: "A grand university library reading room with students at long tables", name: "Robert Bye", profile: 'https://unsplash.com/@robertbye', page: 'https://unsplash.com/photos/group-of-people-inside-the-library-CyvK_Z2pYXg' },
  'u-thesis-ready-2': { alt: "A researcher presenting her work on a large screen", name: "ThisisEngineering", profile: 'https://unsplash.com/@thisisengineering', page: 'https://unsplash.com/photos/man-in-black-tank-top-and-gray-and-black-pants-holding-black-ball-WRrpTw0TcVo' },
  'u-thesis-ready-3': { alt: "Two researchers in lab coats working at computers in a laboratory", name: "Chidera Faustina Okeke", profile: 'https://unsplash.com/@thefourthwxll', page: 'https://unsplash.com/photos/two-scientists-working-on-computers-in-a-laboratory-XLQuTdktpa8' },
  'u-thesis-ready-4': { alt: "Graduates in gowns throwing their caps in front of a university building", name: "RUT MIIT", profile: 'https://unsplash.com/@rutmiit', page: 'https://unsplash.com/photos/graduates-throwing-caps-in-celebration-hpRGrfOIybc' },
  'u-project-day-1': { alt: "Engineering students working together on a hardware project", name: "ThisisEngineering", profile: 'https://unsplash.com/@thisisengineering', page: 'https://unsplash.com/photos/man-in-green-crew-neck-t-shirt-sitting-beside-woman-in-white-long-sleeve-shirt-AvGIBmvdcac' },
  'u-project-day-2': { alt: "Students working on laptops at a hackathon", name: "algoleague", profile: 'https://unsplash.com/@algoleague', page: 'https://unsplash.com/photos/a-group-of-people-sitting-at-desks-working-on-laptops-yYWOYeX-jLY' },
  'u-project-day-3': { alt: "Students listening to a presentation on a projector screen", name: "Quilia", profile: 'https://unsplash.com/@heyquilia', page: 'https://unsplash.com/photos/a-group-of-people-in-a-room-with-a-projector-screen-1-aA2Fadydc' },
  'u-project-day-4': { alt: "Two students coding side by side on laptops", name: "algoleague", profile: 'https://unsplash.com/@algoleague', page: 'https://unsplash.com/photos/a-man-and-a-woman-sitting-at-a-table-with-laptops-hIDPxpnVM-s' },
  'u-case-rounds-1': { alt: "A clean hospital ward with beds and curtains", name: "Adhy Savala", profile: 'https://unsplash.com/@adhy', page: 'https://unsplash.com/photos/empty-hospital-bed-inside-room-zbpgmGe27p8' },
  'u-case-rounds-2': { alt: "A doctor writing notes in a patient file", name: "Vitaly Gariev", profile: 'https://unsplash.com/@silverkblack', page: 'https://unsplash.com/photos/doctor-writing-on-a-patients-chart-8WYkI3cEZm8' },
  'u-case-rounds-3': { alt: "Students taking notes in a bright lecture room", name: "CX Insight", profile: 'https://unsplash.com/@cxinsight', page: 'https://unsplash.com/photos/people-sitting-on-chair-in-front-of-table-YloghyfD7e8' },
  'u-case-rounds-4': { alt: "A nurse in blue scrubs walking down a hospital corridor", name: "Hush Naidoo Jade Photography", profile: 'https://unsplash.com/@hush52', page: 'https://unsplash.com/photos/person-walking-on-hallway-in-blue-scrub-suit-near-incubator-ZCO_5Y29s8k' },
  'u-health-camp-1': { alt: "People gathered for a health check at a community camp", name: "Frederick Shaw", profile: 'https://unsplash.com/@dropfastcollective', page: 'https://unsplash.com/photos/a-group-of-people-standing-around-a-room-xF25rPCFZm8' },
  'u-health-camp-2': { alt: "A woman carrying water past village homes with children", name: "Wietse Jongsma", profile: 'https://unsplash.com/@wietsej', page: 'https://unsplash.com/photos/woman-carrying-water-walks-past-houses-with-children-e7xzcIU8SSk' },
  'u-health-camp-3': { alt: "A blood pressure monitor on a patient’s arm", name: "Mufid Majnun", profile: 'https://unsplash.com/@mufidpwt', page: 'https://unsplash.com/photos/person-in-pink-long-sleeve-shirt-holding-white-samsung-android-smartphone-X4Hypm5HBfA' },
  'u-health-camp-4': { alt: "An ambulance parked outside a hospital building", name: "Inder Auto Industries", profile: 'https://unsplash.com/@inderautoindustries', page: 'https://unsplash.com/photos/ambulance-vehicle-parked-outside-hospital-building-NeLU6kjyANo' },
  'u-ward-notes-1': { alt: "A nurse caring for a patient at the bedside", name: "Maria Luísa Queiroz", profile: 'https://unsplash.com/@maluqueirooz', page: 'https://unsplash.com/photos/a-nurse-is-attending-to-a-patient-in-a-hospital-KlBltbAwxWk' },
  'u-ward-notes-2': { alt: "A clinician writing on a clipboard", name: "Vitaly Gariev", profile: 'https://unsplash.com/@silverkblack', page: 'https://unsplash.com/photos/doctor-writing-on-clipboard-in-office-xDNwySMfR5I' },
  'u-ward-notes-3': { alt: "A smiling nurse in surgical scrubs", name: "EqualStock", profile: 'https://unsplash.com/@equalstock', page: 'https://unsplash.com/photos/a-smiling-woman-in-surgical-attire-YkRpDEdkkRY' },
  'u-ward-notes-4': { alt: "A modern hospital room with an adjustable bed", name: "Irshad Pathan", profile: 'https://unsplash.com/@alrighthospital', page: 'https://unsplash.com/photos/a-modern-hospital-room-with-an-adjustable-bed-3EIraOmufG4' },
  'u-clinical-trial-1': { alt: "Two doctors reviewing results on a tablet", name: "Vitaly Gariev", profile: 'https://unsplash.com/@silverkblack', page: 'https://unsplash.com/photos/two-doctors-looking-at-a-tablet-together-2kopEHjST-g' },
  'u-clinical-trial-2': { alt: "Rows of blood sample tubes with coloured caps in a laboratory rack", name: "Testalize.me", profile: 'https://unsplash.com/@testalizeme', page: 'https://unsplash.com/photos/blood-collection-tubes-in-laboratory-rack-0jE8ynV4mis' },
  'u-clinical-trial-3': { alt: "Blister packs of tablets", name: "Christine Sandu", profile: 'https://unsplash.com/@lenscapewithme', page: 'https://unsplash.com/photos/white-and-blue-medication-pill-blister-pack-jwWtZrm67VI' },
  'u-clinical-trial-4': { alt: "Three researchers in lab coats looking at a tablet", name: "National Cancer Institute", profile: 'https://unsplash.com/@nci', page: 'https://unsplash.com/photos/three-people-in-lab-coats-looking-at-a-tablet-6NMcUDG37Yc' },
  'u-business-plan-1': { alt: "A steel thali with rice, curries and flatbread", name: "fuseviews", profile: 'https://unsplash.com/@fusewiews', page: 'https://unsplash.com/photos/a-metal-tray-topped-with-different-types-of-food-bKmSUcAGrvI' },
  'u-business-plan-2': { alt: "A busy restaurant kitchen with chefs at work", name: "Jimmy Liu", profile: 'https://unsplash.com/@jimmy__liu', page: 'https://unsplash.com/photos/a-dimly-lit-kitchen-with-a-clock-on-the-wall-Rj8LNKgduys' },
  'u-business-plan-3': { alt: "A delivery rider on a scooter in city traffic", name: "Maksym Tymchyk 🇺🇦", profile: 'https://unsplash.com/@maksym_tymchyk', page: 'https://unsplash.com/photos/man-in-black-jacket-riding-motorcycle-jm70AzcV5AQ' },
  'u-business-plan-4': { alt: "A founder presenting a plan at a whiteboard to his team", name: "Austin Distel", profile: 'https://unsplash.com/@austindistel', page: 'https://unsplash.com/photos/three-men-sitting-while-using-laptops-and-watching-man-beside-whiteboard-wD1LRb9OeEo' },
  'u-company-profile-1': { alt: "A CNC machine cutting metal with coolant spray", name: "aluminum Zheng ji", profile: 'https://unsplash.com/@zhengjialuminum', page: 'https://unsplash.com/photos/a-machine-that-is-cutting-a-piece-of-metal-sxtClAGwRck' },
  'u-company-profile-2': { alt: "A factory floor with rows of machines", name: "Shavr IK", profile: 'https://unsplash.com/@shavr', page: 'https://unsplash.com/photos/a-factory-filled-with-lots-of-machines-and-machinery-W62gx659y4M' },
  'u-company-profile-3': { alt: "A dial gauge measuring a machined metal part", name: "Jelifer Maniago", profile: 'https://unsplash.com/@jelly1024', page: 'https://unsplash.com/photos/a-close-up-of-a-pressure-gauge-on-a-table-6PKMewe0Lds' },
  'u-company-profile-4': { alt: "An engineer inspecting parts and writing a report", name: "TECNIC Bioprocess Solutions", profile: 'https://unsplash.com/@tecnic', page: 'https://unsplash.com/photos/a-man-measures-a-metal-component-carefully-EA7QL-GJWRM' },
  'u-about-me-1': { alt: "A student smiling with a laptop on red steps", name: "AMIT RANJAN", profile: 'https://unsplash.com/@am_ranjan', page: 'https://unsplash.com/photos/woman-in-purple-shirt-and-blue-denim-jeans-sitting-on-concrete-bench-3S0Ucv4BDCk' },
  'u-about-me-2': { alt: "A student sitting on a lawn beside a stack of books", name: "Anik Mandal", profile: 'https://unsplash.com/@anikmandal98', page: 'https://unsplash.com/photos/a-person-sitting-on-grass-with-stacks-of-books-0sxfygVgCHY' },
  'u-about-me-3': { alt: "A teacher speaking to students in a classroom", name: "Vitaly Gariev", profile: 'https://unsplash.com/@silverkblack', page: 'https://unsplash.com/photos/teacher-instructing-students-in-a-classroom-lecture-u6OsIM1ZEnk' },
  'u-about-me-4': { alt: "Students studying in a large library", name: "Dominic Kurniawan Suryaputra", profile: 'https://unsplash.com/@d_ks11', page: 'https://unsplash.com/photos/a-large-library-filled-with-lots-of-books-r0U2y0HhdGE' },
  'u-resume-deck-1': { alt: "A professional woman standing in a bright office", name: "LinkedIn Sales Solutions", profile: 'https://unsplash.com/@linkedinsalesnavigator', page: 'https://unsplash.com/photos/woman-in-orange-long-sleeve-shirt-sitting-beside-table-with-macbook-pro-QgYvORVDdd8' },
  'u-resume-deck-2': { alt: "A smiling woman shaking hands across a desk at an interview", name: "Resume Genius", profile: 'https://unsplash.com/@resumegenius', page: 'https://unsplash.com/photos/a-woman-shaking-hands-with-another-woman-sitting-at-a-table-IESB4iFVuzA' },
  'u-resume-deck-3': { alt: "Two colleagues planning at a whiteboard", name: "Kaleidico", profile: 'https://unsplash.com/@kaleidico', page: 'https://unsplash.com/photos/man-wearing-gray-polo-shirt-beside-dry-erase-board-3V8xo5Gbusk' },
  'u-resume-deck-4': { alt: "An analytics dashboard on a laptop screen", name: "Carlos Muza", profile: 'https://unsplash.com/@kmuza', page: 'https://unsplash.com/photos/laptop-computer-on-glass-top-table-hpjSkU2UYSU' },
  'u-festival-of-lights-1': { alt: "Lit clay diyas on a decorated platter", name: "Udayaditya Barua", profile: 'https://unsplash.com/@nookscribe', page: 'https://unsplash.com/photos/lit-oil-lamps-on-decorative-tray-xisPXJqwQkA' },
  'u-festival-of-lights-2': { alt: "A colourful rangoli with a glowing diya", name: "VD Photography", profile: 'https://unsplash.com/@vdphotography', page: 'https://unsplash.com/photos/a-small-candle-is-sitting-on-a-table-CAz5Hxyxd_Q' },
  'u-festival-of-lights-3': { alt: "Hanging garlands of marigold flowers", name: "PhotographyCourse", profile: 'https://unsplash.com/@photographycoursenet', page: 'https://unsplash.com/photos/yellow-and-pink-flower-in-tilt-shift-lens-xXKSbHqzfRQ' },
  'u-festival-of-lights-4': { alt: "A family praying together at a festival puja", name: "CR", profile: 'https://unsplash.com/@cr029', page: 'https://unsplash.com/photos/a-family-sitting-on-the-floor-in-front-of-a-decorated-wall-LvelDKbCeZg' },
  'u-tricolour-1': { alt: "Smiling school children in uniform waving at the camera", name: "Church of the King", profile: 'https://unsplash.com/@cotk_photo', page: 'https://unsplash.com/photos/group-of-children-taking-picture-j9jZSqfH5YI' },
  'u-tricolour-2': { alt: "A marching band parading across a ground", name: "Adrian Hartanto", profile: 'https://unsplash.com/@adriannetwork', page: 'https://unsplash.com/photos/people-playing-drum-on-orange-concrete-floor-during-daytime-YPnu0_V5Ttk' },
  'u-tricolour-3': { alt: "Dancers in traditional costume performing", name: "pavan gupta", profile: 'https://unsplash.com/@cgram2000', page: 'https://unsplash.com/photos/three-woman-performing-traditional-dance-_HzlOHmboSk' },
  'u-tricolour-4': { alt: "Children in uniform sitting at desks in a classroom", name: "Swastik Arora", profile: 'https://unsplash.com/@swastikarora', page: 'https://unsplash.com/photos/a-group-of-young-children-sitting-in-a-classroom-nFx5TuNxz64' },
  'u-year-end-1': { alt: "Colleagues dancing at an office party", name: "Vitaly Gariev", profile: 'https://unsplash.com/@silverkblack', page: 'https://unsplash.com/photos/a-diverse-group-of-colleagues-celebrating-success-in-an-office-Kxo17w7BurY' },
  'u-year-end-2': { alt: "A decorated Christmas tree with wrapped gifts", name: "Francesco Liotti", profile: 'https://unsplash.com/@francesco_liotti', page: 'https://unsplash.com/photos/a-christmas-tree-with-presents-under-it-HQDhVniM0ys' },
  'u-year-end-3': { alt: "Friends raising a toast under string lights", name: "Al Elmes", profile: 'https://unsplash.com/@alelmes', page: 'https://unsplash.com/photos/people-raising-wine-glass-in-selective-focus-photography-ULHxWq8reao' },
  'u-year-end-4': { alt: "Wrapped gifts under a decorated tree", name: "Eugene Zhyvchik", profile: 'https://unsplash.com/@eugenezhyvchik', page: 'https://unsplash.com/photos/assorted-color-gift-box-under-christmas-tree-0O58LvoYdHk' },
  'u-farewell-1': { alt: "Two people hugging at a farewell gathering", name: "Erika Giraud", profile: 'https://unsplash.com/@erikasayssmile', page: 'https://unsplash.com/photos/two-women-hugging-each-other-in-a-room-full-of-people-rsJv_jOaK0I' },
  'u-farewell-2': { alt: "A celebration cake topped with fruit", name: "Michal Mikulec", profile: 'https://unsplash.com/@mikulecmichal', page: 'https://unsplash.com/photos/a-cake-with-fruit-on-top-Ep0guUBbbfQ' },
  'u-farewell-3': { alt: "A person writing a card at a wooden table", name: "Kelly Sikkema", profile: 'https://unsplash.com/@kellysikkema', page: 'https://unsplash.com/photos/a-person-writing-on-a-piece-of-paper-next-to-a-cup-of-coffee-Nv-87ynmdHA' },
  'u-farewell-4': { alt: "Colleagues celebrating in an office", name: "Vitaly Gariev", profile: 'https://unsplash.com/@silverkblack', page: 'https://unsplash.com/photos/diverse-team-celebrating-by-throwing-papers-in-office-c4fyUMzHdVk' },
}

/** Unsplash asks that links back carry the app's name (UTM) */
export const unsplashLink = (url: string) => `${url}${url.includes('?') ? '&' : '?'}utm_source=slidesdone&utm_medium=referral`

/** The credits for a template's own photos, in order, each photographer once. */
export function photoCreditsFor(keys: readonly string[]): PhotoCredit[] {
  const seen = new Set<string>()
  return keys.flatMap((k) => {
    const c = PHOTO_CREDITS[k]
    if (!c || seen.has(c.profile)) return []
    seen.add(c.profile)
    return [c]
  })
}
