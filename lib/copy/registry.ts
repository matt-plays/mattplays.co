/**
 * Every piece of copy the site says for itself, with what it says when
 * nobody has changed it.
 *
 * A case study's words live in its Sanity document. The rest of the site's
 * -- the home page, About, the footer, contact -- were literals in the
 * components that draw them, which is the right place for a default and the
 * wrong place for anything Matt wants to change without a deploy. So they
 * are named here, once, and three things are made from the one list:
 *
 *   - the site reads each by name (lib/copy/server.ts on the server,
 *     components/copy/CopyProvider in a client component) and gets what the
 *     "Site copy" document in Sanity holds, or, where that is empty, the
 *     line below;
 *   - the Studio shows each as a field of that document, grouped by page
 *     (sanity/schemaTypes/siteCopy.ts is generated from this);
 *   - edit mode makes each editable where it stands on the page, and the
 *     save route will write these names and no others (lib/edit/fields.ts).
 *
 * So the words below are defaults, not the last word. Once the document is
 * published, what it holds is what the site says, and changing a line here
 * changes only what a field falls back to when it is cleared.
 *
 * A name is a Sanity field name: letters, digits and underscores, page
 * first. Do not rename one that has shipped -- the document would still
 * hold the old name and the site would fall back to the default without
 * saying so.
 *
 * `kind` is how it is edited: a `line`, `lines` (Return is a line break),
 * or `rich` (paragraphs, with bold, italics and links). `client` marks the
 * ones a client component reads, which are the only ones sent to the
 * browser apart from the page they are drawn on.
 *
 * Not here, on purpose: the nav's items and the footer's link lists (they
 * are routes, not copy), alt text and labels for assistive tech, the
 * heat map's tooltips, page titles and descriptions for search, and the
 * contact form's answers after sending.
 */

/** A run of text and how it is set. */
export type RichSpan = { text: string; strong?: boolean; em?: boolean; href?: string; blank?: boolean };
/** Paragraphs, each a list of runs. */
export type Rich = RichSpan[][];

export type FieldKind = "line" | "lines" | "rich";
type Field = { group: GroupName; title: string; kind: FieldKind; value: string | Rich; client?: true };

export const GROUPS = [
  { name: "home", title: "Home" },
  { name: "about", title: "About" },
  { name: "contact", title: "Contact" },
  { name: "chrome", title: "Footer and pre-footer" },
  { name: "pages", title: "Smaller pages" },
] as const;
export type GroupName = (typeof GROUPS)[number]["name"];

const line = (group: GroupName, title: string, value: string, client?: true): Field => ({
  group,
  title,
  kind: "line",
  value,
  ...(client ? { client } : {}),
});
const lines = (group: GroupName, title: string, value: string, client?: true): Field => ({
  group,
  title,
  kind: "lines",
  value,
  ...(client ? { client } : {}),
});
const rich = (group: GroupName, title: string, value: Rich): Field => ({ group, title, kind: "rich", value });

const link = (text: string, href: string): RichSpan => ({ text, href, blank: /^https?:/.test(href) });

