# Birthday decorations in Daymark

The 36-second showcase uses Daymark’s real calendar, birthday SVGs, Noto Sans, and Daymark mark. All events are fictional. The 4:5 and 9:16 cuts use the same footage with framing adjusted for each aspect ratio.

See the [shared showcase production guide](../AGENTS.md) for reusable standards.
This showcase is the publication-format baseline, with its own footage, titles,
timings and framing recorded here.

| Use                                                      | Video                                        | Cover or still                                      |
| -------------------------------------------------------- | -------------------------------------------- | --------------------------------------------------- |
| LinkedIn feed, 1080 × 1350                               | [MP4](exports/daymark-birthday-linkedin.mp4) | [PNG](exports/daymark-birthday-linkedin-cover.png)  |
| Instagram Reels, TikTok, and YouTube Shorts, 1080 × 1920 | [MP4](exports/daymark-birthday-vertical.mp4) | [JPEG](exports/daymark-birthday-vertical-cover.jpg) |
| Daymark README, 960 px wide                              | [Animated WebP](../demos/birthday.webp)      | [PNG](../demos/birthday-poster.png)                 |

Both MP4s use silent H.264 at 30 fps. The opening frame matches its accompanying cover. Use that frame in a platform’s thumbnail picker, or the cover file where the posting flow accepts one. The vertical cover keeps the title and calendar within the center square for feed previews. [LinkedIn video help](https://www.linkedin.com/help/linkedin/answer/a7494039) · [Meta Reels specifications](https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user/media#reels-specs) · [TikTok cover help](https://support.tiktok.com/en/using-tiktok/creating-videos/editing-posting-and-deleting) · [YouTube Shorts thumbnail help](https://support.google.com/youtube/answer/10343433)

## Edit

| Film time | Picture                                                                                 |
| --------- | --------------------------------------------------------------------------------------- |
| 0–7 s     | Hold on the Monday–Wednesday calendar for four seconds, then ease into Tuesday.         |
| 7–13 s    | Hold on the birthday entries, then move down to the cake and gifts.                     |
| 13–18 s   | Hold the detail with the bottom of the cell and the flickering candles in view.         |
| 18–25 s   | Widen to both birthday columns, pan into Wednesday, and hold on its crowded calendar.   |
| 25–31 s   | Pan back to Tuesday and dissolve to the real reduced-motion view in the same framing.   |
| 31–36 s   | Restore motion as the camera eases out, then hold the full calendar and Daymark lockup. |

## Regenerate

Run from the repository root with the project’s Yarn environment, Google Chrome, FFmpeg and FFprobe, Python 3 with Pillow, ImageMagick (`convert`), and Noto Sans. `DEMO_CHROMIUM_PATH` overrides the Chrome executable. `NOTO_SANS_DIR` overrides the directory containing the Regular and SemiBold TrueType fonts used for titles.

In one terminal, start the disposable preview.

```sh
yarn preview:birthday
```

In another terminal, set `BIRTHDAY_PREVIEW_ORIGIN` to the scheme, host, and port printed by the preview.

```sh
export BIRTHDAY_PREVIEW_ORIGIN=http://127.0.0.1:5173
yarn node docs/media/birthday-showcase/source/capture.mjs
python3 docs/media/birthday-showcase/source/edit.py
yarn node docs/media/birthday-showcase/source/verify.mjs
```

Stop the preview with Ctrl+C after capturing. The capture keeps the two birthday columns from the existing fixture, uses a single calendar entry for Morgan’s birthday, and gives Monday an ordinary event. It checks that Morgan’s and Parker’s titles start at the same left edge. Chromium records a 12-second take of the three-day crop at 3× from the 1200 × 1920 kiosk layout using 30 fps virtual-time sampling. It captures the static frame with the browser’s reduced-motion preference. An 11-second loop of the take uses a one-second blend at the seam and supplies the moving footage for both films and the README WebP.

The verifier checks encoding and dimensions, then plays both films through in mobile-size Chromium viewports. It captures the cover and one frame per second with a 40 CSS-pixel playback bar over the films. Lossless footage, geometry, and mobile review screenshots live in the ignored `capture/` directory. To adjust framing or titles, reuse the captured footage by rerunning `edit.py` and `verify.mjs`.

The edit uses the same 30 fps RGB loop for both films and exports the 18 fps looping
WebP and a representative poster from that source. The social encodes use CRF 17,
BT.709, square pixels, `yuv420p` and `faststart`; the exact layout, title and camera
cues are in [`source/edit.py`](source/edit.py). The [verifier](source/verify.mjs)
tests local playback and WebP motion; hosted platform rendering and creative
acceptance require their own review. Virtual-time sampling does not measure
real-time kiosk rendering performance.
