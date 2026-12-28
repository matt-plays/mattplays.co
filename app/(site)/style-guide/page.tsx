import type { Metadata } from "next";
import Button from "@/components/Button";
import Checkbox, { Chip } from "@/components/Checkbox";
import CopyLink from "@/components/CopyLink";
import FeatureRow from "@/components/FeatureRow";
import IconButton, { CheckIcon } from "@/components/IconButton";
import LineField from "@/components/LineField";
import TextRow from "@/components/TextRow";

export const metadata: Metadata = {
  title: "Style Guide",
  openGraph: { title: "Style Guide" },
  twitter: { title: "Style Guide" },
};

/*
 * The four roles defined in Figma, plus blockquote, each across the sizes the
 * library actually publishes for that role.
 */
const TYPE_ROLES = [
  {
    name: "Headline",
    className: "headline",
    spec: "Universal Sans Display 400 \u00b7 112.5% \u00b7 optical tracking",
    sample: "Design that earns its keep",
    sizes: [
      "2xs", "xs", "sm", "md", "lg", "xl", "2xl", "3xl",
      "4xl", "5xl", "6xl", "7xl", "8xl", "9xl", "10xl", "11xl",
    ],
  },
  {
    name: "Text",
    className: "text",
    spec: "Universal Sans Display 400 \u00b7 162.5% \u00b7 2% tracking",
    sample:
      "Body copy sits at a generous 162.5% leading so long passages stay readable at any step on the ramp.",
    sizes: ["2xs", "xs", "sm", "md", "lg", "xl", "2xl", "3xl"],
  },
  {
    name: "Mono",
    className: "mono",
    spec: "FK Grotesk Mono Regular \u00b7 162.5% \u00b7 0% tracking",
    sample: "Credits, metadata, and captions \u2014 2026",
    sizes: ["2xs", "xs", "sm", "md", "lg", "xl", "2xl", "3xl"],
  },
  {
    name: "Overline",
    className: "overline",
    spec: "Spezia Extended Bold \u00b7 112.5% \u00b7 12% tracking \u00b7 uppercase",
    sample: "Selected work",
    sizes: ["2xs", "xs", "sm", "md", "lg", "xl", "2xl", "3xl", "4xl"],
  },
  {
    name: "Quote (defined, not yet in use)",
    className: "quote",
    spec: "Tiempos Text Regular \u00b7 112.5% \u00b7 -3% tracking",
    sample: "\u201cThe best interface is the one you never notice.\u201d",
    sizes: ["2xl", "3xl", "4xl", "5xl", "6xl", "7xl", "8xl"],
  },
] as const;

/*
 * The working set: nine sizes, and the thirteen styles built on them. This is
 * the same list, in the same order, as the "Type · Working set" frame in
 * the Figma file. `size` is the alias the style takes its size from; `step`
 * is the ramp step that alias points at today.
 */
const WORKING_SIZES = [
  { name: "display", step: "10xl", px: "96 / 70 / 44" },
  { name: "title-lg", step: "7xl", px: "48 / 40 / 32" },
  { name: "title-md", step: "6xl", px: "42 / 35 / 28" },
  { name: "title-sm", step: "4xl", px: "32 / 27 / 22" },
  { name: "title-xs", step: "xl", px: "21 / 18 / 16" },
  { name: "body-lg", step: "2xl", px: "24 / 21 / 18" },
  { name: "body-md", step: "xl", px: "21 / 18 / 16" },
  { name: "body-sm", step: "lg", px: "18 / 16 / 14" },
  { name: "body-xs", step: "md", px: "16 / 15 / 13" },
  { name: "label", step: "xs", px: "12 / 11 / 10" },
  { name: "micro", step: "2xs", px: "10 / 9 / 8" },
] as const;

const BODY_SAMPLE =
  "Rock Dove is expert-led and humble. Along with Wide Awake Studio, we crafted a brand package that captures an approachable, strength-forward vibe.";

/** Headlines, the subhead and quotes balance their lines; the rest wrap pretty. */
const BALANCED = new Set<string>([
  "site-display",
  "site-title-lg",
  "site-title-md",
  "site-title-sm",
  "site-title-xs",
  "site-subhead",
  "site-quote-lg",
  "site-quote-sm",
]);

