# Stocksavvy 20s Product Demo Plan

- **Format**: `1920×1080`, `30 fps`, `20.0 s` (`600 frames`), silent H.264 MP4 (`brag-output/brag.mp4`) + frame-0 poster (`brag-output/brag.jpg`), formatted as an autoplaying landing-page loop.
- **Visual System**: Warm paper background (`#FAF5EF`), charcoal app shell (`#1F232C`), panel surface (`#232730`), crisp bone white (`#FAF5EF`) and warm muted amber (`#D4B483` / `#F1D0A3`) highlights, Manrope + Outfit typography, and pronounced cursor press animations + click ripples.

## Storyboard (4 Compositions)

1. **`0.0 – 5.2 s` · Daily Plan (`compositions/daily.html`)**
   - Opens on the full **Daily plan** view (`Daily plan` / `Tomorrow, Monday, Nov 30`) with tomorrow's context cards and **AI Recommendations** table.
   - Smooth zoom (`1.28×`) onto Butter croissant, prominent cursor click with warm amber ripple on **`Why? ▾`**, expanding `"High confidence. Game days lift morning demand (+15%), offset by rain (−8%)."`.
   - Cursor glides to **Butter croissant** and clicks through into item detail.

2. **`5.2 – 10.0 s` · Item Detail (`compositions/item.html`)**
   - Lands on **Butter croissant** (`How we got to 42`), revealing the base forecast (`39`), rain adjustment (`−3`), and GT home game boost (`+6`).
   - Significant click + ripple on the **`+`** stepper (`42 → 43`), illuminating the `"Adjusted from 42"` override status while highlighting the `Last 8 Mondays` bar chart.

3. **`10.0 – 14.8 s` · Predictions & Prep Buffer (`compositions/predictions.html`)**
   - Opens the **Predictions** calibration table beside the **Prep buffer** card.
   - Cursor grabs the range thumb and smoothly drags **Prep buffer** from `0% → 10%`, updating every row's recommended bake count live (`42 → 46`, `18 → 20`, `30 → 33`), then clicks **`Save changes`**.

4. **`14.8 – 20.0 s` · AI Chat Assistant (`compositions/chat.html`)**
   - Returns to **Daily plan** and clicks the bottom-right floating **Chat Assistant** button.
   - Opens the assistant drawer, clicks the `"Why is the almond croissant low today?"` prompt chip, reveals the grounded answer (`"Few comparable Mondays, plus 58°F rain trims walk-ins (−8%)."`), and closes cleanly back onto the Daily plan screen for a seamless loop.