export const FIELDS = {
  /* ---- Home ---------------------------------------------------------- */
  home_hero_headline: line("home", "Hero: headline", "Making brands that look the part"),
  home_hero_tagline: lines("home", "Hero: tagline (two lines)", "System-minded\nwork by Matt Plays"),
  home_hero_quote: lines(
    "home",
    "Hero: pull quote (the line breaks are the design's)",
    "“And that’s when art’s not a luxury.\nIt’s actually sustenance. We need it.\nOkay, well, what is it? Human\ncreativity is nature manifest in us.”",
  ),
  home_intro_headline: line(
    "home",
    "Intro: statement",
    "Bringing an owner/builder mindset to in-house teams and freelance projects",
  ),
  home_intro_status: rich("home", "Intro: status line (a paragraph to a sentence)", [
    [{ text: "Head of brand design at " }, link("Watershed", "https://watershed.com"), { text: "." }],
    [{ text: "Building " }, link("Stake\u00a0&\u00a0Heap", "https://stakeandheap.com"), { text: " on the\u00a0side." }],
  ]),
  home_logos_label: line("home", "Logo row: label", "For world-class tech and lifestyle brands", true),
  home_logo_note_burton: line("home", "Logo row: Burton, on hover", "In-house, 4 years", true),
  home_logo_note_helpscout: line("home", "Logo row: Help Scout, on hover", "In-house, 6 years", true),
  home_logo_note_prana: line("home", "Logo row: prAna, on hover", "Freelance, 2025", true),
  home_logo_note_watershed: line("home", "Logo row: Watershed, on hover", "In-house, 1 year", true),
  home_logo_note_hubspot: line("home", "Logo row: HubSpot, on hover", "In-house, 2 years", true),
  home_proof_quote: line("home", "Proof: quote", "“Having Matt on your team truly is a superpower.”"),
  home_proof_name: line("home", "Proof: who said it", "Linda Eliasen"),
  home_proof_role: line("home", "Proof: their role", "Former VP of Design, Help Scout"),
  home_proof_stat_1_value: line("home", "Proof: figure 1", "7 years"),
  home_proof_stat_1_label: line("home", "Proof: figure 1, line", "of working remote-first as a principal IC and creative director"),
  home_proof_stat_2_value: line("home", "Proof: figure 2", "+42%"),
  home_proof_stat_2_label: line("home", "Proof: figure 2, line", "visitor-to-signup rate after the Help Scout brand evolution"),
  home_proof_stat_3_value: line("home", "Proof: figure 3", "5.8x"),
  home_proof_stat_3_label: line("home", "Proof: figure 3, line", "weekly MQLs vs. baseline during the Watershed Agents launch"),
  home_proof_stat_4_value: line("home", "Proof: figure 4", "+47%"),
  home_proof_stat_4_label: line("home", "Proof: figure 4, line", "branded search, year-over-year after Delight Labs campaign"),
  home_work_title: line("home", "Work carousel: title", "Select work"),
  home_work_year: line("home", "Work carousel: years", "2016 – 26"),
  home_work_tags: line("home", "Work carousel: tags, with commas", "Brand, Web, Art direction, Systems"),
  home_work_description: line(
    "home",
    "Work carousel: description",
    "A highlight reel of recent and notable work across physical and digital applications.",
  ),
  home_work_button: line("home", "Work carousel: button", "See more"),
  home_feature_1_leadin: line("home", "Feature 1: lead-in", "Celebrating home"),
  home_feature_1_statement: line("home", "Feature 1: continues", "with a new ecomm business launching in 2027"),
  home_feature_2_leadin: line("home", "Feature 2: lead-in", "Accelerating the climate economy"),
  home_feature_2_statement: line("home", "Feature 2: continues", "by bringing Watershed to life online, at events, and out-of-home"),
  home_feature_3_leadin: line("home", "Feature 3: lead-in", "Humanizing AI customer support"),
  home_feature_3_statement: line("home", "Feature 3: continues", "on Help Scout’s marketing site (and beyond)"),
  home_feature_4_leadin: line("home", "Feature 4: lead-in", "Shipping snow skateboards"),
  home_feature_4_statement: line("home", "Feature 4: continues", "worldwide for over a decade after co-founding Icon Snowskates"),
  home_feature_5_leadin: line("home", "Feature 5: lead-in", "Creating expressive systems"),
  home_feature_5_statement: line("home", "Feature 5: continues", "and seasonal identities for the legendary Burton Snowboards"),
  home_feature_6_leadin: line("home", "Feature 6: lead-in", "Making a day our own"),
  home_feature_6_statement: line("home", "Feature 6: continues", "with an identity for a wedding in Lancaster, PA"),
  home_feature_7_leadin: line("home", "Feature 7: lead-in", "Ringing in the holidays"),
  home_feature_7_statement: line("home", "Feature 7: continues", "with an illustration and type library for prAna"),
  home_ring_headline: line("home", "Ring: headline", "Keep a good thing going", true),
  home_ring_button: line("home", "Ring: button", "See more work", true),

  /* ---- About --------------------------------------------------------- */
  about_title: line("about", "Page title", "About"),
  about_statement: line(
    "about",
    "Bio: statement",
    "New England-based designer with a thing for skateboarding, rock climbing, and chicken parm’",
  ),
  about_bio: rich("about", "Bio: paragraphs", [
    [
      {
        text: "I’m Matt Plays. I make brands that look the part and live up to their missions. I’ve spent over a decade in-house at category-defining brands like HubSpot, ",
      },
      link("Burton", "/work/burton-seasonal-identities"),
      { text: ", " },
      link("Help Scout", "/work/help-scout-brand-evolution"),
      { text: ", and now " },
      link("Watershed", "/work/watershed"),
      { text: "." },
    ],
    [
      {
        text: "Well-made brands create virtuous cycles. They communicate a product’s value, deliver on the promise, and earn trust along the way. My design practice is all about making those stars align.",
      },
    ],
    [
      {
        text: "Right now, I’m finding fun in emerging technologies, playing with juxtapositions (like art and science), and bouncing from one medium to another.",
      },
    ],
    [
      { text: "Away from the desk, I stay curious and inspired by music, art, and " },
      link("getting outside", "/work/acadia-type-hike"),
      { text: ". Most days, you can find me " },
      link("tinkering on a project", "/work/the-island-of-misfit-work"),
      {
        text: " or being comfy at home with my wife and two cats. Hopefully basking in the sun to good tunes. See you out there.",
      },
    ],
  ]),
  about_values_label: line("about", "Values: heading", "Values"),
  about_experience_label: line("about", "Experience: heading", "Experience"),
  about_press_label: line("about", "Press: heading", "Press and mentions"),
  about_colophon_label: line("about", "Colophon: heading", "Colophon"),
  about_colophon: rich("about", "Colophon: paragraphs", [
    [
      { text: "This site is typeset in four typefaces. " },
      link("Universal Sans Display", "https://universalsans.com/"),
      { text: " does most of the talking, from the headlines down to the body copy. " },
      link("FK Grotesk Mono", "https://fonts.floriankarsten.com/fk-grotesk"),
      { text: " handles the small stuff: labels, dates, and metadata. " },
      link("Spezia Extended Bold", "https://www.luzi-type.ch/spezia"),
      { text: " shows up as an all-caps label face, and " },
      link("Tiempos Text", "https://klim.co.nz/retail-fonts/tiempos-text/"),
      { text: " steps in whenever someone is being quoted." },
    ],
    [
      {
        text: "The design foundation is MPDS, my personal design system and token library. Layouts and components were designed by hand in ",
      },
      link("Figma", "https://figma.com/"),
      { text: " and built in " },
      link("Next.js 16", "https://nextjs.org/"),
      { text: " with React 19, and most of the motion is plain CSS. Case studies and blog posts live in " },
      link("Sanity", "https://www.sanity.io/"),
      { text: ", the logo row is balanced by Logo Soup, and the newsletter runs through " },
      link("Kit", "https://kit.com/"),
      { text: ". The site is hosted on " },
      link("Vercel", "https://vercel.com/"),
      { text: " and was developed with " },
      link("Claude Code", "https://claude.com/claude-code"),
      { text: "." },
    ],
  ]),

  /* ---- Contact ------------------------------------------------------- */
  contact_title: line("contact", "Page title", "Contact"),
  contact_subhead: line(
    "contact",
    "Under the title",
    "Got a brand to build, a site to shape, or a sidequest in mind? Fill in the form, or write to me directly — whichever’s easier.",
  ),
  contact_direct: line("contact", "Before the email address", "Or skip the form:"),
  contact_services_label: line("contact", "Services: heading", "Services"),
  contact_approach_label: line("contact", "Approach: heading", "Approach"),
  contact_work_title: line("contact", "Work: heading", "Work"),
  contact_work_button: line("contact", "Work: button", "See all"),
  contact_form_legend: line("contact", "Form: over the chips", "I’m looking for", true),
  contact_form_newsletter: line("contact", "Form: newsletter checkbox", "Send me “One Cool Thing,” my monthly newsletter", true),
  contact_form_send: line("contact", "Form: button", "Send", true),
  contact_form_note: line("contact", "Form: under the button", "It lands in my inbox. I read every one.", true),

  /* ---- Footer and pre-footer ---------------------------------------- */
  prefooter_next: line("chrome", "Pre-footer: first headline", "What’s next?", true),
  prefooter_beginning: line("chrome", "Pre-footer: second headline", "This feels more like a beginning", true),
  prefooter_work_button: line("chrome", "Pre-footer: work button", "See more work", true),
  prefooter_contact_button: line("chrome", "Pre-footer: contact button", "Get in touch", true),
  footer_newsletter_label: line(
    "chrome",
    "Newsletter: label",
    "Stay up to date with my monthly newsletter, “One Cool Thing”",
    true,
  ),
  footer_newsletter_placeholder: line("chrome", "Newsletter: in the empty field", "Drop your email address here", true),
  footer_newsletter_button: line("chrome", "Newsletter: button", "Subscribe", true),
  footer_connect_title: line("chrome", "Links: first column", "Connect", true),
  footer_explore_title: line("chrome", "Links: second column", "Explore", true),
  footer_follow_title: line("chrome", "Links: third column", "Follow", true),
  footer_signoff: line("chrome", "Sign-off", "made remotely in new england"),

  /* ---- Smaller pages ------------------------------------------------- */
  work_title: line("pages", "Work: page title", "Select work"),
  changelog_title: line("pages", "Changelog: page title", "Changelog"),
  changelog_empty: line("pages", "Changelog: when there is nothing", "Nothing here yet."),
} as const satisfies Record<string, Field>;

