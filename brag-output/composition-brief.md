# Hyperframes Composition Brief: Stocksavvy

## Objective
A 15 second seamless loop of the real product, used as a placeholder in place of the "Explore a daily plan" button in the landing page's closing banner.

## Output
- Composition directory: `brag-output/composition/`
- Rendered video: `brag-output/brag.mp4` (copied to `Frontend/public/video/daily-plan-preview.mp4`)
- Format: landscape, 1920x1080, 30 fps
- Duration: 15 s

## Source Material
- Product: Stocksavvy. Strongest claim, verbatim: "Less guesswork. More certainty."
- Real UI, captured at 2x from the running app pinned to Saturday 6:12 AM (Butter croissant 42 = 39 + 6 − 3):
  `assets/home.png` (Daily plan), `assets/item.png` (item page), `assets/hover-clip.png` (chart tooltip), `assets/sky.png` (the painted backdrop)
- Copy that must appear verbatim: the headline above; the captions "Pick an item.", "See how the number was made.", "Check it against what sold."

## Creative Direction
- Tone: polished, quiet premium product film
- Hook: the headline is on screen at frame 0 (no fade-in), so the loop has no seam and frame 0 works as a poster.
- Outro: the camera settles on the exact frame the video opened on.
- Avoid: generic SaaS language, abstract filler, any redesign of the product.

## Visual Identity
- Background: the painted pastel sky; text #1b1f27; accent copper #b3653a / peach #efc7ad
- Display font: Outfit 700 (bundled with Hyperframes)

## Audio
- Intentionally silent: a muted autoplay loop on a web page. No music, no SFX, no voice.

## Hyperframes notes
- One root composition; the scenes are camera poses over two screenshot "stages" plus a cursor and captions.
- `check` passes with 0 errors. The 4 remaining warnings are editability suggestions to split scenes into sub-compositions; deliberately left as one file for a one-off placeholder.
