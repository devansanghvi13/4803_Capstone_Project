---
name: Stocksavvy
description: Clearer daily planning for independent food businesses.
colors:
  brand-blue: "#496dac"
  brand-highlight: "#7ba2e5"
  brand-deep: "#355a9b"
  blue: "#7892c3"
  ink: "#1b1f27"
  ink-top: "#3a3f4a"
  ink-mid: "#252932"
  ink-edge: "#0b0d11"
  ink-soft: "#4b5058"
  peach-art: "#f4dfcd"
  peach: "#efc7ad"
  context-ink: "#75533d"
  paper: "#fffefa"  # runtime token: --cream
  white: "#ffffff"
  band-top: "#f7ede2"
  band-bottom: "#efe0cf"
  muted: "#5b6068"
  line: "#e4e0d8"
  glass-edge: "#496dac2e"
typography:
  display:
    fontFamily: "Outfit, Manrope, sans-serif"
    fontSize: "clamp(48px, 4.65vw, 68px)"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.025em"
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
    fontWeight: 500
    lineHeight: 1.9
  label:
    fontFamily: "Manrope, sans-serif"
    fontSize: "12px"
    fontWeight: 700
  button:
    fontFamily: "Outfit, Manrope, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    letterSpacing: "0"
  chip:
    fontFamily: "Manrope, sans-serif"
    fontSize: "9px"
    fontWeight: 650
    letterSpacing: "0.1em"
  wordmark:
    fontFamily: "Outfit, Manrope, sans-serif"
    fontSize: "29px"
    fontWeight: 700
    letterSpacing: "-0.025em"
rounded:
  chip: "7px"
  glass: "10px"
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
  button:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    typography: "{typography.button}"
    rounded: "{rounded.glass}"
    padding: "18px 25px"
  button-small:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    rounded: "{rounded.glass}"
    padding: "14px 19px"
  nav-pill:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.glass}"
    padding: "11px 17px"
  glass-card:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.glass}"
    padding: "24px"
  header-bar:
    backgroundColor: "{colors.white}"
    rounded: "{rounded.panel}"
  faq-chip:
    backgroundColor: "{colors.white}"
    textColor: "{colors.brand-blue}"
    rounded: "{rounded.chip}"
  faq-chip-open:
    backgroundColor: "{colors.brand-blue}"
    textColor: "{colors.white}"
  forecast-chip:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.chip}"
  logo-tile:
    backgroundColor: "{colors.brand-blue}"
    textColor: "{colors.white}"
    rounded: "{rounded.glass}"
  closing-banner:
    backgroundColor: "{colors.peach-art}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "52px 58px"
---

# Design System: Stocksavvy

## Overview

**Creative North Star: "A clearer morning"**

Stocksavvy feels like a thoughtful partner to an independent food business: warm, practical, and confident. Generous whitespace, oversized typography, and organic food photography keep the page human; the surfaces around them are crisp, translucent, and sharp.

The identity has shifted from soft pastel to **sharp glass**: black glass actions, cream surfaces, one confident brand blue, and light frosted panels, with a single warm peach set against them for food and warmth. Margin protection and less guesswork shape the tone without implying guaranteed results.

**Key Characteristics:**

- Warm food photography, rotating through doughnuts, café, pizza, and plated dishes, so the page speaks to every kind of food business.
- Black glass actions, cream as the secondary surface, and one blue family (`brand-blue`) as the accent.
- Sharp details: angled cuts in the logo, hairline edges, crisp 10px corners.
- Restrained gloss. Every glass surface shares one recipe and none is shinier than another.
- Restrained interface surfaces with visible reasoning beside quantities.

## Brand mark

The logo is a bold white **V** on a rounded `brand-blue` tile. The V comes from the double "vv" in "savvy" and reads as a check mark. Its arm ends are cut at an angle, with the outer corner lower than the inner one, and its bottom is a sharp point. That angle is the brand's signature; use it for any new sharp detail.

- **Source of truth:** `src/images/logo.svg` is a flat tile (`#496DAC`) with a white polygon. It has no gradient, no animation, and no font dependency, so it works in one color, at small sizes, and on dark.
- **Header:** the tile gets a glass finish from CSS (`.logo-glass`): a soft top-to-bottom shade, a faint top highlight, a light top edge, and a hairline darker border, plus a soft blue glow. The footer logo is the plain flat tile, with no gloss.
- **Favicon:** `public/images/favicon.svg` is the same mark with a larger V for legibility at 16px, with `favicon-32.png` and `apple-touch-icon.png` (a full square, since iOS rounds it) as fallbacks. It is flat.
- **Wordmark:** "Stocksavvy" in Outfit Bold (700) with a blue terminal dot.

## Colors

Black ink is the primary color and carries actions; cream is the secondary; one blue family does the accent work; peach adds warmth. The frontmatter preserves the implemented values; CSS custom properties in `src/styles.css` are the runtime source.

### Brand blue