export type FieldKey = keyof typeof FIELDS;

/**
 * The lists: rows of the same few fields, which the Studio can add to, take
 * from and reorder, and edit mode can change a word of. A row from Sanity
 * carries a `_key`, which is how edit mode says which one it means; a row
 * from here has none, so the defaults are not editable on the page until
 * the document exists (lib/copy/seed.ts makes it, with these in it).
 */
export type ListField = { name: string; title: string; kind: "line" | "lines" | "url" | "flag" };

type List = { group: GroupName; title: string; fields: readonly ListField[]; rows: readonly Record<string, unknown>[] };

const f = (name: string, title: string, kind: ListField["kind"] = "line"): ListField => ({ name, title, kind });

export const LISTS = {
  about_values: {
    group: "about",
    title: "Values",
    fields: [f("title", "Value"), f("body", "Body", "lines"), f("color", "Marker colour (a project's)")],
    rows: [
      { color: "#D9CAE5", title: "Work wherever", body: "Good work happens anywhere. With the right remote environment, people can find focus, foster real connection, and do their best work." },
      { color: "#C4A25F", title: "Sweat the delivery", body: "Follow through on craft, from creative direction right down to production cuts. It matters most wherever work comes\u00a0to\u00a0life." },
      { color: "#FF957A", title: "Bring your whole self", body: "Tap into your own experiences & perspectives and be curious about what others bring to the table. Projects are better when woven." },
      { color: "#9CB1B4", title: "Create a safe space", body: "The best work comes out of rooms where it’s okay to be wrong before you’re right. Build that room—for you and for\u00a0others." },
      { color: "#E6D2A2", title: "Trust the process", body: "Process creates room for discovery. Even the most complex projects become possible by breaking things up into manageable chunks." },
      { color: "#BEB0BF", title: "Take the scenic route", body: "You really gotta make room for play. The\u00a0better ideas show up when you’re holding on loosely enough for a\u00a0happy accident to happen." },
    ],
  },
  about_experience: {
    group: "about",
    title: "Experience",
    fields: [f("years", "Years"), f("company", "Company"), f("role", "Role"), f("location", "Where")],
    rows: [
      { years: "2026 – Present", company: "Watershed", role: "Principal Brand Designer", location: "Remote" },
      { years: "2022 – 25", company: "Help Scout", role: "Creative Director", location: "Remote" },
      { years: "2022", company: "Thrive Global", role: "Staff Designer → Creative Director", location: "Remote" },
      { years: "2019 – 21", company: "Help Scout", role: "Senior Brand Designer → Lead Brand Designer", location: "Remote" },
      { years: "2015 – 19", company: "Burton Snowboards", role: "Digital Designer → Lead Designer", location: "Burlington, VT" },
      { years: "2012 – 15", company: "HubSpot", role: "Design & Video Associate", location: "Cambridge, MA" },
      { years: "2008 – 20", company: "Icon Snowskates", role: "Co-founder & Creative Lead", location: "New England" },
      { years: "2006 – Present", company: "Freelance & self-directed work", role: "Designer & Art Director", location: "New England" },
    ],
  },
  about_press: {
    group: "about",
    title: "Press and mentions",
    fields: [
      f("label", "Title"),
      f("note", "Note"),
      f("source", "Source"),
      f("href", "Link", "url"),
      f("gone", "The page no longer exists", "flag"),
    ],
    rows: [
      { source: "Personal", href: "https://www.a1.gallery/website/sarah-matt", label: "A1 Gallery", note: "Sarah & Matt wedding site" },
      { source: "Personal", href: "https://workspaces.xyz/p/503-matt-plays", label: "Workspaces Desk Setup", note: "Hopkinton, MA office" },
      { source: "Personal", href: "https://thelist.thenounproject.com/thelist/matt-plays", label: "Noun Project’s The List", note: "Best Designers of 2024" },
      { source: "Help Scout", href: "https://www.typewolf.com/site-of-the-day/help-scout-2023", label: "Typewolf Site of the Day", note: "helpscout.com" },
      { source: "Help Scout", href: "https://www.navbar.gallery/navbar/help-scout", label: "Navbar Gallery", note: "helpscout.com navigation" },
      { source: "Personal", href: "https://www.killerportfolio.com/by/matt-plays", label: "Killer Portfolio", note: "mattplays.co" },
      { source: "Help Scout", href: "https://insidemarketingdesign.co/at/help-scout", label: "Inside Marketing Design at Help Scout", note: "Podcast" },
      { source: "Help Scout", href: "https://www.typewolf.com/site-of-the-day/in-the-works", label: "Typewolf Site of the Day", note: "In the Works blog" },
      { source: "Help Scout", href: "https://onepagelove.com/against-the-grain", label: "One Page Love", note: "Against the Grain series" },
      { source: "Help Scout", href: "https://youtu.be/MgM7Lad8TNw", label: "Figma Remote Design Critiques", note: "Talk" },
      { source: "Type Hike", href: "http://typehike.com/exhibitions/", label: "Poler Portland & Laguna Exhibits", note: "Exhibit" },
      { source: "Type Hike", href: "https://www.fastcodesign.com/3064964/60-designers-create-posters-for-their-favorite-national-parks", label: "Fast Company Design", note: "Feature" },
      { source: "Type Hike", href: "http://gearpatrol.com/2016/10/27/type-hike-national-parks-posters/", label: "Gear Patrol", note: "Feature" },
      { source: "Type Hike", href: "https://huckberry.com/store/type-hike", label: "Huckberry", note: "Feature" },
      { source: "Type Hike", href: "http://www.typeroom.eu/article/type-hike-typography-service-great-wide-usa-nature", label: "Typeroom", note: "Feature" },
      { source: "Type Hike", href: "http://typehike.com/exhibitions/2017/4/26/rei", label: "REI", note: "Feature" },
      { source: "Icon Snowskates", gone: true, label: "Honorable Mention on The Berrics" },
      { source: "Icon Snowskates", href: "http://www.webdesign-inspiration.com/web-design/iconsnowskates-com-20500", label: "Webdesign Inspiration", note: "Feature" },
      { source: "Icon Snowskates", href: "https://ecomm.design/site/icon-snowskates/", label: "eComm Design", note: "Feature" },
      { source: "Icon Snowskates", gone: true, label: "The Chive" },
    ],
  },
  contact_services: {
    group: "contact",
    title: "Services",
    fields: [f("title", "Service"), f("body", "Body", "lines")],
    rows: [
      { title: "Brand identity", body: "Logos, type, color, and the\u00a0system that ties them together. Built to look the\u00a0part on day one\u00a0— and hold up for years after." },
      { title: "Art direction", body: "Setting the\u00a0tone for a\u00a0campaign, a\u00a0launch, or a\u00a0shoot. Then sweating the\u00a0delivery, right down to production\u00a0cuts." },
      { title: "Web design", body: "Marketing sites and portfolios, designed in Figma and built for real. Expressive up front, systematic underneath." },
      { title: "Design systems", body: "Components, tokens, and guidelines that help a team go deeper and faster. Less reinventing, more making." },
    ],
  },
  contact_approach: {
    group: "contact",
    title: "Approach",
    fields: [f("title", "Heading"), f("body", "Body", "lines")],
    rows: [
      { title: "A point of view", body: "I’ll bring opinions, ask the obvious questions, and stay curious about what you bring to the table. Projects are better when\u00a0woven." },
      { title: "Systems underneath", body: "The fun part up top, the\u00a0sturdy part below. Every project leaves with the\u00a0tools to keep it going\u00a0— with or without\u00a0me." },
      { title: "Start to finish", body: "From the\u00a0first direction doc to the\u00a0last export. It matters most wherever the\u00a0work comes to life, so that’s where I\u00a0stay." },
    ],
  },
} as const satisfies Record<string, List>;

export type ListKey = keyof typeof LISTS;

/** The one document all of it is kept in, and its type. */
export const SITE_COPY_ID = "siteCopy";
export const SITE_COPY_TYPE = "siteCopy";
