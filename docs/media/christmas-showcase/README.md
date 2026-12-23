# Christmas in Daymark

A sleigh climbs above Christmas Eve. The camera drops to the lit windows, crosses the calendar seam to the tree, and waits for the smallest blue package to move. The two dates use different illustrations without changing how a family reads its plans.

## Publication files

All six films are silent. Use the PNG opening frames for thumbnail selection or the JPEG alternatives for vertical uploads. The individual films each have their own opening, camera path, detail cues and closing shot.

| Cut | Feed · 1080 × 1350 | Vertical · 1080 × 1920 |
| --- | --- | --- |
| Christmas Eve & Day · 40 s | [MP4](exports/daymark-christmas-linkedin.mp4) · [PNG](exports/daymark-christmas-linkedin-cover.png) | [MP4](exports/daymark-christmas-vertical.mp4) · [PNG](exports/daymark-christmas-vertical-cover.png) · [JPEG](exports/daymark-christmas-vertical-cover.jpg) |
| Christmas Eve · 20 s | [MP4](exports/daymark-christmas-eve-linkedin.mp4) · [PNG](exports/daymark-christmas-eve-linkedin-cover.png) | [MP4](exports/daymark-christmas-eve-vertical.mp4) · [PNG](exports/daymark-christmas-eve-vertical-cover.png) · [JPEG](exports/daymark-christmas-eve-vertical-cover.jpg) |
| Christmas Day · 20 s | [MP4](exports/daymark-christmas-day-linkedin.mp4) · [PNG](exports/daymark-christmas-day-linkedin-cover.png) | [MP4](exports/daymark-christmas-day-vertical.mp4) · [PNG](exports/daymark-christmas-day-vertical-cover.png) · [JPEG](exports/daymark-christmas-day-vertical-cover.jpg) |

