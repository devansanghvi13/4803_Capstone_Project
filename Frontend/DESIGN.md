---
name: Stocksavvy
description: Clearer daily planning for independent food businesses.
colors:
  blue: "#7892c3"
  blue-hover: "#8fa7d0"
  blue-display: "#617eaf"
  blue-heading: "#647eab"
  blue-surface: "#eaf0f8"
  focus: "#425f96"
  ink: "#25354a"
  ink-hover: "#3b4f6b"
  button-ink: "#15283e"
  peach: "#efc7ad"
  peach-art: "#f4dfcd"
  peach-context: "#fbefe5"
  context-ink: "#75533d"
  paper: "#fffefa"
  white: "white"
  muted: "#586579"
  line: "#d9dfe5"
  soft-surface: "#f7f8fa"
  tag-surface: "#f1f3f6"
typography:
  display:
    fontFamily: "Manrope, sans-serif"
    fontSize: "clamp(48px, 4.65vw, 68px)"
    fontWeight: 650
    lineHeight: 1.1
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Manrope, sans-serif"
    fontSize: "clamp(32px, 3.1vw, 44px)"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Manrope, sans-serif"
    fontSize: "24px"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Manrope, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.8
  hero-body:
    fontFamily: "Manrope, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.9
  label:
    fontFamily: "Manrope, sans-serif"
    fontSize: "12px"
    fontWeight: 700
  button:
    fontFamily: "Manrope, sans-serif"
    fontSize: "14px"
    fontWeight: 750
  wordmark:
    fontFamily: "Manrope, sans-serif"
    fontSize: "29px"
    fontWeight: 800
    letterSpacing: "-1.1px"
rounded:
  button: "7px"
  menu: "10px"
  insight: "12px"
  panel: "14px"
  tag: "20px"
  picker: "30px"
  circle: "50%"
spacing:
  inline-small: "8px"
  inline: "16px"
  compact: "20px"
  panel: "28px"
  section-mobile: "65px"
  section: "100px"
components:
  button-primary:
    backgroundColor: "{colors.blue}"
    textColor: "{colors.button-ink}"
    typography: "{typography.button}"
    rounded: "{rounded.button}"
    padding: "19px 25px"
  button-primary-hover:
    backgroundColor: "{colors.blue-hover}"
  button-small:
    backgroundColor: "{colors.blue}"
    textColor: "{colors.button-ink}"
    rounded: "{rounded.button}"
    padding: "14px 19px"
  button-dark:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    typography: "{typography.button}"
    rounded: "{rounded.button}"
    padding: "19px 25px"
  button-dark-hover:
    backgroundColor: "{colors.ink-hover}"
  business-picker:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.picker}"
    padding: "10px 15px"
  business-picker-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
  sample-tag:
    backgroundColor: "{colors.tag-surface}"
    textColor: "{colors.muted}"
    rounded: "{rounded.tag}"
    padding: "6px 11px"
  daily-plan:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
  insight-note:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.insight}"
    padding: "21px 25px"
  navigation:
    textColor: "{colors.ink}"
---

# Design System: Stocksavvy

## Overview

**Creative North Star: "A clearer morning"**

Stocksavvy feels like a thoughtful partner to an independent food business: warm, practical, and confident. The user's agency-style reference informs the generous whitespace, oversized typography, and organic photography. Food remains tangible; the planning interface is calm and legible.

The established identity combines muted blue, complementary peach, warm paper, and Manrope. Margin protection and less guesswork shape the tone without implying guaranteed results. Branding remains the Stocksavvy text wordmark until the user supplies a logo.

**Key Characteristics:**

- Warm food photography with organic silhouettes.
- Spacious layouts and close-set Manrope headlines.
- Blue actions, peach warmth, and dark readable text.
- Restrained interface surfaces with visible reasoning beside quantities.

## Colors

Muted blue and soft peach balance practical clarity with the warmth of a neighborhood food business. The frontmatter preserves the implemented values; CSS custom properties in `src/styles.css` are the runtime source.