const WORKING_STYLES = [
  { className: "site-display", figma: "Site/Display", size: "display", use: "The one big line on a page.", sample: "Making brands that look the part" },
  { className: "site-title-lg", figma: "Site/Title/Large", size: "title-lg", use: "Section statements, stat figures.", sample: "Bringing an owner/builder mindset to in-house teams" },
  { className: "site-title-md", figma: "Site/Title/Medium", size: "title-md", use: "Section and page titles.", sample: "Select work" },
  { className: "site-title-sm", figma: "Site/Title/Small", size: "title-sm", use: "Names, card titles, small headings.", sample: "Linda Eliasen" },
  { className: "site-title-xs", figma: "Site/Title/xs", size: "title-xs", use: "The smallest title: the subhead's size, set tight.", sample: "What we made" },
  { className: "site-subhead", figma: "Site/Subhead", size: "body-md", use: "Short lead-ins beside a title.", sample: "Brand identity for a new studio in Brooklyn, NY built around inclusivity and approachable strength training" },
  { className: "site-body-lg", figma: "Site/Body/Large", size: "body-lg", use: "Opening paragraphs.", sample: BODY_SAMPLE },
  { className: "site-body-md", figma: "Site/Body/Medium", size: "body-md", use: "Running copy.", sample: BODY_SAMPLE },
  { className: "site-body-sm", figma: "Site/Body/Small", size: "body-sm", use: "Supporting copy, descriptions.", sample: BODY_SAMPLE },
  { className: "site-body-xs", figma: "Site/Body/Extra Small", size: "body-xs", use: "The smallest copy: notes, fine detail.", sample: BODY_SAMPLE },
  { className: "site-label", figma: "Site/Label/Mono", size: "label", use: "Tags, metadata, captions, nav.", sample: "2025 · Web · Brand · Art direction" },
  { className: "site-label-caps", figma: "Site/Label/Caps", size: "label", use: "Overlines and section labels.", sample: "Case study" },
  { className: "site-micro", figma: "Site/Micro", size: "micro", use: "The smallest credit lines.", sample: "Former VP of Design, Help Scout" },
  { className: "site-quote-lg", figma: "Site/Quote/Large", size: "9xl", use: "The testimonial that stands alone.", sample: "“Having Matt on your team truly is a superpower.”" },
  { className: "site-quote-sm", figma: "Site/Quote/Small", size: "title-md", use: "A quote inside a page or a collage.", sample: "“We often record our meetings to share out for attendees who are unable to attend.”" },
] as const;

const BUTTON_SIZES = ["sm", "md", "lg", "xl", "2xl"] as const;

/* The semantic tokens from theme.css, grouped as they are defined. */
const COLOR_GROUPS = [
  {
    name: "Surface",
    tokens: ["--surface-page", "--surface-raised", "--surface-sunken", "--surface-inset", "--surface-inverse"],
  },
  {
    name: "Content",
    tokens: ["--content-primary", "--content-secondary", "--content-muted", "--content-inverse"],
  },
  { name: "Border", tokens: ["--border-subtle", "--border-strong"] },
  { name: "Accent", tokens: ["--accent", "--accent-hover", "--surface-accent", "--highlight"] },
] as const;

