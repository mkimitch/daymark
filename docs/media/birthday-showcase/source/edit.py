"""Edit the captured Daymark calendar into portrait films and a README loop."""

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
CAPTURE = ROOT / 'capture'
EXPORTS = ROOT / 'exports'
DEMOS = ROOT.parent / 'demos'
FFMPEG = os.environ.get('FFMPEG_PATH', 'ffmpeg')
FONT_DIR = Path(os.environ.get('NOTO_SANS_DIR', '/usr/share/fonts/truetype/noto'))
SECONDS = 36
PAPER, LILAC, LINE = '#f7f2fb', '#e1baf8', '#51465e'
LANCZOS = Image.Resampling.LANCZOS


@dataclass(frozen=True)
class Layout:
    name: str
    height: int
    left: int
    right: int
    header: int
    art_top: int
    art_bottom: int

    @property
    def center(self):
        return (self.left + self.right) / 2


LINKEDIN = Layout('linkedin', 1350, 70, 1010, 145, 432, 1124)
VERTICAL = Layout('vertical', 1920, 86, 903, 480, 720, 1435)


@lru_cache
def font(size, weight):
    return ImageFont.truetype(str(FONT_DIR / f'NotoSans-{weight}.ttf'), size)


def text(image, xy, words, size, fill=PAPER, weight='Regular'):
    ImageDraw.Draw(image).text(xy, words, font=font(size, weight), fill=fill, anchor='ls')


@lru_cache(maxsize=64)
def rounded_mask(size):
    mask = Image.new('L', size)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size[0] - 1, size[1] - 1), 14, fill=255)
    return mask