### Primary

- **Morning Blue (`blue`)** is the committed brand color, used for primary actions, the hero's supporting shape, and the small status indicator.
- **Display Blue (`blue-display`)** accents the hero's final thought and wordmark punctuation. **Heading Blue (`blue-heading`)** supports section accents and line icons.
- **Blue Surface (`blue-surface`)** defines the process section and inactive picker hover state. **Blue Hover (`blue-hover`)** lifts primary actions on interaction.

### Secondary

- **Warm Peach (`peach`)** gives the closing invitation its background and highlights selected text.
- **Pale Peach (`peach-art`)** sits behind the hero photograph; **Context Peach (`peach-context`)** separates weather and local context in the daily plan.
- **Context Ink (`context-ink`)** keeps text readable on the contextual peach strip.

### Neutral

- **Ink (`ink`)** anchors headings, navigation, selected filters, and dark actions.
- **Warm Paper (`paper`)** is the page canvas and floating insight surface; **White (`white`)** separates the plan from that canvas.
- **Muted Slate (`muted`)** supports descriptions and secondary labels. **Line (`line`)** defines quiet boundaries.
- **Soft Surface (`soft-surface`)** distinguishes the business strip; **Tag Surface (`tag-surface`)** identifies illustrative content.

**The Readable Accent Rule.** Use the implemented dark text on the blue primary button; preserve the distinct darker blue text accents for headings.

## Typography

**Display and body font:** Manrope, with sans-serif fallback. The variable font is self-hosted at `/fonts/manrope.ttf` with weights 200–800 and `font-display: swap`.

The single-family system uses weight and scale for hierarchy. Large headlines are compact and conversational; descriptions breathe through generous line height.

- **Display:** the hero role in frontmatter, with short multiline statements and one blue phrase. At wide desktop it reaches 70px; at tablet it is 53px; on mobile it uses `clamp(43px, 9vw, 64px)` with 1.12 line height, dropping to 42px below 380px.
- **Headline:** section introductions use the frontmatter headline role. Section-specific mobile headings range from 29px to 36px.
- **Title:** preview titles use the title role; feature titles use 20px at weight 650, and numbered process titles use 18px at weight 650.
- **Body:** standard descriptions use the body role, with compact feature text at 13px. The hero's separate body role has a 460px maximum width on desktop.
- **Labels:** small labels organize the preview; the daily plan eyebrow uses 9px, weight 700, and 0.12em tracking. Numeric table values use tabular figures.
- **Wordmark:** the name is text, with a blue terminal dot. It reduces to 26px on mobile and 23px in the footer.

## Layout

The desktop content container is `min(1240px, calc(100% - 112px))`, centered. At 1050px and below it uses 32px side gutters, and at 760px and below it uses 20px side gutters. Standard sections use the documented section spacing, reducing to the mobile section spacing.

The current landing hero places text and organic food photography in a near-even split (`1.02fr 1fr`) with a 35px gap. Process, preview, approach, and FAQ sections use two-column layouts; benefits use three columns. Below 760px these sections stack, while the business strip becomes a two-column grid. The hero image centers within a maximum width of 480px on mobile.

Maintain generous separation between sections while keeping explanatory text close to its heading. The hero's image height is 555px by default, 590px on wide desktops, 480px on tablets, 470px on mobile, and 390px below 380px. Organic artwork stays inside its isolated stacking context.

## Elevation & Depth

Depth now uses a small shared elevation scale in `src/styles.css`:

- `--shadow-control`: `0 4px 8px -3px #25354a24, 0 10px 18px -10px #25354a38`.
- `--shadow-panel`: `0 3px 8px -3px #25354a14, 0 20px 45px -20px #25354a38`.
- `--shadow-photo`: `0 8px 16px -8px #25354a38, 0 32px 52px -24px #25354a66`.

