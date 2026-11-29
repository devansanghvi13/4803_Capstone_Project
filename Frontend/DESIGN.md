---
name: Stocksavvy
description: Clearer daily planning for independent food businesses.
colors:
  ink: "#1b1f27"
  ink-top: "#3a3f4a"
  ink-mid: "#252932"
  ink-edge: "#0b0d11"
  ink-soft: "#4b5058"
  paper: "#fffefa"
  white: "#ffffff"
  muted: "#5b6068"
  line: "#e4e0d8"
  glass-edge: "#8c58392e"
  peach: "#efc7ad"
  peach-art: "#f4dfcd"
  panel-tan: "#f9ede1"
  band-top: "#f7ede2"
  band-bottom: "#efe0cf"
  copper: "#b3653a"
  error-edge: "#c25a3f"
  dark-canvas: "#14161b"
  dark-text: "#f4e9d8"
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
  hero-body:
    fontFamily: "Manrope, sans-serif"
    fontSize: "15px"
    fontWeight: 500
    lineHeight: 1.9
  button:
    fontFamily: "Outfit, Manrope, sans-serif"
    fontSize: "15px"
    fontWeight: 600
  wordmark:
    fontFamily: "Outfit, Manrope, sans-serif"
    fontSize: "25px"
    fontWeight: 700
    letterSpacing: "-0.025em"
  legal-body:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
rounded:
  chip: "7px"
  glass: "10px"
  banner: "14px"
  account-panel: "clamp(32px, 5vw, 56px)"
  dialog: "40px"
spacing:
  desktop-gutter: "56px"
  tablet-gutter: "32px"
  mobile-gutter: "20px"
components:
  button:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    typography: "{typography.button}"
    rounded: "{rounded.glass}"
    padding: "18px 25px"
  button-small:
    rounded: "{rounded.glass}"
    padding: "11px 16px"
  account-panel:
    backgroundColor: "{colors.panel-tan}"
    rounded: "{rounded.account-panel}"
  closing-banner:
    backgroundColor: "{colors.peach-art}"
    rounded: "{rounded.banner}"
    padding: "52px 58px"
---

# Stocksavvy design system

Stocksavvy helps independent restaurants, cafés, and doughnut shops decide how much food to prepare. Write about the decisions an owner makes at opening time, including what to prep, what might sell out, and what could be left over. Describe forecasts as guidance and label planned features clearly.

## Brand and typography

Use the glass PNG wherever the app displays the logo. Its white V and top-edge reflection are part of the artwork. Pair it with the live “Stocksavvy.” wordmark so the lettering stays crisp. The header displays the tile at 34px on desktop and 30px on mobile. The footer uses a 30px tile. The peach dot is `#EEAB88` in the header and `#F0BD9B` in the footer. [Logo asset](public/images/stocksavvy-glass.png) · [Wordmark](src/components/Wordmark.tsx) · [Tab and touch icons](index.html)

| Typeface | Where it appears | Treatment |
| --- | --- | --- |
| Outfit | Wordmark, hero, account headings, primary buttons | Bold 700 with tight tracking for the name and main headings. Buttons use 600 at 15px, or 13px for compact buttons. |
| Manrope | Navigation, landing section headings, descriptions, form labels, FAQs | Use 600 for section headings and 500 for supporting copy. The hero description uses a 1.9 line height to separate its short lines. |
| Inter | Privacy and terms content | Body copy is 15px. The centered page title scales from 30px to 36px and section headings are 18px, both at 600. |

All three families are served locally. The discovery quotes use Georgia for the oversized opening and closing quotation marks. [Font files](public/fonts/) · [Typography and shared styles](src/css/styles.css)

## Color, light, and depth

- **Light surfaces.** Warm paper (`--cream`, `#FFFEFA`) is the page canvas. Ink (`#1B1F27`) carries headings and primary actions. Use soft ink (`#4B5058`) for supporting copy. Peach (`#EFC7AD`) marks text selections and copper (`#B3653A`) accents the headline and expanded FAQs.
- **Glass controls.** Primary buttons shade from charcoal to ink, with a light top edge, a shallow reflection across the upper half, and a 10px radius. Navigation pills, input fields, and provider choices use light glass. Use a hairline border and a short shadow for controls, with a broader shadow for panels and photography.
- **Photography.** Light comes from the upper left. Layer a warm tan shape and a charcoal shape behind the organic photo crop, and cast its shadow down and to the right. Use the same pale tan (`#F4DFCD`) and diagonal light on the closing banner.
- **Dark landing page.** The canvas becomes `#14161B`, reading text becomes warm cream (`#F4E9D8`), and primary actions on dark surfaces become cream glass. The peach closing banner keeps its dark button. The landing footer switch remembers the visitor’s choice and otherwise follows the device preference. Account and legal pages use their own light layouts. [Theme behavior](src/helpers/useTheme.ts)

## Landing page

The centered wrapper is at most 1240px wide. Side gutters narrow to 32px at 1050px and 20px at 760px. At the smaller breakpoint the hero stacks vertically, the FAQ introduction moves above the questions, and the header navigation folds into a Menu button. [Landing page](src/pages/Landing.tsx) · [Shared header](src/components/SiteHeader.tsx)