def backdrop(layout):
    low_res = Image.new('RGB', (108, layout.height // 10))
    pixels = []
    for y in range(low_res.height):
        for x in range(low_res.width):
            plum = math.exp(-((x - 13) / 40) ** 2 - ((y - layout.header / 10) / 52) ** 2)
            rose = math.exp(-((x - 103) / 52) ** 2 - ((y - layout.art_bottom / 10) / 76) ** 2)
            pixels.append((round(16 + 21 * plum + 16 * rose), round(15 + 6 * plum + 5 * rose),
                           round(24 + 23 * plum + 14 * rose)))
    low_res.putdata(pixels)
    return low_res.resize((1080, layout.height), Image.Resampling.BICUBIC)


def ease(t):
    t = min(1, max(0, t))
    return t ** 3 * (t * (6 * t - 15) + 10)


def move(start, stop, t):
    return tuple(a + (b - a) * ease(t) for a, b in zip(start, stop))


class Edit:
    def __init__(self, geometry, layout, mark):
        self.layout = layout
        self.scale = geometry['scale']
        wide = geometry['wide']
        overview = self.shot(0, 0, wide['width'], wide['height'])
        day = geometry['normal']
        crowded = geometry['crowded']
        birthday = self.shot(day['x'], 0, day['width'], wide['height'])
        crowded_width = min(crowded['width'], wide['width'] - crowded['x'])
        busy = self.shot(crowded['x'], 0, crowded_width, wide['height'])
        neighbors = self.shot(day['x'], 0, wide['width'] - day['x'], wide['height'])
        bottom = max(0, geometry['cakeY'] - 15)
        detail = self.shot(day['x'], bottom, day['width'], wide['height'] - bottom)
        self.camera_cues = (
            (0, overview), (4, overview), (7, birthday), (10, birthday),
            (13, detail), (18, detail), (20.5, neighbors), (23, busy),
            (25, busy), (27.6, birthday), (31, birthday), (34, overview)
        )
        self.still = Image.open(CAPTURE / 'reduced.png').convert('RGB')
        base = backdrop(layout)
        y = layout.header
        base.paste(PAPER, (layout.left, y - 50), mark)
        text(base, (layout.left + 60, y - 8), 'Daymark', 41, weight='SemiBold')
        ImageDraw.Draw(base).line((layout.left, y + 17, layout.right, y + 17), fill=LINE, width=2)
        self.base = base
        opening = base.copy()
        text(opening, (layout.left, y + 122), 'Birthday decorations', 74, weight='SemiBold')
        text(opening, (layout.left, y + 217), 'in Daymark', 90, LILAC)
        self.title_cues = (
            (0, opening),
            (4.7, self.heading(base, 'A birthday on the calendar', 'Bunting, balloons, confetti and cake.')),
            (10.8, self.heading(base, 'A closer look', 'The candles flicker above the cake and gifts.')),
            (21, self.heading(base, 'A busier day', 'The decoration scales back as the calendar fills.')),
            (26.9, self.heading(base, 'Reduced motion', 'The artwork stays visible with motion off.')),
            (31.3, self.heading(base, 'Birthdays in Daymark', 'A little celebration on the family calendar.'))
        )

    def heading(self, base, title, subtitle):
        image = base.copy()
        x = self.layout.left
        y = self.layout.header
        text(image, (x, y + 132), title, 57, weight='SemiBold')
        text(image, (x, y + 197), subtitle, 33, LILAC)
        return image

    def shot(self, x, y, width, height):
        layout = self.layout
        # Interpolating inverse zoom with the crop keeps the frame inside the layout
        # throughout a move, including when the crop changes aspect ratio.
        inverse_zoom = max(
            width / (layout.right - layout.left), height / (layout.art_bottom - layout.art_top)
        )
        return x, y, width, height, inverse_zoom

    def card(self, canvas, frame, shot):
        x, y, w, h, inverse_zoom = shot
        size = (round(w / inverse_zoom), round(h / inverse_zoom))
        bounds = (x * self.scale, y * self.scale, (x + w) * self.scale, (y + h) * self.scale)
        artwork = frame.resize(size, LANCZOS, box=bounds, reducing_gap=2)
        layout = self.layout
        x = round(layout.center - size[0] / 2)
        y = round((layout.art_top + layout.art_bottom - size[1]) / 2)
        canvas.paste(artwork, (x, y), rounded_mask(size))
        ImageDraw.Draw(canvas).rounded_rectangle(
            (x, y, x + size[0] - 1, y + size[1] - 1), 14, outline=LINE, width=2)

    def camera(self, t):
        start, shot = self.camera_cues[0]
        for end, next_shot in self.camera_cues[1:]:
            if t < end:
                return move(shot, next_shot, (t - start) / (end - start))
            start, shot = end, next_shot
        return shot

    def title(self, t):
        _, plate = self.title_cues[0]
        for start, incoming in self.title_cues[1:]:
            if t < start:
                break
            amount = (t - start) / 1.4
            if amount < 0.5:
                return Image.blend(plate, self.base, ease(2 * amount))
            if amount < 1:
                return Image.blend(self.base, incoming, ease(2 * amount - 1))
            plate = incoming
        return plate

    def frame(self, source, t):
        still_amount = ease((t - 27.8) / 1.1) * (1 - ease((t - 31) / 1.25))
        if still_amount == 1:
            source = self.still
        elif still_amount > 0:
            source = Image.blend(source, self.still, still_amount)
        canvas = self.title(t).copy()
        self.card(canvas, source, self.camera(t))
        return canvas


def encode(layout, fps, frames):
    partial = EXPORTS / f'daymark-birthday-{layout.name}.partial.mp4'
    process = subprocess.Popen([
        FFMPEG, '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
        '-s', f'1080x{layout.height}', '-r', str(fps), '-i', 'pipe:0',
        '-frames:v', str(frames), '-an', '-filter_threads', '2', '-vf',
        'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setsar=1',
        '-c:v', 'libx264', '-crf', '17', '-preset', 'fast', '-profile:v', 'high',
        '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
        '-movflags', '+faststart', '-use_editlist', '0', '-bf', '0', '-threads', '4', str(partial)
    ], stdin=subprocess.PIPE)
    return process, partial


def render_social(geometry, loop):
    fps = geometry['fps']
    frames = SECONDS * fps
    wide = geometry['wide']
    size = (wide['width'] * geometry['scale'], wide['height'] * geometry['scale'])
    frame_bytes = math.prod(size) * 3
    data = subprocess.check_output([
        'convert', '-background', 'none', '-density', '288', str(ROOT.parents[2] / 'static/daymark.svg'),
        '-resize', '48x48', 'png32:-'
    ])
    mark = Image.open(io.BytesIO(data)).getchannel('A')
    reader = subprocess.Popen([
        FFMPEG, '-v', 'error', '-xerror', '-stream_loop', '-1', '-i', str(loop),
        '-frames:v', str(frames), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-threads', '2', 'pipe:1'
    ], stdout=subprocess.PIPE)
    targets = []
    try:
        for layout, ext in ((LINKEDIN, 'png'), (VERTICAL, 'jpg')):
            edit = Edit(geometry, layout, mark)
            writer, partial = encode(layout, fps, frames)
            cover = EXPORTS / f'daymark-birthday-{layout.name}-cover.{ext}'
            targets.append((edit, writer, partial, cover))
        for i in range(frames):
            raw = reader.stdout.read(frame_bytes)
            if len(raw) != frame_bytes:
                raise ValueError(f'Capture ended at frame {i} of {frames}')
            source = Image.frombytes('RGB', size, raw)
            for edit, writer, _, cover in targets:
                frame = edit.frame(source, i / fps)
                if i == 0:
                    frame.save(cover.with_suffix(f'.partial{cover.suffix}'), quality=94, optimize=True)
                writer.stdin.write(frame.tobytes())
            if (i + 1) % (fps * 4) == 0:
                print(f'Edited {(i + 1) // fps}s of {SECONDS}s', flush=True)
        for _, writer, _, _ in targets:
            writer.stdin.close()
        for proc in (reader, *(writer for _, writer, _, _ in targets)):
            if proc.wait() != 0:
                raise RuntimeError('FFmpeg could not render the film')
        for edit, _, partial, cover in targets:
            partial.replace(EXPORTS / f'daymark-birthday-{edit.layout.name}.mp4')
            cover.with_suffix(f'.partial{cover.suffix}').replace(cover)
    finally:
        for proc in (reader, *(writer for _, writer, _, _ in targets)):
            if proc.poll() is None:
                proc.kill()
                proc.wait()


def prepare_loop(geometry):
    # The last second blends into the first, then continues into the rotated start.
    take = geometry['seconds']
    fps = geometry['fps']
    loop = CAPTURE / 'calendar-loop.mkv'
    partial = loop.with_suffix('.partial.mkv')
    subprocess.run([
        FFMPEG, '-v', 'error', '-y', '-i', str(CAPTURE / 'calendar.mkv'),
        '-filter_complex_threads', '2', '-filter_complex',
        f'[0:v]fps={fps},format=gbrp,split[body][head];'
        f'[body]trim=start=1:end={take},setpts=PTS-STARTPTS,settb=AVTB[a];'
        '[head]trim=end=1,setpts=PTS-STARTPTS,settb=AVTB[b];'
        f'[a][b]xfade=transition=fade:duration=1:offset={take - 2}[out]',
        '-map', '[out]', '-frames:v', str((take - 1) * fps), '-an',
        '-c:v', 'libx264rgb', '-crf', '0', '-preset', 'ultrafast', '-threads', '4', str(partial)
    ], check=True)
    partial.replace(loop)
    return loop


def render_readme(loop):
    common = [FFMPEG, '-v', 'error', '-y', '-i', str(loop)]
    animation = CAPTURE / 'birthday.partial.webp'
    poster = CAPTURE / 'birthday-poster.partial.png'
    subprocess.run(common + [
        '-filter_threads', '2', '-vf', 'fps=18,scale=960:-2:flags=lanczos',
        '-an', '-c:v', 'libwebp_anim', '-quality', '80', '-compression_level', '4', '-loop', '0', str(animation)
    ], check=True)
    subprocess.run(common + [
        '-ss', '4', '-filter_threads', '2', '-vf', 'scale=960:-2:flags=lanczos', '-frames:v', '1',
        '-update', '1', '-threads', '2', str(poster)
    ], check=True)
    animation.replace(DEMOS / 'birthday.webp')
    poster.replace(DEMOS / 'birthday-poster.png')


if __name__ == '__main__':
    EXPORTS.mkdir(exist_ok=True)
    info = json.loads((CAPTURE / 'geometry.json').read_text())
    loop = prepare_loop(info)
    render_readme(loop)
    render_social(info, loop)