- **Brand Blue (`brand-blue`, `#496dac`)** is the logo tile, the wordmark dot, the forecast line, and the base of the shining headline text.
- **Brand Highlight (`brand-highlight`, `#7ba2e5`)** is the shine, the forecast area fill and confidence band, and the highlight color in gradients.
- **Brand Deep (`brand-deep`, `#355a9b`)** is for hover and open states, and hairline borders on blue elements.
- **Hero Blue (`blue`, `#7892c3`)** is the softer blue shape behind the hero photograph.

### Black ink (actions)

- **Ink (`ink`, `#1b1f27`)** is a near-black with a very slight cool tint. It anchors headings, body text, the footer, and every `.button`. Buttons shade from `ink-top` (`#3a3f4a`) through `ink-mid` (`#252932`) to `ink` with an `ink-edge` (`#0b0d11`) outline. `ink-soft` (`#4b5058`) is secondary body text.
  The previous navy values were ink `#25354a`, top `#34476a`, edge `#1a2639`, muted `#586579`, line `#d9dfe5`.

### Warm

- **Pale Peach (`peach-art`, `#f4dfcd`)** is the shape behind the hero photograph and the closing banner. Both use the same light-to-shade sweep: `linear-gradient(135deg, #ffffff80, transparent 48%, #a8704820)`.
- **Warm Peach (`peach`, `#efc7ad`)** highlights selected text.
- **Context Ink (`context-ink`)** keeps text readable on contextual peach strips.

### Neutral and glass

- **Warm Paper (`paper`, `#fffefa`)** is the page canvas, with a faint multiply-blend **paper grain** over the whole page (`body::after`, 5.5% opacity, non-interactive).
- **Band (`band-top` to `band-bottom`)** is the insights strip background: a warm cream-to-tan gradient with a bright pool of light at the top-left and a peach one at the bottom-right, so frosted cards have something to refract.
- **Glass Edge (`glass-edge`, `#496dac2e`)**, with `--glass-top` (`inset 0 1px 0 #ffffffe6`) and `--glass-shadow`, is the shared hairline, top highlight, and soft blue shadow.
- **Muted Slate (`muted`)** supports descriptions and secondary labels. **Line (`line`)** defines quiet boundaries.

**The Black Action Rule.** Every button is black glass with white text and a restrained glare (a bright top edge, a soft sheen across the upper half, and a short diagonal glint). Blue is for brand marks, accents, and data; black is for things you press.

## Typography

Outfit gives the Stocksavvy name, hero headline, primary actions, and privacy headings their distinctive shape. Manrope carries the reading text, navigation links, FAQ questions, and landing page section headings. Both variable fonts are served locally from `/fonts/` with `font-display: swap`.

| Role | Font | Treatment |
| --- | --- | --- |
| Wordmark and hero headline | Outfit Bold (700) | Tight tracking (`-0.025em`). The same wordmark lettering appears in the header and footer. |
| Primary button labels | Outfit Semibold (600) | 15px for standard buttons and 13px for compact buttons, with normal tracking. |
| Landing page section headings | Manrope Semibold (600) | Compact line height (1.2). |
| Supporting text | Manrope Medium (500) | Used for the hero description and note, FAQ introduction and answers, and closing copy. |
| Privacy page | Outfit Bold (700) title, Outfit Semibold (600) section headings | Both headings use `-0.025em` tracking. Policy paragraphs and lists use Manrope Medium (500) with a 1.8 line height. |

## Layout

The desktop content container is `min(1240px, calc(100% - 112px))`, centered. At 1050px and below it uses 32px side gutters, and at 760px and below 20px. Standard sections use 100px of vertical spacing (65px on mobile).

The hero places text and rotating food photography in a near-even split (`1.02fr 1fr`) with a 35px gap. The "Why Stocksavvy" band, FAQ, and closing sections follow. The FAQ is two columns, with its heading block vertically centered against the list; it stacks below 760px. A thin hairline with 40px of space above separates the footer from the closing banner.

## Elevation & Depth

Depth comes from one **glass recipe**, applied consistently and kept restrained:

1. A translucent or lightly graded surface (white to near-white, or charcoal top to black bottom).
2. A 1px light line along the top edge, and a hairline darker edge.
3. A faint highlight across the upper ~45% (`:before`), at about 20% white on black and 50% on white. It never becomes a hard gloss.
4. A soft, color-tinted shadow (`--glass-shadow`), never a heavy black one.

Photography keeps the strongest shadow (`--shadow-photo`). Shadows must never create horizontal scrolling.

**The Glass Restraint Rule.** Nothing is glossier than a button. Earlier versions (a hard light/dark split, inner glows, brushed-steel texture, scattered stars and sprinkles) read as dated or AI-made and were removed.

## Shapes