export default function StyleGuidePage() {
  return (
    <>
      <div className="style-guide-typography">
        <div className="container-width w-container">
          <div className="spacer-l"></div>
          {/* The mode switch used to live here; it is in the nav now, and two
              copies would disagree — neither watches the other's clicks. */}
          <div className="overline size-sm">Portfolio Core 2026</div>
          <div className="spacer-xs"></div>
          <p className="text size-lg" style={{ maxWidth: "60ch" }}>
            Four roles, one shared size ramp. Every value here is ported from the Figma library;
            sizes interpolate between the Mobile and Desktop modes of the <code>metrics</code>{" "}
            collection, so resize the window to see each step move.
          </p>
          <div className="spacer-l"></div>

          {/* ---------------- Working set ---------------- */}
          <section style={{ marginBottom: "var(--space-xl)" }}>
            <div className="site-label-caps">Working set</div>
            <div className="spacer-xs"></div>
            <p className="site-body-sm" style={{ maxWidth: "60ch", color: "var(--content-muted)" }}>
              Nine sizes carry the type. Each is an alias onto one step of the ramp, and each style
              below takes its size from one of them, so there is a size to reach for when you need
              the number and a style when you need the thing it is for. Re-point an alias in{" "}
              <code>typography.css</code> and every style on it follows.
            </p>
            <div className="spacer-m"></div>

            <div className="site-label" style={{ color: "var(--content-muted)" }}>
              Sizes &middot; alias &rarr; step &middot; desktop / tablet / mobile
            </div>
            <div className="spacer-xs"></div>
            {WORKING_SIZES.map((size) => (
              <div
                key={size.name}
                style={{
                  display: "grid",
                  gridTemplateColumns: "12rem 8rem 10rem 1fr",
                  gap: "var(--space-xs)",
                  alignItems: "baseline",
                  padding: "var(--space-xs) 0",
                  borderTop: "1px solid var(--border-subtle)",
                }}
              >
                <div className="site-label">--site-{size.name}</div>
                <div className="site-label" style={{ color: "var(--content-muted)" }}>--text-{size.step}</div>
                <div className="site-label">{size.px}</div>
                <div className="headline" style={{ fontSize: `var(--site-${size.name})`, lineHeight: 1 }}>
                  Aa
                </div>
              </div>
            ))}
            <div className="spacer-l"></div>

            <div className="site-label" style={{ color: "var(--content-muted)" }}>
              Styles &middot; class &middot; Figma style &middot; built on &middot; wrap
            </div>
            <div className="spacer-xs"></div>
            {WORKING_STYLES.map((style) => (
              <div
                key={style.className}
                style={{
                  display: "grid",
                  gridTemplateColumns: "minmax(0, 1fr) minmax(0, 3fr)",
                  gap: "var(--space-s)",
                  alignItems: "start",
                  padding: "var(--space-s) 0",
                  borderTop: "1px solid var(--border-subtle)",
                }}
              >
                <div>
                  <div className="site-label">.{style.className}</div>
                  <div className="site-label" style={{ color: "var(--content-muted)" }}>{style.figma}</div>
                  <div className="site-label" style={{ color: "var(--content-muted)" }}>
                    {/* The large quote sits on a ramp step, not a named size. */}
                    {style.size === "9xl" ? "--text-9xl" : `--site-${style.size}`}
                  </div>
                  <div className="site-label" style={{ color: "var(--content-muted)" }}>
                    wrap: {BALANCED.has(style.className) ? "balance" : "pretty"}
                  </div>
                  <div className="site-label" style={{ color: "var(--content-muted)" }}>{style.use}</div>
                </div>
                <div className={style.className} style={{ margin: 0 }}>{style.sample}</div>
              </div>
            ))}
            <div className="spacer-m"></div>
            <p className="site-label" style={{ color: "var(--content-muted)", maxWidth: "70ch" }}>
              Outside the set: 16 (buttons, default text, mono) and 14 (most tags and metadata).
              Nothing has been moved off them yet. The full ramp follows, for one-offs.
            </p>
          </section>

          {TYPE_ROLES.map((role) => (
            <section key={role.name} style={{ marginBottom: "var(--space-xl)" }}>
              <div className="mono size-xs" style={{ color: "var(--content-muted)" }}>
                {role.name} &middot; {role.spec}
              </div>
              <div className="spacer-xs"></div>
              {role.sizes.map((size) => (
                <div
                  key={size}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "5rem 1fr",
                    gap: "var(--space-xs)",
                    alignItems: "baseline",
                    padding: "var(--space-xs) 0",
                    borderTop: "1px solid var(--color-clay-400)",
                  }}
                >
                  <div className="mono size-2xs" style={{ color: "var(--content-muted)" }}>{size}</div>
                  <div className={`${role.className} size-${size}`}>{role.sample}</div>
                </div>
              ))}
            </section>
          ))}

          {/* ---------------- Buttons ---------------- */}
          <section style={{ marginBottom: "var(--space-xl)" }}>
            <div className="overline size-sm">Buttons</div>
            <div className="spacer-xs"></div>
            <p className="text size-lg" style={{ maxWidth: "60ch" }}>
              Pill-shaped, in a solid and an outline variant. Geometry is set in{" "}
              <code>em</code>, so the size classes resize the whole control. A solid button is
              the inverse of the page it sits on, which is what keeps both variants correct in
              either mode.
            </p>
            <div className="spacer-s"></div>

            {([
              ["Solid", "solid"],
              ["Outline", "outline"],
            ] as const).map(([label, variant]) => (
              <div key={variant} style={{ marginBottom: "var(--space-m)" }}>
                <div className="mono size-xs" style={{ color: "var(--content-muted)" }}>{label}</div>
                <div className="spacer-xs"></div>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "var(--space-xs)",
                    alignItems: "center",
                  }}
                >
                  {BUTTON_SIZES.map((size) => (
                    <Button key={size} variant={variant} size={size} arrow>
                      See what&rsquo;s new
                    </Button>
                  ))}
                </div>
                <div className="spacer-xs"></div>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "var(--space-xs)",
                    alignItems: "center",
                  }}
                >
                  <Button variant={variant}>No arrow</Button>
                  <Button variant={variant} arrow href="#buttons">
                    As a link
                  </Button>
                  <Button variant={variant} disabled>
                    Disabled
                  </Button>
                </div>
              </div>
            ))}
          </section>

          {/* ---------------- Icon buttons ---------------- */}
          <section style={{ marginBottom: "var(--space-xl)" }}>
            <div className="overline size-sm">Icon buttons</div>
            <div className="spacer-xs"></div>
            <p className="text size-lg" style={{ maxWidth: "60ch" }}>
              The same button in a circular, icon-only shape — 12px around a 20px icon, which
              makes a 44px control. It reads from the same <code>--button-*</code> tokens as the
              pill above, so the two can never drift apart in colour. Being icon-only, every
              interactive form requires a label.
            </p>
            <div className="spacer-s"></div>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "var(--space-xs)",
                alignItems: "center",
              }}
            >
              <IconButton variant="solid" label="Solid icon button" />
              <IconButton variant="secondary" label="Secondary icon button" />
              <IconButton variant="outline" label="Outline icon button" />
              <IconButton variant="outline" label="As a link" href="#icon-buttons" />
              <IconButton variant="solid" label="Disabled icon button" disabled />
              <IconButton variant="outline" size="sm" label="Small icon button" />
              <IconButton decorative variant="recessed" size="xs">
                <CheckIcon />
              </IconButton>
            </div>
          </section>

          {/* ---------------- Semantic colour ---------------- */}
          <section style={{ marginBottom: "var(--space-xl)" }}>
            <div className="overline size-sm">Semantic colour</div>
            <div className="spacer-xs"></div>
            <p className="text size-lg" style={{ maxWidth: "60ch" }}>
              What each colour is <em>for</em>, not what it looks like. Every swatch below is
              reading its live value, so flipping the mode in the nav repaints this whole
              section.
            </p>
            <div className="spacer-s"></div>

            {COLOR_GROUPS.map((group) => (
              <div key={group.name} style={{ marginBottom: "var(--space-m)" }}>
                <div className="mono size-xs" style={{ color: "var(--content-muted)" }}>{group.name}</div>
                <div className="spacer-xs"></div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(11rem, 1fr))",
                    gap: "var(--space-xs)",
                  }}
                >
                  {group.tokens.map((token) => (
                    <div key={token}>
                      <div
                        style={{
                          height: "4rem",
                          borderRadius: "0.5rem",
                          background: `var(${token})`,
                          border: "1px solid var(--border-subtle)",
                        }}
                      />
                      <div className="mono size-2xs" style={{ marginTop: "0.5rem" }}>
                        {token}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </section>
        </div>
      </div>
      <div className="section-padding">
        <div className="container-width w-container">
          <div className="w-layout-grid grid-globalgrid">
            <div
              id="w-node-a21aa5a4-50e6-0517-aef1-751e4529e3a5-119d1176"
              className="utility-colorhuecolumn"
            >
              <div className="clay-50"></div>
              <div className="clay-100"></div>
              <div className="clay-200"></div>
              <div className="div-block-15"></div>
              <div className="div-block-14"></div>
              <div className="div-block-13"></div>
              <div className="div-block-12"></div>
              <div className="div-block-11"></div>
              <div className="div-block-10"></div>
              <div className="clay-900"></div>
            </div>
          </div>
        </div>
        <div className="spacer-xl"></div>
      </div>

      {/* ---------------- Form fields ----------------
          The line field and what goes with it on the contact page. */}
      <div className="container-width w-container">
        <div className="overline size-sm">Form fields</div>
        <div className="spacer-xs"></div>
        <p className="text size-lg" style={{ maxWidth: "60ch" }}>
          The line field is only a line. Its label stands in the field until
          there is something to say, then draws back and goes up out of the
          way. Click into one to see it move.
        </p>
        <div className="spacer-s"></div>
        <div className="contact-form">
          <div className="contact-form__fields">
            <LineField label="Resting" name="sg-resting" />
            <LineField label="Filled" name="sg-filled" defaultValue="Matt Plays" />
            <LineField
              label="Error"
              name="sg-error"
              defaultValue="matt@"
              error="That doesn’t look like an email address."
            />
            <LineField label="Disabled" name="sg-disabled" disabled />
          </div>
          <LineField multiline label="Multiline: grows as you write" name="sg-multiline" />
          <div className="contact-form__chips">
            <Chip name="sg-chip" value="1">
              Chip
            </Chip>
            <Chip name="sg-chip" value="2" defaultChecked>
              Chosen
            </Chip>
            <Chip name="sg-chip" value="3" disabled>
              Disabled
            </Chip>
          </div>
          <Checkbox name="sg-checkbox">Checkbox</Checkbox>
          <p className="site-label" style={{ margin: 0 }}>
            <CopyLink value="matt@mattplays.co" href="mailto:matt@mattplays.co">
              Copy link: point at it, then click
            </CopyLink>
          </p>
        </div>
        <div className="spacer-xl"></div>
      </div>

      {/* ---------------- Page sections ----------------
          FeatureRow and TextRow render at full page width, so they sit
          outside the typography container above to show their real geometry.
          Images are stand-ins; what is being shown is the grid. */}
      <div className="container-width w-container">
        <div className="overline size-sm">Page sections</div>
        <div className="spacer-xs"></div>
        <p className="text size-lg" style={{ maxWidth: "60ch" }}>
          The rows the 2026 home page stacks below its hero. Both are page-width
          and carry their own rhythm, so a page is a list of them.
        </p>
        <div className="spacer-l"></div>
      </div>

      <TextRow>
        The system is a flexible component library that enables adaptability while
        personalizing every digital touchpoint
      </TextRow>

      <FeatureRow
        layout="large-right"
        items={[
          {
            leadIn: "Celebrating home",
            statement: "with a new ecomm business selling physical goods",
            image: { src: "/images/ITW-Intro-07.webp" },
          },
          {
            leadIn: "Humanizing AI customer support",
            statement: "on Help Scout’s marketing site (and beyond)",
            image: { src: "/images/HelpScout-PrimaryVisual.webp" },
          },
        ]}
      />
      <FeatureRow
        layout="large-left"
        items={[
          {
            leadIn: "Building delight",
            statement: "into every corner of a support product",
            image: { src: "/images/HelpScout-DelightLabs-Lobster.webp" },
          },
          {
            leadIn: "A brand board",
            statement: "that the whole team can build from",
            image: { src: "/images/hs-atg-brandboard.webp" },
          },
        ]}
      />
      <FeatureRow
        layout="20-col"
        items={[
          {
            leadIn: "One piece",
            statement: "over twenty columns from the third, sixteen to nine",
            image: { src: "/images/HelpScout-PrimaryVisual.webp" },
          },
        ]}
      />

      <div className="style-guide">
        <div className="style-guide-animation p-bottom-l">
          <div className="container-width w-container">
            <div className="w-layout-grid grid-12">
              <div
                id="w-node-_23f84df3-f1c6-6b0d-38d4-8e4ca97496d2-119d1176"
                className="image-wrapper img-border-radius"
              >
                <img
                  src="/images/hs-atg-brandboard.webp"
                  loading="lazy"
                  decoding="async"
                  alt=""
                  className="animation-image-zoom"
                />
              </div>
              <div
                id="w-node-_23f84df3-f1c6-6b0d-38d4-8e4ca97496d4-119d1176"
                className="image-wrapper img-border-radius animation-viewport-fade"
              >
                <img src="/images/hs-atg-brandboard.webp" loading="lazy" decoding="async" alt="" />
              </div>
              <div
                id="w-node-_3fe1a0f2-9079-9998-3cfe-67cd854e25d2-119d1176"
                className="img-border-radius"
              >
                <img src="/images/hs-atg-brandboard.webp" loading="lazy" decoding="async" alt="" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
