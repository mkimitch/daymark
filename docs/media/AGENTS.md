# Daymark showcase production

Use this guide for demonstrations, portfolio pieces, README media, and social
publication assets. **Required** items apply to every production. **Defaults** are
established starting points that can be adapted to the brief. Creative decisions
belong in the individual showcase README.

## 1. Plan and find the right workflow

Show Daymark as a working product: a family-room dashboard with a usable calendar,
thoughtful artwork, and real engineering behind its behavior. Plan a short visual
story around the feature and what it does for the user. Keep decoration subordinate
to readable events and calendar context. Include engineering details only when the
footage can substantiate them.

Read the feature documentation and inspect its current implementation before
planning scenes. Start with these entry points:

| Resource                                                                                                                                      | Use                                                                                                                                                                                              |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [Calendar day decorations](../calendar-decorations.md) and [Daymark settings](../daymark-settings.md)                                         | Date matching, lighting, density, motion, preview options and feature-specific tests (including [Christmas Eve and Day](../calendar-decorations.md#christmas-eve-and-christmas-day-decorations)) |
| [Shared fixtures](../../scripts/demos/fixtures.mjs), [workspace](../../scripts/demos/workspace.mjs), [server](../../scripts/demos/server.mjs) | Fictional scenes and isolated real-UI preview infrastructure                                                                                                                                     |
| [Holiday animation demos](../holiday-animation-demos.md)                                                                                      | Halloween/Diwali real-time loop capture and simple vertical clips                                                                                                                                |
| [Birthday showcase](birthday-showcase/README.md)                                                                                              | Publication baseline: one moving source, real static state, two social edits and README media                                                                                                    |
| [Thanksgiving publication draft](thanksgiving-showcase-publication/README.md)                                                                 | Cinematic shot cues, precisely timed gestures, isolated lossless clips, decoded motion and mobile review                                                                                         |
| [Original Thanksgiving showcase](thanksgiving-showcase/README.md)                                                                             | Historical edit with a dense/static comparison and magnified gesture inset; see its local-workspace dependency                                                                                   |
| [package.json](../../package.json)                                                                                                            | Current Yarn commands and supported entry points                                                                                                                                                 |

Available fixture commands (run from the repository root):

| Preview / capture                        | Feature verification                                                |
| ---------------------------------------- | ------------------------------------------------------------------- |
| `yarn preview:birthday`                  | `yarn test:birthday-decorations --capture`                          |
| `yarn preview:christmas`                 | `yarn test:christmas-decorations --capture`                         |
| `yarn preview:thanksgiving`              | `yarn test:decorations` (optional `--record` for gesture review)    |
| `yarn demos:capture [halloween\|diwali]` | `yarn test:demos` for fixture dates, identities and scene selection |

`yarn test:demos` also checks shared birthday and Christmas fixtures. Add
`--production` to the three decoration browser test commands to exercise a build
of the disposable preview. Production ignores development-only lighting and
manual gesture overrides. Use development fixtures for those controlled shots.
`demos:capture`, `demos:encode`, and `demos:generate` currently support only Halloween
and Diwali. The other preview commands serve or test the real UI. Their full films
need a showcase-specific capture and edit recipe. Check the actual scripts before
choosing flags or generalizing a previous workflow.

## 2. Application fidelity, privacy and accessibility (required)

- Capture actual Daymark components, styles, fonts, native calendar chips, SVGs and
  animation behavior. Preserve layout, event ordering, date semantics, motion
  timing and adaptive decoration rules. Keep presentation titles outside the UI.
  Temporary capture transforms, fixture inputs and camera movement are appropriate.
  Promotional work must never require changes to live application behavior.
- Use a newly started disposable, loopback-only fixture workspace and the origin it
  prints. Reuse `prepareFixtureWorkspace` and `server.mjs`. They copy the real UI
  and selected public artwork, provide stub loaders and known fixture API responses,
  reject unknown endpoints, and disable server fetching. Feature-specific fixture
  additions must use synthetic data and settings. A normal `yarn dev` session or
  a production calendar preview can still load real events and services.
- Use fictional event titles, synthetic identities, calendar metadata and realistic
  dates. Exclude production routes/loaders, environment files, credentials,
  databases, calendars, countdowns, private photographs and household/host data.
  Supply empty or synthetic peripheral feeds for features outside the shot. Keep
  only a minimal, credential-free environment in child fixture processes.
- Use a fresh Playwright context, block service workers, and deny requests outside
  the isolated origin. Fulfill needed APIs from known fixtures and fail closed for
  unexpected data. Block photo/fixture image routes if unnecessary for the scene.
  Review and record unexpected requests and browser errors; log sanitized origins
  or paths without secrets. Some older scripts only abort external requests, so
  add request auditing when adapting them. Verify isolation before navigation.
- Fix the date with `page.clock.setFixedTime` where appropriate. Use a consistent
  timezone (usually `America/Chicago` in existing fixtures) and valid civil dates,
  exclusive all-day ends and correctly offset timed events. Scene anchors and
  fixed clock dates must produce the intended visible week and event states.
- Keep real reduced-motion behavior and decoration density. Verify OS/browser
  reduced motion and `seasonMotion=off` where supported, and show a genuine static
  state if demonstrating accessibility. A controlled motion-enabled capture
  context is appropriate for filming animation, with a separate reduced-motion
  context for verification. Do not change a user's system preferences or bypass
  application motion gates. A forced `decorationDensity=full` shot must not be
  represented as adaptive behavior. For adaptive demonstrations use real sparse,
  crowded, short or narrow examples as relevant, and preserve existing event
  legibility, hit targets and cell clipping.
- Supply meaningful alt text for README and cover imagery, including significant
  motion and visible feature behavior. Give readers access to a static alternative
  when practical. Keep titles and calendar text readable at realistic phone sizes.

## 3. Branding and visual storytelling

- **Required:** When adding branding, use the existing Open D geometry and product name **Daymark**.
  [Brand assets and colors](../daymark-rebrand.md#open-d-assets) are authoritative.
  Use [`static/daymark.svg`](../../static/daymark.svg) for general branding;
  [`static/daymark-app.svg`](../../static/daymark-app.svg) is the app icon. Keep
  the mark's proportions and gap intact. The recent films tint its alpha mask to
  match their foreground lettering.
- **Default:** Noto Sans for titles (Regular and SemiBold, Medium where useful),
  matching Daymark's native [font stack](../../src/app.css). Install and verify
  local fonts and emoji coverage before capturing. Use legible light type on a
  quiet dark backdrop, with a restrained feature-specific accent, clear hierarchy,
  short titles and subtitles, and generous space around the calendar. Earlier
  simple clips use DejaVu Sans; keep that font for faithful regeneration.
- **Default:** Establish the calendar with its dates and adjacent days, hold long
  enough to read it, then move into the relevant day or detail. Give important
  motions a stable shot with room for the full movement. Pull back to restore
  context and a Daymark closing lockup. For short README loops the calendar crop
  itself can carry the story without titles.
- **Editorial option:** Use a short category, headline and supporting line to
  direct attention to a feature. Introduce the cue before the action and leave
  time to read it and watch the result. Check technical claims against the
  implementation and the final footage. Give standalone cuts their own opening,
  sequence and conclusion.
- **Creative decisions:** Theme, accent colors, copy, shot order, length, lighting,
  camera rhythm and closing treatment. The birthday plum palette and Thanksgiving
  copper palette are individual treatments. Coordinate the visual identity of both
  social ratios, covers and README media without requiring identical compositions.
  Use a matching opening frame for social covers by default, while allowing an
  intentionally composed thumbnail when recorded in the showcase README.

## 4. Capture and edit

**Default layout:** 1200 × 1920 CSS pixels (width × height), the portrait kiosk
viewport used by existing capture scripts. Measure real cell/weekday/art bounds
in the browser after data, fonts and images are ready and finite lighting
transitions settle. Preserve logical layout while increasing raster resolution.
Exclude unrelated hero/status information, browser chrome, controls and cursor
from calendar footage. Include headers and complete relevant cell edges when
establishing context.

Choose the capture method based on the feature and intended result:

| Method                          | When to use and reference                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Real-time recording             | To show natural playback or measure visible render cadence. [capture.mjs](../../scripts/demos/capture.mjs) uses a private Xvfb display, calibration marker removed before capture, native pixels, fixed Date with live timers and 30 fps FFmpeg `x11grab`. Use a rendering environment that sustains adequate distinct frames. Earlier supersampling slowed the software renderer.                                                                                                                                                                                                                                               |
| Deterministic browser sampling  | To produce sharp, smooth footage when wall-clock capture is limited, especially external SVG images and multiple moving columns. [Birthday capture](birthday-showcase/source/capture.mjs) pauses Chromium virtual time, advances by `1000 / 30` ms and captures PNG crops at 3× using CDP. Verify paused captures are stable, geometry matches static state and images actually change. This measures animation fidelity at known times, rather than physical kiosk performance.                                                                                                                                                 |
| Choreographed timeline sampling | For coordinated long motions or rare gestures. [Thanksgiving publication capture](thanksgiving-showcase-publication/source/capture.mjs) pauses/seeks the real CSS and Web Animations timelines at 30 fps, triggers existing manual controls, and records a 4× moving cell against a 2× context plate. Record actual durations, delays, resting handles and pose evidence. Only use a static context plate if the rest of the captured scene can legitimately remain static. Parent-document animation enumerations may miss animations inside external SVG images; prefer validated virtual-time or real-time capture for these. |

- **Required:** Keep original motion speed, phase relationships and temporal
  continuity. Sample equal source-time increments, preserve all moving layers,
  and check visible updates separately from nominal frame rate. Use a lossless
  RGB master (normally MKV `libx264rgb` CRF 0; FFV1 is also used for loops).
  Retain measured geometry, timing and the actual fictional fixture inputs.
- **Default:** Aim for 30 unique moving samples per second when the artwork
  changes continuously. Choose sufficient supersampling for the tightest zoom
  (3× and 4× have worked for deterministic captures). Use the same source for
  alternate formats. Re-edit and re-encode the master before recapturing. If using
  multiple captures, maintain consistent dates, framing, timing and lighting.
- **Required:** Use uniform scaling on both axes and check every interpolated
  crop against its available layout. Keep moving components in their natural
  relationship with calendar text. Apply high-quality downsampling (Lanczos in
  existing editors). Ease pans/zooms, hold through important gestures, and use
  purposeful cuts or dissolves. Retain enough footage before and after one-shot
  motions for rest and recovery. Keep a clean opening-frame composition.
- **Default for loops:** Look for an unobtrusive forward-motion seam. A 12-second
  take with a one-second end-to-start blend and rotated start produces an 11-second
  loop in [encode.mjs](../../scripts/demos/encode.mjs) and the birthday editor.
  Natural boundaries are preferable when available. Blending can briefly duplicate
  moving objects; inspect the seam for especially prominent gestures. Choose take
  length and phase for the actual animation periods. Avoid reversed motion or a
  fade to black just to hide a discontinuity. A longer narrative film can end
  on a branded hold with ongoing motion; it need not loop.

## 5. Publication deliverables (defaults)

Use this matrix when commissioning a complete publication set. Smaller feature
previews can use a subset appropriate to the requested audience. Record choices
and any deviations in the showcase README.

| Deliverable             | Default specification                                         |
| ----------------------- | ------------------------------------------------------------- |
| LinkedIn / feed video   | 1080 × 1350 (4:5) MP4                                         |
| Vertical social video   | 1080 × 1920 (9:16) MP4 for Reels, TikTok and Shorts           |
| GitHub README animation | Animated WebP, typically 960 pixels wide, proportional height |
| GitHub README poster    | Static PNG of the same crop, typically 960 pixels wide        |
| LinkedIn cover          | Matching 1080 × 1350 PNG                                      |
| Vertical social cover   | Matching 1080 × 1920 JPEG or PNG, with safe-area framing      |

- **MP4:** Silent, H.264 (`libx264`), yuv420p, square pixels (SAR 1:1), constant
  30 fps, `+faststart`, BT.709 color matrix/primaries/transfer with limited output
  range (recent editors), High profile where compatible. CRF 17 is the birthday
  baseline (Thanksgiving 16; simple loops 20). Choose compression to preserve
  small text, color edges and subtle motion, with a practical upload size.
  Audio is optional only when the brief calls for it. If present, verify rights,
  compatibility and captions for meaningful speech. Communicate key information
  in the silent viewing experience too.
- **WebP:** `libwebp_anim`, 18 fps, Lanczos scale, quality 80, infinite loop
  (`-loop 0`), compression level 4–6. Aim below 5 MB, a repository performance
  target, and choose a representative still for the PNG. [inspectWebP](../../scripts/demos/common.mjs)
  reads RIFF chunks for dimensions, frame count, duration and loop flag when
  FFprobe cannot demux animation. GIF is a palette-optimized fallback only if
  hosted WebP playback demonstrably fails.
- **Covers:** Prefer the opening composition for thumbnail pickers that select a
  video frame. Allow for platform UI overlays and feed/profile crops. Birthday's
  vertical cover centers key content within the middle square and reserves right
  and bottom space in the film. Treat these as tested layout ideas, with platform
  safe areas checked against the current destination. A static README poster can
  select a representative later frame.
- Check current platform dimensions, duration, encoding, cover upload/frame
  selection and safe-area requirements using official platform documentation
  when preparing for publication. The platform links in the
  [birthday README](birthday-showcase/README.md) are useful starting points.
  No posting, pushing or publishing merely to validate a local production.
- If requested, provide concise publication copy that
  explains the feature, authentic engineering details, fictional data and the
  relevant static/adaptive behavior. Avoid claims of device performance or
  accessibility that the tests have not established.

## 6. Quality gates (required)

Validate against the requested outputs, using each showcase's verifier as a
starting point. Save scoped review evidence and report the results separately
from unresolved visual or platform judgments.

- **Before capture:** Confirm the app identity, expected dates/events, native
  chips and decoration states; ensure fonts and art have loaded, framing is
  stable, the viewport does not overflow, and there are no unexpected browser
  errors, network requests or sensitive fields. Check meaningful alignment and
  readability of chips and titles, clipping and event usability. Run relevant
  feature tests and check automatic and reduced-motion behavior.
- **Source and motion:** Check dimensions, frame counts, source duration and
  actual adjacent-frame changes/runs or targeted motion regions. Real-time
  capture records browser rAF and decoded frame changes separately; the older
  workflow rejects below 10 changing frames/sec and warns below 15. Those are
  its historical minimums, with smooth footage still the goal. Deterministic
  birthday capture requires over 85% changed frames. Adapt thresholds to the
  animation, including intentional rests. For complex motion, compare actual
  browser poses, attachments, travel and recovery to decoded output (the
  Thanksgiving draft's `poses.mjs` and `verify.py` are examples). Check
  uninterrupted ambient movement when expected, including end holds.
- **Encoded files:** Probe dimensions, aspect ratio, codecs, frame rate, frame
  count, duration, colorspace, audio/stream count, file size and faststart; decode
  the entire video for errors. Validate cover/poster dimensions, compare cover
  against the decoded first frame where matched (allow compression differences),
  and inspect WebP structure and loop continuity. Numeric seam differences help
  detect discontinuities alongside visual review.
- **Playback review:** Play the actual encoded films through the end at normal
  speed with H.264-capable Chromium/Chrome, muted for the silent default. Inspect
  key shots, transitions and one frame per second/contact sheets. Use realistic
  phone widths (existing feed review uses 360–390 CSS px; birthday vertical uses
  430 CSS px) and simulate UI overlays, including the historical 40 CSS-pixel
  playback bar. Check titles, readability, clipping, safe areas, composition,
  branding, animation pacing and cover/intro consistency. Watch README loops
  through the seam and compare the still. A still image or a successful probe
  alone cannot establish satisfactory playback or visual quality.
- **Report:** Distinguish measured checks, local visual inspection and any
  human creative approval or hosted platform verification still needed. Local
  browser success does not establish GitHub's image proxy playback, upload
  transcodes, physical kiosk frame rates or user acceptance. Check hosted assets
  following authorized publication. Inspect final exports and evidence for
  private data before sharing.

## 7. Repository hygiene and reproducibility

Follow this layout for new cinematic showcases. Keep existing historical paths
(such as Thanksgiving publication's `review/` and the shared simple-loop workflow).

```text
docs/media/
  AGENTS.md
  <showcase-name>/
    README.md       # creative brief, exact recipe, manifest and limitations
    source/         # capture/edit/verify scripts and fictional fixture inputs
    exports/        # selected publication files and covers
    capture/        # ignored lossless footage, geometry, reports and review frames
  demos/            # shared README WebP animations and PNG posters
```

- Name outputs with descriptive slugs, e.g. `daymark-<feature>-linkedin.mp4`,
  `daymark-<feature>-vertical.mp4`, corresponding `-cover` images, and
  `demos/<feature>.webp` and `<feature>-poster.png`. Keep drafts clearly marked.
- Track source recipes, synthetic fixtures, small README assets and selected
  review/publication outputs as requested. Ignore `capture/`, partial outputs,
  Python caches and other intermediates with a showcase-local `.gitignore`;
  `artifacts/` is already ignored. Preserve existing tracked assets and paths.
  Keep lossless masters and evidence locally for re-editing; identify their
  locations, dependencies and retention in the README so another agent can
  regenerate them. Historical captures may be unavailable on another checkout.
- Use the repository's Yarn/Node and Playwright Core (`yarn node` for scripts
  needing the PnP environment), Chromium and FFmpeg/FFprobe. Cinematic editors
  use Python 3/Pillow, ImageMagick `convert`, and local Noto Sans fonts. The
  live-loop workflow additionally needs Xvfb and DejaVu Sans. If prerequisites
  are missing, use `yarn install` and `yarn playwright-core install chromium` or
  an existing local Chromium with the required OS libraries and playback support.
  Check the actual encoders/filters used by the recipe. Set supported
  overrides (`DEMO_CHROMIUM_PATH`, `FFMPEG_PATH`, `FFPROBE_PATH`, `NOTO_SANS_DIR`)
  in the process environment as applicable; older scripts hard-code some tools
  or font paths. See the corresponding recipe for requirements. Use local
  project-native dependencies and avoid unrelated dependency or app changes.
- Capture or encode to temporary files where practical and promote completed
  outputs only after checks. Preserve or fingerprint already validated assets
  when experimenting in a sibling workspace, as in the Thanksgiving publication
  draft. Stop the disposable preview and browser and clean up only temporary
  workspaces/processes owned by the production. Keep useful masters and evidence.
- Record exact commands, source revision, fixture and date/timezone, viewport and
  resolution, motion and camera cues, fonts/tool versions, encoding parameters,
  manifests, review results and deviations in the showcase README or linked
  source/evidence. Browser, font and renderer versions can change pixels or
  timing, so regeneration need not be byte-identical.

## 8. Keep guidance current

Shared production expectations live here. Application behavior and supported
preview options live in the application documentation and implementation. Each
showcase README preserves the actual choices, regeneration commands and historical
limitations of its production. Update the shared guide when a practice becomes
reusable, and link to it from recipes rather than maintaining duplicate rules.
Historical examples provide working approaches and evidence, with scene-specific
parameters kept local. When evidence conflicts, record the exception or limitation
and verify the current implementation before using it for a new production.
