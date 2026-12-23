"""Render three editorial cuts in both ratios and two unbranded calendar loops."""

import io
import json
import math
import os
import subprocess
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
CAPTURE = ROOT / 'capture' / 'editorial'
EXPORTS = CAPTURE / 'exports'
DEMOS = CAPTURE / 'demos'
FFMPEG = os.environ.get('FFMPEG_PATH', 'ffmpeg')
FONT_DIR = Path(os.environ.get('NOTO_SANS_DIR', '/usr/share/fonts/truetype/noto'))
SECONDS = 34
PAPER = '#fff8ec'
LANCZOS = Image.Resampling.LANCZOS


@dataclass(frozen=True)
class Layout:
    name: str
    height: int
    center: int
    top: int
    width: int


LINKEDIN = Layout('linkedin', 1350, 540, 344, 870)
VERTICAL = Layout('vertical', 1920, 498, 677, 814)


@lru_cache
def font(size, weight='SemiBold'):
    return ImageFont.truetype(str(FONT_DIR / f'NotoSans-{weight}.ttf'), size)


def ease(t):
    t = min(1, max(0, t))
    return t ** 3 * (t * (6 * t - 15) + 10)


def backdrop(layout, warm):
    base = Image.new('RGB', (108, layout.height // 10))
    pixels = []
    for y in range(base.height):
        for x in range(base.width):
            blue = math.exp(-((x - 12) / 60) ** 2 - ((y - layout.top / 10) / 75) ** 2)
            amber = math.exp(-((x - 95) / 58) ** 2 - ((y - layout.top / 10 - 55) / 80) ** 2)
            pixels.append((round(8 + 13*blue + (17+38*warm)*amber),
                           round(15 + 28*blue + 16*amber),
                           round(25 + (48-26*warm)*blue - 5*amber)))
    base.putdata(pixels)
    return base.resize((1080, layout.height), Image.Resampling.BICUBIC)


# Source in-point, duration, then heading cues in local seconds.
CUTS = {
    'combined': (0, 40, [
        (0, 'DATE-AWARE THEMES', 'Christmas Eve & Day', 'Two dates, two scenes on one calendar.'),
        (5, 'CHRISTMAS EVE   /   ANIMATION', 'Watch the night sky', 'The sleigh makes a pass every 22 seconds.'),
        (14.5, 'CHRISTMAS EVE   /   CUSTOM SVG', 'A village in the snow', 'The windows glow at three different rates.'),
        (20, 'CHRISTMAS DAY   /   ANIMATION', 'Watch the blue gift', 'It hops beside the tree every 9.5 seconds.'),
        (25.2, 'CHRISTMAS DAY   /   CUSTOM SVG', 'Two bells, two rhythms', 'Their cycles last 5.9 and 6.7 seconds.'),
        (30.6, 'REDUCED MOTION', 'A still Christmas', 'The artwork stays when motion is off.'),
        (37, 'FAMILY CALENDAR', 'Christmas in Daymark', 'From candlelight to opening presents.')
    ]),
    'eve': (0, 20, [
        (0, 'DECEMBER 24   /   NIGHT THEME', 'Christmas Eve', 'Snow falls along the edges of the day.'),
        (3.5, 'CUSTOM SVG   /   THE VILLAGE', 'Lights in the snow', 'The windows brighten at different rates.'),
        (8, 'ANIMATION   /   THE SLEIGH', 'Watch the night sky', 'A sleigh crosses the sky every 22 seconds.'),
        (15, 'CHRISTMAS EVE   /   DETAILS', 'Snow around the edges', 'A CSS mask keeps the center clear.')
    ]),
    'day': (14, 20, [
        (0, 'DECEMBER 25   /   CUSTOM SVG', 'Christmas Day', 'Brass bells sway above the morning plans.'),
        (3, 'ANIMATION   /   THE GARLAND', 'Two swinging bells', 'Their cycles last 5.9 and 6.7 seconds.'),
        (7, 'ANIMATION   /   THE PRESENTS', 'Watch the blue gift', 'It hops beside the tree every 9.5 seconds.'),
        (11.5, 'CUSTOM SVG   /   THE TREE', 'A star above the lights', 'The star pulses once every 4.3 seconds.'),
        (16, 'CHRISTMAS DAY   /   DETAILS', 'A trail of gold', 'Sparkles rise along the calendar edges.')
    ])
}


def logo():
    data = subprocess.check_output([
        'convert', '-background', 'none', '-density', '288', str(ROOT.parents[2] / 'static/daymark.svg'),
        '-resize', '60x60', 'png32:-'
    ])
    return Image.open(io.BytesIO(data)).getchannel('A')


class Edit:
    def __init__(self, cut, layout, mark):
        self.cut = cut
        self.layout = layout
        self.start, self.duration, cues = CUTS[cut]
        self.name = ('' if cut == 'combined' else cut+'-') + layout.name
        self.pages = []
        vertical = layout == VERTICAL
        left, right = (88, 908) if vertical else (82, 998)
        header, footer = (318, 1481) if vertical else (63, 1190)
        for cue, category, title, note in cues:
            warm = cut == 'day' or (cut == 'combined' and cue >= 20)
            accent = '#ffda98' if warm else '#bcdcff'
            base = backdrop(layout, warm)
            draw = ImageDraw.Draw(base)

            def line(words, x, y, size, color=PAPER, weight='SemiBold', anchor='lm'):
                face = font(size, weight)
                while draw.textlength(words, font=face) > right-left:
                    size -= 1
                    assert size >= 35, words
                    face = font(size, weight)
                draw.text((x, y), words, font=face, anchor=anchor, fill=color)

            base.paste(PAPER, (left-7, header-30), mark)
            line('Daymark', left+63, header-3, 45)
            line('December 2026', right, header, 34, '#d4dfe7', 'Regular', 'rm')
            for y in [header+53, footer-46]:
                draw.line((left, y, right, y), fill='#53606a', width=2)
            line('Family dashboard', left, footer, 33, '#d4dfe7', 'Regular')
            line('SvelteKit  /  Raspberry Pi 5', right, footer, 32, '#d4dfe7', 'Regular', 'rm')
            blank = base.copy()
            line(category, left, 445 if vertical else 159, 34, accent)
            line(title, left-2, 524 if vertical else 223, 73 if vertical else 72)
            line(note, left, 612 if vertical else 295, 41, '#e7eef4', 'Regular')
            self.pages.append((cue, blank, base))

        wide = (0, 0, 343, 309, layout.width)
        full = 412 if vertical else 438
        eve = (0, 0, 171.5, 309, full)
        day = (171.5, 0, 343, 309, full)
        top = 0 if vertical else 26
        detail = 777 if vertical else 882
        sky = (0, top, 171.5, 166, detail)
        village = (0, 160, 171.5, 309, detail)
        bells = (171.5, top, 343, 166, detail)
        tree = (171.5, 160, 343, 309, detail)
        self.moves = {
            'combined': [(0, 0, wide), (3.5, 2.5, sky), (14.5, 2, village),
                         (19, 2.5, tree), (25, 1.9, bells), (29, 2, wide)],
            'eve': [(0, 0, eve), (2, 2, village), (6, 2, sky), (15, 2.4, eve)],
            'day': [(0, 0, day), (1.6, 1.8, bells), (5.7, 2, tree), (15, 2.4, day)]
        }[cut]

    def background(self, t):
        for i in range(len(self.pages)-1, 0, -1):
            start, blank, page = self.pages[i]
            if t >= start + 0.4:
                return page.copy()
            if t > start - 0.4:
                _, prior_blank, prior = self.pages[i-1]
                mix = ease((t-start+0.4)/0.8)
                plain = Image.blend(prior_blank, blank, mix)
                return Image.blend(plain, prior if mix < 0.5 else page, abs(2*mix-1))
        return self.pages[0][2].copy()

    def frame(self, source, t):
        # Interpolate output height as well as crop edges. This keeps a tall
        # full column within the same matte while moving to a square detail.
        def camera(box):
            l, top, r, b, width = box
            return (l, top, r, b, width*(b-top)/(r-l))
        box = camera(self.moves[0][2])
        for start, duration, end in self.moves[1:]:
            f = ease((t-start)/duration)
            box = tuple(a+(b-a)*f for a,b in zip(box, camera(end)))
        l, top, r, b, height = box
        assert 0 <= l < r <= 343 and 0 <= top < b <= 309
        w, h = round(height*(r-l)/(b-top)), round(height)
        art = source.resize((w,h), LANCZOS, box=(4*l,4*top,4*r,4*b))
        canvas = self.background(t)
        x = self.layout.center-w//2
        y = self.layout.top + (round(self.layout.width*309/343)-h)//2
        assert x >= 50 and x+w <= (920 if self.layout == VERTICAL else 1030)
        assert y >= self.layout.top-18 and y+h <= self.layout.top+804
        canvas.paste(art, (x,y))
        return canvas


def encode(edit, fps, frames):
    partial = EXPORTS / f'daymark-christmas-{edit.name}.partial.mp4'
    process = subprocess.Popen([
        FFMPEG, '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
        '-s', f'1080x{edit.layout.height}', '-r', str(fps), '-i', 'pipe:0',
        '-frames:v', str(frames), '-an', '-filter_threads', '2', '-vf',
        'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setsar=1',
        '-c:v', 'libx264', '-crf', '17', '-preset', 'fast', '-profile:v', 'high',
        '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
        '-movflags', '+faststart', '-use_editlist', '0', '-bf', '0', '-threads', '4', str(partial)
    ], stdin=subprocess.PIPE)
    return process, partial


def render_social(geometry, master):
    assert geometry['scale'] == 4 and geometry['fps'] == 30
    assert geometry['wide']['width'] == 343 and geometry['wide']['height'] == 309
    fps = geometry['fps']
    size = (1372, 1236)
    mark = logo()
    still = Image.open(CAPTURE/'reduced.png').convert('RGB')
    assert still.size == size
    reader = subprocess.Popen([
        FFMPEG, '-v', 'error', '-xerror', '-i', str(master), '-frames:v', str(SECONDS*fps),
        '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-threads', '2', 'pipe:1'
    ], stdout=subprocess.PIPE)
    targets = []
    try:
        for cut in CUTS:
            for layout in (LINKEDIN, VERTICAL):
                edit = Edit(cut, layout, mark)
                writer, partial = encode(edit, fps, edit.duration*fps)
                targets.append((edit, writer, partial))
        for i in range(SECONDS*fps):
            source = Image.frombytes('RGB', size, reader.stdout.read(math.prod(size)*3))
            for edit, writer, partial in targets:
                local = i-edit.start*fps
                if local < 0 or local >= edit.duration*fps:
                    continue
                art = source
                if edit.cut == 'combined':
                    # Insert six seconds of the real static SVGs at the wide shot.
                    # Advance the live source only once for each moving frame.
                    pivot = 31*fps
                    if i == pivot:
                        for j in range(6*fps):
                            writer.stdin.write(edit.frame(still, 31+j/fps).tobytes())
                    if abs(i-pivot) < 16:
                        art = Image.blend(still, source, ease(abs(i-pivot)/16))
                    if i >= pivot:
                        local += 6*fps
                frame = edit.frame(art, local/fps)
                if local == 0:
                    frame.save(partial.with_suffix('.png'))
                writer.stdin.write(frame.tobytes())
            if (i+1) % 120 == 0:
                print('Edited through source second', (i+1)//fps, flush=True)
        for _, writer, _ in targets:
            writer.stdin.close()
        for proc in (reader, *(writer for _, writer, _ in targets)):
            if proc.wait() != 0:
                raise RuntimeError('FFmpeg could not render the films')
        for edit, _, partial in targets:
            stem = EXPORTS / f'daymark-christmas-{edit.name}'
            partial.replace(stem.with_suffix('.mp4'))
            partial.with_suffix('.png').replace(EXPORTS / (stem.name+'-cover.png'))
    finally:
        for proc in (reader, *(writer for _, writer, _ in targets)):
            if proc.poll() is None:
                proc.kill()
                proc.wait()


def readme(name, x, start, duration, poster):
    # Crossfade only the resting handles, then wrap to the next frame.
    stem = f'christmas-{name}'
    animation = CAPTURE / f'{stem}.partial.webp'
    still = CAPTURE / f'{stem}-poster.partial.png'
    common = [FFMPEG, '-v', 'error', '-xerror', '-y', '-ss', str(start),
              '-i', str(CAPTURE / 'calendar.mkv')]
    crop = f'format=gbrp,crop=686:1236:{x}:0'
    # Full-frame lossy refresh at the Day seam introduced visible pixel drift.
    # Keep the original raster and round channels before lossless delta coding.
    native = name == 'day'
    scale = 'format=rgb24' if native else 'scale=960:-2:flags=lanczos'
    filters = ('format=gbrp,lutrgb=r=round(val/4)*4:g=round(val/4)*4:b=round(val/4)*4,format=bgra'
               if native else scale)
    options = ['-lossless', '1', '-quality', '15'] if native else ['-quality', '80']
    subprocess.run(common + [
        '-filter_complex_threads', '2', '-filter_complex',
        f'[0:v]{crop},fps=30,split[body][head];'
        f'[body]trim=start=1:end={duration+1},setpts=PTS-STARTPTS,settb=AVTB[a];'
        '[head]trim=end=1,setpts=PTS-STARTPTS,settb=AVTB[b];'
        f'[a][b]xfade=duration=1:offset={duration-1},fps=18,{filters}[out]',
        '-map', '[out]', '-frames:v', str(round(duration*18)), '-an', '-c:v', 'libwebp_anim',
        *options, '-compression_level', '4', '-loop', '0', str(animation)
    ], check=True)
    subprocess.run(common + [
        '-ss', str(poster-start), '-filter_threads', '2', '-vf', crop+','+scale,
        '-frames:v', '1', '-update', '1', '-threads', '2', str(still)
    ], check=True)
    animation.replace(DEMOS / f'{stem}.webp')
    still.replace(DEMOS / f'{stem}-poster.png')


def reels_covers():
    for cover in EXPORTS.glob('daymark-christmas-*-cover.png'):
        if cover.name.endswith('-vertical-cover.png'):
            partial = cover.with_suffix('.partial.jpg')
            Image.open(cover).convert('RGB').save(partial, quality=96, subsampling=0, optimize=True)
            partial.replace(cover.with_suffix('.jpg'))


if __name__ == '__main__':
    import sys
    EXPORTS.mkdir(parents=True, exist_ok=True)
    DEMOS.mkdir(exist_ok=True)
    if '--loops' not in sys.argv:
        render_social(json.loads((CAPTURE / 'geometry.json').read_text()), CAPTURE / 'calendar.mkv')
        reels_covers()
    if '--social' not in sys.argv:
        readme('eve', 0, 2, 14, 11)
        readme('day', 686, 16, 9.5, 23)
