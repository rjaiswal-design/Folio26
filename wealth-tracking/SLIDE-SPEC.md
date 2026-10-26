# Slide conversion spec (Wealth Tracking case study)

Figma file key: `rpD7JSWpJKi37VhwmaSEuO` (a duplicate with full access; exports work). Each slide is a 1920×1080 frame. We render each as a
fixed 1920×1080 artboard that the page scales to the viewport, so **absolute px coordinates from
Figma are correct and expected** inside the artboard.

## Before calling get_design_context
Read the Figma skill `skill://figma/figma-design-to-code/SKILL.md` with `get_figma_skill` and
follow it. Pass `skillNames: "resource:figma-design-to-code"` on every `get_design_context` call.

## Output: one file per slide
`wealth-tracking/slides/NN.html` (NN = two-digit slide number given to you). Plain HTML fragment,
no `<html>`/`<head>`, no scripts, no Tailwind:

```html
<section class="slide" id="sNN" data-node="1:14123" data-theme="light|dark">
  <div class="art" style="background:#fff">
    ... children, each absolutely positioned with inline style left/top/width/height in px ...
  </div>
</section>
```

- `data-theme="dark"` when the slide background is dark (intro, team); otherwise `light`.
- Convert every Tailwind class to inline CSS (exact px values, colours, letter-spacing, line-height).
  `left-[calc(45.83%-680px)]` → compute against 1920 (e.g. 0.4583*1920-680 = 200px).
  `top-[calc(50%-79.5px)]` → against 1080.
- Fonts — use these classes only (the page defines @font-face):
  - `f-denton` (Denton Test; set `font-weight` 400/500/700/800/900 inline to match the Figma style name)
  - `f-gilroy` (Gilroy; weights 400/500/600/700)
  - `f-basier` (Basier Circle; 400/500/600)
  - `f-mono` (DM Mono; 400/500)
- Gradient text: keep it as inline `background: linear-gradient(...)` + `-webkit-background-clip:text; background-clip:text; color:transparent` on a `<span>`.
- **Shared components — use exactly this markup, don't rebuild them:**
  - The black "NEXT →" pill (usually at left 1610px, top 936px):
    `<button class="next" style="left:1610px;top:936px">Next</button>` (the page draws the pill and caret).
    If its text says something else (e.g. "Back to menu"), put that text inside.
  - The grey footer label (e.g. "TRACKING REVAMP" at 200,950) and the grey overline at the top
    (e.g. "OUR OBJECTIVE" at 200,136): `<p class="label" style="left:200px;top:950px">Tracking revamp</p>`
    (the page styles DM Mono 20px, #adaeaf, 3px tracking, uppercase).
- Animation hooks (the page animates these when the slide enters):
  - Text blocks / headings: add `data-a="text"` and a stagger index `style="--i:0"` (0,1,2… top-to-bottom).
  - Images, phones, illustrations: `data-a="media"` with `--i` continuing the sequence.
  - Big numbers (e.g. "₹5,00,000 Cr", "~2.9M", "78k → 268k"): wrap the number in
    `<span class="count" data-to="5,00,000" data-prefix="₹" data-suffix=" Cr">₹5,00,000 Cr</span>`
    (keep the final text as content; the page counts up to it).
  - Rows of phones meant to scroll sideways (the "before" slides, the equity phone strip): give
    the strip wrapper `data-a="strip"`.
  - Yellow sticky notes: `data-a="note"`.

## Assets
- Download every asset URL in the design-context code with `curl -fL` into
  `wealth-tracking/assets/sNN-<short-name>.<ext>` and reference it as `assets/sNN-…` (relative to
  the case-study page). No Figma URLs may remain.
- Phone mockups and other dense groups (hundreds of layers, or where get_design_context returns
  only metadata / a sparse response): call `download_assets` on **that child node** with
  `defaultFormat: "png", defaultScale: 2`, save its `export` as `assets/sNN-<name>@2x.png`, and place
  it as one `<img>` at the node's exact box (left/top/width/height from the metadata). Do this for
  phones rather than rebuilding phone UIs in HTML. Keep the slide's text as real HTML.
- Large blurred background photos (e.g. intro gradient): download the raw image and reproduce the
  blur/overlay with inline CSS as the code specifies.
- Keep images reasonably sized: PNG exports at scale 2 are fine; do not exceed scale 2.

## Keep calls low
Each Figma call counts against a quota. Per slide aim for: 1 `get_design_context` on the slide
(screenshot included, so skip a separate `get_screenshot`), plus 1 `download_assets` per phone /
dense group. If a design-context response is metadata-only, request the text frames' design context
individually (they are small) and export the visual groups.

## Rules
- Match the Figma render. Get the slide screenshot (`get_screenshot`, maxDimension 1920) and compare
  your positions against it; fix obvious mismatches.
- Do not edit any other files. Do not touch `index.html`, `style.css`, `main.js` of the main site.
- When done, reply with: files written, assets saved (with sizes), and anything you could not match.