Glass surfaces share a **10px** radius (buttons, nav pills, cards, FAQ panel); chips use 7–8px; the header bar and closing banner use 14px. The hero photograph uses an organic crop (`48% 46% 28% 29% / 42% 43% 24% 25%`) with a peach backing (`45% 28% 40% 25%`) and a blue backing (`35% 50% 38% 45%`). The backing shapes drift to a new pose with each rotating photo. The organic shapes belong to the expressive photography and are not used for data containers.

## Components

### Buttons

One `.button` style drives Get started, Login, and Explore a daily plan: black glass, 10px radius, white Outfit Semibold label, soft top highlight with a short glint, light top edge, and a neutral dark shadow. Minimum height is 52px (46px for the small variant). Hover brightens slightly and lifts 1px; pressing sinks 1px and dims the highlight. Keyboard focus uses a 3px focus outline with 5px offset.

### Header

The header is sticky and keeps its full 116px height so content never jumps. As you scroll the first 80px, it morphs **in proportion to scroll position**: a frosted glass bar (white at about 80%, backdrop blur 16px) fades in, the logo scales to 88%, and the contents move up into the bar. Because the effect follows scroll, returning to the top reverses it smoothly with no snap. The bar is driven by a `--p` variable set from `Landing.tsx`. Below 760px the same mechanism applies, with a smaller bar.

### Navigation links

"Why Stocksavvy" and "FAQs" are light glass pills (white gradient, hairline edge, faint highlight) beside the black Login button. Hover lifts them 1px and turns the text `brand-deep`. At 760px a native Menu/Close button controls a paper panel using `aria-expanded`.

### "Why Stocksavvy" band and cards

The moving band (`#approach`) is a blue-gradient strip with soft light pools, holding 350px frosted-glass cards (280px mobile): translucent white, 10px backdrop blur, white top line, hairline blue outline. The loop runs for 40 seconds, with faded edges. Hover or keyboard focus pauses it, offscreen or hidden tabs stop it, and reduced motion shows one static copy of every note. Insights are paraphrased discovery findings, not attributed endorsements.

### FAQ

A single elevated glass panel with internal dividers. Questions are native buttons with `aria-expanded`, and **only one answer is open at a time**. Opening animates height through a grid-rows transition, with the answer fading and drifting in slightly. The plus is a small glass chip that fills with `brand-blue` and becomes a white minus when open. The open question's text turns `brand-deep`.

### Forecast trace

A decorative background under the FAQ: past demand as a solid `brand-blue` line that fades in from the left, with a thin white lit edge along its top, then a dashed forecast with a very pale ribbon (a glassy white-to-blue gradient with a hairline blue rim) that widens into the future. Blue is kept faint on purpose; the line carries the color. A glossy black "Today" dot separates past from forecast. Two illustrative notes sit on glossy white dots, linked by thin leader lines: "Sat · Event nearby · prep up" and "Tue · Rain expected · prep down". Notes and the "Today" label are glass chips with the same faint top highlight as the buttons.

There is deliberately no row of weekday labels: it added clutter and implied real, dated data. The weekday lives inside each note instead. The trace sits about 50px below the FAQ panel so the upper chip never crowds it. The line draws itself once when first scrolled into view, then the chips fade in; reduced motion shows it complete. Notes use directions, not percentages, and are illustrative rather than real forecasts. On mobile only the line and fill remain. It is one SVG stretched to the viewport width plus positioned HTML chips.

### Closing banner

A pale peach panel using the same shape color and sweep as the hero backing, with a black glass button.

### Footer

A hairline separates the footer from the closing banner. It holds the logo (flat, no gloss) with a one-line description, a small link row (Why Stocksavvy, FAQs, Privacy), and a copyright line under its own hairline. Terms and Contact are not linked yet; add them once the pages and a real contact address exist.

### Legal pages

`/privacy` is a plain, readable page in the same type and glass language, with a draft notice at the top. Anything not yet confirmed is shown as a highlighted **TBD** (pale peach, with a hover note recording what is needed), and each item is phrased by topic ("Selling your data: TBD") so the page never asserts something untrue. The page must be filled in accurately and reviewed by a lawyer before real customer data is collected.

## Do's and Don'ts

### Do:

- Do keep black for actions and `brand-blue` for brand marks, accents, and data.
- Do use the shared glass recipe, and keep it quiet.
- Do reuse the angled cut from the logo for any new sharp detail.
- Do keep food imagery warm and tangible, with organic shapes in expressive compositions.
- Do keep quantities, explanatory context, and illustrative-data labels easy to scan.
- Do preserve visible keyboard focus, semantic controls, and reduced-motion behavior.

### Don't:

- Don't add scattered stars, sparkles, sprinkles, or other generic decorative confetti. They read as AI-made and were removed.
- Don't use brushed or marble-like textures on controls.
- Don't make anything glossier than a button.
- Don't turn every content section into a raised card.
- Don't imply sample quantities or forecast notes are live predictions or measured results.
- Don't treat the hero's organic crop as the default shape for functional data panels.
- Don't bake gloss into the logo file; add it with CSS where it fits.