The photo casts the strongest shadow over overlapping blue and peach shapes.
Buttons combine a subtle inset highlight, a lower edge, and control elevation;
hover lifts them and pressing lowers them. Blue buttons use dark text for contrast.
The FAQ is a single elevated white panel with internal dividers, rather than a
separate card for every question. The closing peach panel uses a warmer shadow.
The rotating business sign is an inset navy display with warm-white text, and
retains its pause control and static reduced-motion alternative.
Benefits keep their open layout, with small raised arrow markers. The mobile
navigation uses panel elevation; shadows must never create horizontal scrolling.

## Shapes

Buttons have modest rounded corners; plan and closing panels are gently curved. Tags and business selectors are pills, while weather and step indicators are circles. Fine dividers organize information without enclosing every section in a card.

The hero photograph uses an organic crop (`48% 46% 28% 29% / 42% 43% 24% 25%`). Its peach backing uses `45% 28% 40% 25%`, and the blue backing uses `35% 50% 38% 45%`. A fine dashed orbit adds an informal editorial detail. These shapes belong to the expressive photography composition rather than to data containers.

## Components

### Buttons

Confident, simple actions pair a clear verb phrase with a fine inline arrow. Primary, small, and dark variants use the frontmatter tokens. Primary buttons have a minimum height of 52px; small navigation buttons use 46px. Hover lightens the blue or darkens the ink variant and moves the button upward by 2px with a 0.2s transition.

Keyboard focus uses a 3px focus-colored outline with 5px offset. Reduced-motion preference disables transitions and smooth scrolling.

### Business selectors and tags

Business selectors use native buttons with `aria-pressed`, a minimum height of 42px, a fine border, and a dark selected state. Unselected hover uses the blue surface. Keep labels readable without relying on color alone. The Sample tag is informational and accompanies the explicit illustrative-data explanation.

### Cards and containers

The daily plan is a white, bordered panel with a 14px radius and clipped contents. Its header uses `28px 28px 23px` padding; contextual strips and table sections use 28px horizontal insets, reducing to 20px on mobile. Quantities align right, reasons sit beneath item names, and rows use subtle dividers.

The insight note uses the frontmatter padding and radius, a circular warm weather icon, and a soft ambient shadow. The closing invitation uses peach with a dark action and switches from a horizontal arrangement to a vertical stack on mobile.

### Navigation

Desktop navigation uses 13px text at weight 600, with an underlined blue hover treatment. The compact action hides at 1050px. At 760px a native Menu/Close button controls the expanded navigation using `aria-expanded`; the menu is an absolutely positioned paper panel with a border and 10px radius. Selecting a destination closes it.

### FAQ

Native disclosure rows use 14px semibold summaries, 21px vertical padding, and a small plus sign that becomes a minus when expanded. Answers use 13px muted text. Preserve native keyboard behavior and the shared visible focus treatment.

## Do's and Don'ts

### Do:

- Do preserve the committed blue and peach palette and the self-hosted Manrope typography.
- Do keep food imagery warm and tangible, with organic shapes in expressive compositions.
- Do keep quantities, explanatory context, and illustrative-data labels easy to scan.
- Do preserve visible keyboard focus, semantic controls, and reduced-motion behavior.
- Do use the text wordmark until the user supplies the logo.

### Don't:

- Don't turn every content section into a raised card.
- Don't replace the committed brand blue with a different primary hue.
- Don't imply sample quantities are live predictions or promise measured business results.
- Don't treat the hero's organic crop as the default shape for functional data panels.

### Discovery strip update

The hero now leads directly into a pale-blue discovery strip (`#approach`), then
FAQs. The old vertical business-name sign and separate approach/benefits section
were removed to avoid repeating the same value proposition. Insights are
paraphrased discovery findings, not attributed customer endorsements.

The strip uses a 40-second horizontal loop, white 350px notes (280px on mobile),
soft control shadows, and faded edges. There is no visible pause button, per the
user's preference. Hover or keyboard focus pauses movement. Offscreen/hidden-tab
movement stops; reduced-motion preference shows one static copy of every note.