- **Header and hero.** The sticky header develops a frosted background over the first 80px of scroll. On desktop the hero pairs “Less guesswork.” and the italic copper “More certainty.” with rotating photos of finished food. The primary action reads “Join the pilot!”.
- **Discovery insights.** Four observations from customer discovery move horizontally across a cream-to-tan band. Each frosted tile holds one statement between copper quotation marks. The track pauses when the strip leaves the viewport or the browser tab is hidden. With reduced motion, the four statements form a single static list.
- **FAQ.** Center the introduction vertically beside a single divided accordion. The open question uses copper emphasis, its plus turns into a minus, and only one answer opens at a time. Keep the background clear so the questions have room to breathe.
- **Closing and footer.** The peach banner labels the daily-plan preview as coming soon. The dark footer groups the glass mark, navigation, Privacy and Terms, support email, and a receipt-style summary linking to Privacy. The theme switch appears on the landing page. [Shared footer](src/components/SiteFooter.tsx)

## Account and POS screens

Login, signup, and POS selection share a tan panel (`#F9EDE1`) with evenly rounded corners and a soft upper-left highlight. The brand sits above the panel. Desktop login and signup pair the form with prep photography, including flour, dough, and espresso equipment. At 760px and below the artwork gives way to the form. The account shell fits the viewport and the panel can scroll internally on short screens. [Account layout](src/components/AuthLayout.tsx) · [Account styles](src/css/auth.css)

- **Sign-in controls.** Keep Google’s rendered button in its own full-width row. A divider introduces the email form. Put the password visibility control in the field and place validation feedback beside the affected input.
- **Email verification.** The native dialog sits slightly above center on a dimmed, blurred backdrop. Bold the destination email. Six visible digit boxes share one input for typing, paste, and one-time-code autofill. An incorrect code gives the boxes a terracotta border (`#C25A3F`) and displays a left-aligned alert below them. The resend control shows the seconds remaining. [Email verification](src/components/EmailVerification.tsx)
- **POS selection.** Clover and Toast each have a light glass row with an SVG logo on a white tile. Additional providers use a disabled, dashed row. On desktop the adjacent “What happens next” panel explains the onboarding sequence. These are onboarding screens for the pilot. [POS page](src/pages/ConnectPOS.tsx)

## Signed-in screens

Calendar and Settings share a layout that restores the session once and sends signed-out visitors to login. These screens always use the dark landing theme: the `#14161B` canvas, warm cream text, and the darker footer. The brand sits on the left. Two dark glass pills on the right link Calendar and Settings, and the current page's pill turns cream glass. Content sits in dark glass cards (`#23272F` to `#1C1F26`) with a faint light edge and a 14px radius, matching the landing FAQ panel. Fields and secondary actions use translucent dark glass. Cream glass is reserved for the one primary action in each card. Peach (`#E6B98F`) marks holidays and menu items. Below 1050px the side column stacks under the main one. [App layout](src/components/AppLayout.tsx) · [App styles](src/css/app.css)

- **Calendar.** A month grid with a details panel for the selected day. Holidays use a peach tag and owner-marked days use a pale blue tag. Days the store is usually closed, and days marked closed, get a fine diagonal hatch. Today's number sits on a peach disc. At 760px and below, tags shrink to colored dots. Arrow keys move the selection and focus across days and months. The intro says forecasting is still in development. Holidays are U.S. dates calculated in the browser, and the page never claims how a holiday affects demand. [Calendar](src/pages/Calendar.tsx) · [Holidays](src/helpers/holidays.ts)
- **Settings.** Store details, weekly hours, and menu items save together with one button. Validation appears under the affected hours row. Point of sale, account, and data requests sit in the side column. [Settings](src/pages/Settings.tsx)
- **Storage.** Until the backend has an endpoint for store details and marked days, both are saved in the browser and the pages say so.

## Interaction and accessibility

Primary buttons lift 1px on hover and settle 1px on press. Controls with `.button-glow` or `.glow-pastel` show a thin peach arc on hover or keyboard focus. It follows a fixed four-second orbit. After the first lap it continues clockwise until it crosses the edge nearest the cursor, then fades at that position. Re-entering the control starts a new lap. Keyboard focus uses a fixed stopping point. Reduced motion keeps the arc stationary. Keep the focus outline visible independently of that effect.

During an action, replace the pending control’s label or arrow with the shared spinner and disable repeat submissions. The spinner is a 1.1rem ring with a two-pixel stroke and an accessible status label. It uses ink on light surfaces and inherits the text color inside primary buttons. A full turn takes 720ms. Reduced motion keeps the ring static and preserves the status text for assistive technology. [Spinner](src/components/Spinner.tsx) · [Motion styles](src/css/styles.css)

Use the reduced-motion behaviors already present for the slideshow, text sheen, insight track, dialogs, and theme switch. Give informative photos an accessible description, hide decorative shapes and repeated marquee content from assistive technology, and expose accordion and mobile navigation state through `aria-expanded`.

## Legal pages

Privacy and Terms share a quiet white reading surface, a centered title and update date, and a left-aligned column capped at 768px. Draft notices use a thin border. Unresolved policy details use small neutral TBD tags. Keep the shared brand header and footer around the document. [Privacy](src/pages/Privacy.tsx) · [Terms](src/pages/Terms.tsx)