[LinkedIn](https://www.linkedin.com/help/linkedin/answer/a7494039) offers a thumbnail upload. Select the opening frame in the [Shorts picker](https://support.google.com/youtube/answer/10343433?hl=en). The JPEGs support the [Meta Reels cover workflow](https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user/media#reels-specs). A centered square crop retains the headline and illustrated calendar but leaves out the upper brand row. Check caption length and controls in the destination app, including [TikTok](https://ads.tiktok.com/resources/help/article/tiktok-auction-in-feed-ads?lang=en).

### README demonstrations

| Christmas Eve | Christmas Day |
| --- | --- |
| <img src="../demos/christmas-eve-poster.png" width="268" alt="Thursday the 24th. A sleigh crosses the stars above the Christmas Eve chip, cookie baking and a candlelight service. Snowy rooftops line the bottom."> | <img src="../demos/christmas-day-poster.png" width="268" alt="Friday the 25th. Garland and bells frame Christmas Day, opening presents and dinner. A lit tree stands beside wrapped gifts."> |
| [Animation · 14 s](../demos/christmas-eve.webp) · [Still PNG](../demos/christmas-eve-poster.png) | [Animation · 9.5 s](../demos/christmas-day.webp) · [Still PNG](../demos/christmas-day-poster.png) |

Display at equal CSS widths. The stills are frames from seconds 11 and 23. The actual reduced-motion reference is saved separately in the local capture folder.

### Suggested captions and accessible descriptions

**Combined caption** — On the 24th, watch the sky. On the 25th, keep an eye on the blue gift. Daymark gives each date a scene of its own while keeping the family calendar in view. All plans shown are fictional.

**Combined description** — Daymark shows Christmas Eve and Christmas Day side by side. A sleigh passes over Thursday’s plans. The view descends to a snowy village, crosses to Friday’s glowing tree and catches a blue present hopping. Two brass bells sway at different rates. The calendar briefly shows the still artwork used with reduced motion before movement returns.

**Eve caption** — A village lights up beneath the last few plans before Christmas. Look above the Christmas Eve entry for a tiny sleigh. Fictional calendar in Daymark.

**Eve description** — Snow falls along the edges of Thursday, December 24. Village windows brighten below plans to bake cookies and attend a candlelight service. A sleigh and reindeer climb from left to right above the Christmas Eve chip.

**Day caption** — The tree is lit and the gifts are ready. One blue package can’t sit still. Fictional Christmas Day plans in Daymark.

**Day description** — Brass bells swing above Friday’s Christmas Day entry. A blue present hops beside a tree with a pulsing star. Gold sparkles rise along the edges beside morning presents and Christmas dinner.

**Cover descriptions** — The combined cover shows “Christmas Eve & Day” over adjacent midnight-blue and gold-framed calendar columns, a snowy village and a Christmas tree. The Eve cover shows “Christmas Eve” above Thursday’s starry calendar and village before the sleigh arrives. The Day cover shows “Christmas Day” above Friday’s garland, bells, lit tree and presents. All include the Daymark mark and name.

## Editorial approach

The [Thanksgiving publication edit](../thanksgiving-showcase-publication/README.md) inspired the small categories, explanatory copy and restrained product signature. The Christmas palette still moves from indigo to amber. Calendar artwork stays in the genuine night state throughout. The SvelteKit and Raspberry Pi 5 footer identifies the product stack and kiosk target. Capture ran in desktop Chrome.

### Combined timeline

| Film time | Picture and editorial cue |
| --- | --- |
| 0–5 s | Both weekday headings, dates, six events and the two distinct themes. Ease toward the 24th from 3.5 s. |
| 5–14.5 s | “Watch the night sky” precedes the sleigh. Hold the whole flight above the native chip. |
| 14.5–20 s | Descend to the village. Three window glow cycles run at 3.7, 4.9 and 6.1 seconds. Begin crossing the column boundary at 19 s. |
| 20–25.2 s | Cue the blue gift before the camera settles. Show its hop and recovery beside the tree. |
| 25.2–30.6 s | Rise to the bells and their different swing periods, then pull back to both dates. |
| 30.6–37 s | Dissolve to the real reduced-motion capture. Keep both columns still for six seconds. |
| 37–40 s | Restore motion and close on “Christmas in Daymark” with the pair intact. |

### Christmas Eve timeline

Use master seconds 0–20. Start with the full date, move down to the glowing village at 2–4 s, then travel upward at 6–8 s. Hold the sky until 15 s. Pull back through 17.4 s to reveal how the CSS mask confines the snowfall to the margins. The sleigh animation has a 22 s period and a −3 s delay. The all-day chip naturally occludes the start of its climb.

### Christmas Day timeline

Use master seconds 14–34. Frame the whole day, then move to the garland at 1.6–3.4 s. The bells swing on 5.9 and 6.7 s cycles. Descend at 5.7–7.7 s. The gift moves in the last 18% of its 9.5 s cycle. Stay on the tree for the 4.3 s star pulse, then return to the whole column at 15–17.4 s for the rising sparkles.

Check [SVG keyframes](../../../static/assets/holidays/christmas/), [Eve masks](../../../src/lib/components/ChristmasEveDecoration.svelte), [Day layers](../../../src/lib/components/ChristmasDayDecoration.svelte) and [decoration guidance](../../calendar-decorations.md) when revising claims. Busy-day density and solar lighting were left out of the narrative to avoid implying a comparison within a single night scene.

## Capture and regeneration

Source revision `30a136a39f3a40c59a97613356ce88ab3b7ace39`. Follow [showcase production](../AGENTS.md). Use the project’s Node/Yarn, Playwright Core, H.264-capable Chrome, FFmpeg and FFprobe, Python with Pillow, ImageMagick 6, Noto Sans Regular and SemiBold and Noto Color Emoji. The Open D is an alpha tint of [daymark.svg](../../../static/daymark.svg).

[Capture](source/capture.mjs) creates a fresh [christmasFixture()](../../../scripts/demos/fixtures.mjs) and assigns the December 24 all-day event the title Christmas Eve and the same celebrations calendar as December 25. The shared birthday precedence case remains in the [regression suite](../../../scripts/demos/christmas.mjs). Both all-day events end exclusively the next day. The four timed events last 45 minutes.

| Thursday, December 24 | Friday, December 25 |
| --- | --- |
| Christmas Eve | Christmas Day |
| 2:00 PM · Bake Sugar Cookies | 8:30 AM · Open Presents |
| 7:00 PM · Candlelight Service | 5:00 PM · Christmas Dinner |

Run from the repository root. Use a freshly started isolated preview. The bare preview and regression screenshots intentionally show the test fixture. The publication script intercepts the APIs before navigation and checks the six entries.

```sh
export DEMO_CHROMIUM_PATH=/usr/bin/google-chrome
yarn test:demos
DEMO_CHRISTMAS_SCREENSHOTS=artifacts/demos/christmas-editorial-regression yarn test:christmas-decorations --capture
yarn preview:christmas
```

In another terminal substitute the printed origin. Stop the preview with Ctrl-C after capture. Reuse a validated editorial master by skipping the capture step.

```sh
p=docs/media/christmas-showcase
d="$p/capture/editorial"
CHRISTMAS_PREVIEW_ORIGIN=http://127.0.0.1:5173 yarn node "$p/source/capture.mjs"
python3 "$p/source/edit.py"
python3 "$p/source/check.py" > "$d/check.log"
yarn node "$p/source/verify.mjs" > "$d/playback.log"
```

The [editor](source/edit.py) supports `--social` and `--loops` separately. All candidates stay in the ignored `capture/editorial/{exports,demos}` tree. Inspect the phone screenshots, motion and seams before copying the selected files to the publication paths. Keep a backup of current exports before replacement.

```sh
cp "$d"/exports/daymark-christmas-* "$p/exports/"
cp "$d"/demos/christmas-* "$p/../demos/"
```

Retain the ignored editorial capture folder locally. It contains the 34 s lossless RGB H.264 CRF 0 master, fixture JSON, geometry, real reduced-motion still, one-second samples, checksums and mobile review frames. The camera uses a 343 × 309 CSS crop at (514, 1575) in a 1200 × 1920 viewport. Chromium samples at 4×, giving 1372 × 1236 RGB pixels. The clock is December 23, 2026 at noon in America/Chicago, anchored to the December 21 preview week with night lighting and ambient dashboard snow disabled. After fonts and images load and the lighting settles, virtual time advances 6.7 s, then 1000/30 ms per frame. Recheck animation phase on each new capture.

All edits use uniform Lanczos scaling. The detail crops enlarge the native 686 px column to 882 px in feed and 777 px in vertical. MP4 uses libx264 High CRF 17 fast, 30 fps, no audio, square pixels, limited BT.709 yuv420p and faststart. The PNG covers use the opening compositions. Vertical JPEGs use quality 96 with 4:4:4 sampling.

Both WebPs use libwebp_anim at 18 fps with infinite looping and a one-second forward blend during a resting interval. The Eve loop starts from a 15 s take at 2 s, with 960 × 1730 output at quality 80. It shortens the gap between flights without changing the speed of the sleigh. Day starts from 10.5 s at 16 s and uses the native 686 × 1236 raster. RGB channels are rounded to increments of four before lossless encoding to limit refresh differences and file size. The matching PNG retains native RGB values. Minor particles may overlap during the blends.

## Local verification

This run used Node 24.21.0, Yarn 4.13.0, Playwright Core 1.57.0, Chrome 159.0.8154.112, FFmpeg/FFprobe 6.1.1, Python 3.12.3, Pillow 10.2.0 and ImageMagick 6.9.12. The production review files listed below live under `capture/editorial/` and stay out of Git.

- `yarn test:demos` and the unmodified development Christmas suite passed, including the birthday collision, all six SVGs, crowded and narrow layouts, system reduced motion and `seasonMotion=off`. Vite reported existing unused CSS selectors. No unexpected browser errors or off-origin requests appeared in the corrected capture.
- `check.log` contains file hashes, pixel comparisons and decoded motion counts. Every adjacent master pair changed in all four measured art regions. All six silent H.264 files decoded completely. Both combined edits have 1,200 frames including 180 static samples, each individual edit has 600 frames. The calendar stayed stable in the static section and movement continued over the final two seconds. Mean PNG cover differences from decoded openings were below 1.7 on a 0–255 scale.
- The 252-frame Eve and 171-frame Day WebPs loop indefinitely. Measured seam changes at 240 × 432 were 0.473 and 0.056, below their largest ordinary frame differences of 0.607 and 0.203. Compare the last and first decoded frames and inspect browser playback across the seam. Both loops are under 5 MB.
- `mobile/` contains cover and playback samples at 360 px for feeds, 430 px for vertical and 390 px for loops. Review the one-second contact sheets and `preview.png` alongside the phone captures. The simulated playback bar, right rail and caption area leave the featured content clear. Events are easiest to read in the close-ups. Portions of adjacent entries pass out of frame during pans.
- `playback.log` records concurrent Chrome playback with screenshots during full decoding. Chrome dropped 11 and 6 frames on the combined feed and vertical edits, 2 each on the individual feed edits and 71 and 58 on the Eve and Day vertical edits. For a separate normal-speed playback measurement without concurrent video decoding or screenshots, run `yarn node "$p/source/verify.mjs" --serial > "$d/serial.log"` after the other checks finish.
- `serial.log` recorded zero dropped frames across all 4,800 frames when the six films played one at a time. These local results do not establish performance on a physical Raspberry Pi, social platform transcodes or GitHub’s hosted image proxy. Check hosted playback and crop previews following authorization. The previous publication set and recipe were retained locally in `previous/` alongside `previous.sha256`.
